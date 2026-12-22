import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeWebReadableStream } from 'node:stream/web';
import express, { type NextFunction, type Request, type Response } from 'express';
import cookieParser from 'cookie-parser';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  getAllowedOrigins,
  getExpectedOrigin,
  getRedirectUri,
  renderOAuthCallbackHtml,
  resolveAllowedOriginForRequest,
} from './server/oauthHelpers.ts';
import {
  buildSignInReturnUrl,
  createGoogleSignInStateStore,
  verifyGoogleIdToken,
} from './server/googleSignInAuth.ts';
import {
  MEETING_PEER_ID_RE,
  MeetingRoomStore,
  isValidSignalEnvelope,
  normalizeMeetingRoomId,
} from './server/meetingRoomStore.ts';
import { createOAuthStateService } from './server/gdriveOAuthFoundation.mjs';
import {
  DRIVE_FILE_SCOPE,
  createDurableOAuthStateStore,
  deleteAdminDestinationConnection,
  deletePersonalDriveConnection,
  getAdminDestinationRecord,
  getConfiguredAdminEmail,
  getGoogleDriveCredentials,
  getPersonalDriveConnectionRecord,
  getUserConsentRecord,
  isServerVerifiedAdmin,
  listConsentedAdminSnapshots,
  sanitizeUserBackupPayload,
  saveAdminDestinationConnection,
  savePersonalDriveConnection,
  setUserConsentRecord,
  signOAuthContextCookie,
  touchAdminLastBackup,
  touchPersonalLastBackup,
  updateAdminDestinationTokens,
  verifyAndEnableAdminDestination,
  verifyOAuthContextCookie,
  type OAuthPurpose,
} from './server/gdriveStore.ts';
import {
  exchangeCodeForGoogleTokens,
  fetchGoogleDriveAccountInfo,
  fetchGoogleDriveMediaResponse,
  getGoogleDriveVideoMeta,
  refreshGoogleDriveTokenSet,
  revokeGoogleDriveTokenBestEffort,
  uploadVideoFileToGoogleDrive,
  upsertJsonBackupInGoogleDrive,
} from './server/gdriveApi.ts';
import {
  checkWebhostBackupHealth,
  fetchVideoStreamFromWebhost,
  getWebhostBackupConfig,
  uploadJsonBackupToWebhost,
  uploadVideoFileToWebhost,
} from './server/webhostBackup.ts';
import { buildZipFromDirectory } from './server/simpleZip.ts';
import {
  VIDEO_CHUNK_SIZE,
  VIDEO_MAX_BYTES,
  VIDEO_MAX_DURATION_SEC,
  dataPathForVideo,
  deleteVideoByOwner,
  finalizeVideoUpload,
  getVideoMetaById,
  initVideoUploadSession,
  isValidVideoId,
  listCompleteVideosMissingR2,
  resolveAllowedVideoMime,
  setVideoDriveFileId,
  setVideoR2ObjectKey,
  writeVideoChunk,
} from './server/videoStore.ts';
import {
  buildR2ObjectKey,
  buildR2PublicUrl,
  createPresignedR2PutUrl,
  deleteObjectFromR2,
  fetchObjectFromR2,
  findR2ObjectKeyByPrefix,
  getR2Config,
  resolveSafeR2Mime,
  uploadFileToR2,
} from './server/r2Storage.ts';
import {
  getVapidPublicKey,
  removeUserPushSubscription,
  sanitizeIncomingSubscription,
  saveUserPushSubscription,
  sendWebPushToUser,
} from './server/pushStore.ts';
import { createZipBuffer } from './server/zipBuilder.ts';
import { createTurnCredentialsRouter } from './server/turnProxy.ts';

function loadFirebaseConfigJson(): { projectId?: string; oAuthClientId?: string } | null {
  const candidates = [
    path.resolve('firebase-applet-config.json'),
    typeof import.meta.dirname === 'string'
      ? path.resolve(import.meta.dirname, 'firebase-applet-config.json')
      : '',
  ].filter(Boolean);
  for (const configPath of candidates) {
    try {
      const raw = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(raw) as { projectId?: string; oAuthClientId?: string };
    } catch {
      // Try next candidate
    }
  }
  return null;
}

const loadedFirebaseConfig = loadFirebaseConfigJson();
const firebaseProjectId =
  loadedFirebaseConfig?.projectId && loadedFirebaseConfig.projectId !== 'remixed-project-id'
    ? loadedFirebaseConfig.projectId
    : undefined;
const adminApp = getApps().length
  ? getApp()
  : initializeApp(firebaseProjectId ? { projectId: firebaseProjectId } : undefined);
const adminAuth = getAuth(adminApp);

interface AuthenticatedRequest extends Request {
  firebaseUid?: string;
  firebaseEmail?: string;
  firebaseEmailVerified?: boolean;
  firebaseDisplayName?: string;
}

async function verifyFirebaseBearerUser(
  req: Request
): Promise<
  | {
      ok: true;
      uid: string;
      email?: string;
      emailVerified: boolean;
      displayName?: string;
    }
  | { ok: false; status: number; error: string }
> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Sign in with Google first to continue.' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    return { ok: false, status: 401, error: 'Missing Firebase auth token.' };
  }
  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const isVerifiedOrGoogle =
      decoded.email_verified === true ||
      decoded.firebase?.sign_in_provider === 'google.com';
    if (!isVerifiedOrGoogle) {
      return { ok: false, status: 403, error: 'Please sign in with a verified Google account first.' };
    }
    return {
      ok: true,
      uid: decoded.uid,
      email: typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : undefined,
      emailVerified: decoded.email_verified === true,
      displayName: typeof decoded.name === 'string' ? decoded.name : undefined,
    };
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired session token.' };
  }
}

async function requireFirebaseUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const verified = await verifyFirebaseBearerUser(req);
  if (!verified.ok) {
    res.status(verified.status).json({ error: verified.error });
    return;
  }
  req.firebaseUid = verified.uid;
  req.firebaseEmail = verified.email;
  req.firebaseEmailVerified = verified.emailVerified;
  req.firebaseDisplayName = verified.displayName;
  next();
}

function requireAdminUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!isServerVerifiedAdmin(req.firebaseEmail, req.firebaseEmailVerified)) {
    res.status(403).json({ error: 'Administrator access requires verified admin credentials.' });
    return;
  }
  next();
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

function getMatchedOriginForReq(req: Request): string | null {
  return resolveAllowedOriginForRequest(
    req.headers.origin,
    req.headers.host,
    req.headers['x-forwarded-host']
  );
}

function hasAllowedCookieMutationOrigin(req: Request): boolean {
  return getMatchedOriginForReq(req) !== null;
}

function hasAllowedBearerMutationOrigin(req: Request): boolean {
  if (!req.headers.origin) return true;
  return getMatchedOriginForReq(req) !== null;
}

app.use((req, res, next) => {
  const matchedOrigin = getMatchedOriginForReq(req);
  if (matchedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', matchedOrigin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Range, X-Google-Drive-Token');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'Accept-Ranges, Content-Range, Content-Length, Content-Type');
    res.setHeader('Vary', 'Origin');
  }
  if (req.method === 'OPTIONS') {
    res.status(matchedOrigin ? 204 : 403).end();
    return;
  }
  next();
});

const GDRIVE_OAUTH_CTX_COOKIE = 'gdrive_oauth_ctx';
const gdriveStateStore = createDurableOAuthStateStore();
const googleSignInStateStore = createGoogleSignInStateStore();

function resolveGoogleSignInClientId(): string {
  const envClient = (process.env['GOOGLE_SIGNIN_CLIENT_ID'] || '').trim();
  if (envClient) return envClient;
  const firebaseOAuth = (loadedFirebaseConfig?.oAuthClientId || '').trim();
  if (firebaseOAuth) return firebaseOAuth;
  return getGoogleDriveCredentials().clientId;
}

function resolveGoogleSignInCallbackUri(req: Request): string {
  const explicit = (process.env['GOOGLE_SIGNIN_REDIRECT_URI'] || '').trim();
  if (explicit) return explicit;

  const forwardedHostRaw = req.headers['x-forwarded-host'];
  const forwardedHost = Array.isArray(forwardedHostRaw) ? forwardedHostRaw[0] : forwardedHostRaw;
  const hostRaw = [forwardedHost, req.headers.host]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.split(',')[0].trim().toLowerCase())[0];

  if (hostRaw) {
    const isLocalHost = hostRaw.startsWith('localhost') || hostRaw.startsWith('127.0.0.1');
    const forwardedProtoRaw = req.headers['x-forwarded-proto'];
    const forwardedProto = Array.isArray(forwardedProtoRaw) ? forwardedProtoRaw[0] : forwardedProtoRaw;
    const reqProtoHttps =
      (forwardedProto && forwardedProto.split(',')[0].trim() === 'https') || req.secure;
    const proto = isLocalHost ? (reqProtoHttps ? 'https' : 'http') : 'https';
    try {
      return new URL('/auth/callback', `${proto}://${hostRaw}`).toString();
    } catch {
      // Fall back below
    }
  }
  return getRedirectUri('/auth/callback');
}

function getRegisteredHttpsRedirectUris(): string[] {
  const uris = new Set<string>();
  for (const origin of getAllowedOrigins()) {
    if (origin.startsWith('https://')) {
      try {
        const canonical = new URL('/auth/callback', origin).toString();
        uris.add(canonical);
      } catch {
        // Ignore invalid origin
      }
    }
  }
  return Array.from(uris);
}

function resolveCallbackRedirectUri(req: Request, registeredUris: string[]): string | null {
  if (registeredUris.length === 0) return null;
  const registeredSet = new Set(registeredUris);

  const forwardedHostRaw = req.headers['x-forwarded-host'];
  const forwardedHost = Array.isArray(forwardedHostRaw) ? forwardedHostRaw[0] : forwardedHostRaw;
  const candidateHosts = [forwardedHost, req.headers.host]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.split(',')[0].trim().toLowerCase());

  for (const host of candidateHosts) {
    try {
      const candidate = new URL('/auth/callback', `https://${host}`).toString();
      if (registeredSet.has(candidate)) return candidate;
    } catch {
      // Ignore malformed host
    }
  }

  const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (originHeader.startsWith('https://')) {
    try {
      const candidate = new URL('/auth/callback', originHeader).toString();
      if (registeredSet.has(candidate)) return candidate;
    } catch {
      // Ignore malformed origin
    }
  }

  const fallback = getRedirectUri('/auth/callback');
  if (registeredSet.has(fallback)) return fallback;
  return null;
}

function getGDriveOAuthService(): {
  service: ReturnType<typeof createOAuthStateService>;
  redirectUris: string[];
} | null {
  const { clientId, configured } = getGoogleDriveCredentials();
  const redirectUris = getRegisteredHttpsRedirectUris();
  if (!configured || redirectUris.length === 0) return null;

  const service = createOAuthStateService(
    {
      clientId,
      redirectUris,
      allowedPurposes: ['personal_backup', 'admin_backup'],
      ttlSeconds: 600,
    },
    gdriveStateStore
  );
  return { service, redirectUris };
}

function isHttpsRequest(req: Request): boolean {
  const forwarded = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (proto) return proto.split(',')[0].trim() === 'https';
  if (req.secure) return true;
  return getRedirectUri('/auth/callback').startsWith('https://');
}

function getGDriveCookieOptions(req: Request, maxAgeMs?: number) {
  const isHttps = isHttpsRequest(req);
  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: (isHttps ? 'none' : 'lax') as 'none' | 'lax',
    path: '/auth/callback',
    ...(typeof maxAgeMs === 'number' ? { maxAge: maxAgeMs } : {}),
  };
}

app.get('/api/health', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, service: 'bitacorner-backend' });
});

app.post('/api/auth/signin/prepare', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const matchedOrigin = getMatchedOriginForReq(req);
  if (!matchedOrigin) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const clientId = resolveGoogleSignInClientId();
  if (!clientId) {
    res.status(503).json({ error: 'Google Sign-In client ID is not configured.' });
    return;
  }

  const body = (req.body || {}) as { returnOrigin?: unknown; loginHint?: unknown };
  const requestedReturnOrigin =
    typeof body.returnOrigin === 'string' && body.returnOrigin.trim()
      ? body.returnOrigin.trim()
      : matchedOrigin;
  const validatedReturnOrigin = resolveAllowedOriginForRequest(
    requestedReturnOrigin,
    req.headers.host,
    req.headers['x-forwarded-host']
  );
  if (!validatedReturnOrigin) {
    res.status(400).json({ error: 'Invalid return origin for sign-in' });
    return;
  }

  const redirectUri = resolveGoogleSignInCallbackUri(req);
  const prepared = googleSignInStateStore.prepareSignIn({
    clientId,
    redirectUri,
    returnOrigin: validatedReturnOrigin,
    loginHint: typeof body.loginHint === 'string' ? body.loginHint : undefined,
  });

  res.json({
    authorizationUrl: prepared.authorizationUrl,
    expiresAtMs: prepared.expiresAtMs,
  });
});

app.post(
  ['/auth/callback', '/auth/callback/'],
  express.urlencoded({ extended: false, limit: '64kb' }),
  async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = (req.body || {}) as Record<string, unknown>;
    const rawState = typeof body['state'] === 'string' ? body['state'].trim() : '';
    const rawError = typeof body['error'] === 'string' ? body['error'].trim() : '';
    const rawToken =
      typeof body['id_token'] === 'string'
        ? body['id_token'].trim()
        : typeof body['credential'] === 'string'
        ? body['credential'].trim()
        : '';

    const pending = rawState ? googleSignInStateStore.consumeSignInState(rawState) : null;
    if (!pending) {
      res
        .status(400)
        .type('html')
        .send(
          `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sign-In Expired</title></head><body style="font-family:system-ui,sans-serif;padding:28px;text-align:center"><h2>Sign-in session expired</h2><p>Please return to Bitacorner and tap Sign in with Google again.</p><p><a href="${getExpectedOrigin()}">Return to Bitacorner</a></p></body></html>`
        );
      return;
    }

    if (rawError) {
      res.redirect(303, buildSignInReturnUrl(pending.returnOrigin, { errorCode: rawError }));
      return;
    }

    if (!rawToken) {
      res.redirect(303, buildSignInReturnUrl(pending.returnOrigin, { errorCode: 'missing_token' }));
      return;
    }

    try {
      await verifyGoogleIdToken({
        idToken: rawToken,
        expectedClientId: pending.clientId,
        expectedNonce: pending.nonce,
      });
      res.redirect(303, buildSignInReturnUrl(pending.returnOrigin, { idToken: rawToken }));
    } catch {
      res.redirect(303, buildSignInReturnUrl(pending.returnOrigin, { errorCode: 'invalid_token' }));
    }
  }
);

// 1. Deprecated / Disabled old OneDrive auth routes (returning 410 Gone / disabled setup)
app.get('/api/auth/url', requireFirebaseUser, (_req, res) => {
  res.status(410).json({ error: 'OneDrive backup integration has been replaced with Google Drive.' });
});

app.get('/api/auth/status', requireFirebaseUser, (_req, res) => {
  res.json({
    connected: false,
    configured: false,
    backendAvailable: false,
  });
});

app.post('/api/auth/logout', requireFirebaseUser, (req, res) => {
  if (!hasAllowedCookieMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/onedrive/files', requireFirebaseUser, (_req, res) => {
  res.status(410).json({ error: 'OneDrive integration has been disabled.' });
});

app.post('/api/onedrive/upload', requireFirebaseUser, (_req, res) => {
  res.status(410).json({ error: 'OneDrive integration has been disabled.' });
});

// 2. Unified OAuth callback: strictly requires Google Drive PKCE state + signed browser-bound cookie.
// Legacy OneDrive links or callbacks without valid Google Drive session context fail closed with 410 Gone.
app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const rawCtxCookie =
    typeof req.cookies?.[GDRIVE_OAUTH_CTX_COOKIE] === 'string'
      ? (req.cookies[GDRIVE_OAUTH_CTX_COOKIE] as string)
      : undefined;
  const ctx = verifyOAuthContextCookie(rawCtxCookie);
  const state = typeof req.query['state'] === 'string' ? req.query['state'] : '';
  const code = typeof req.query['code'] === 'string' ? req.query['code'] : '';
  const oauthError = typeof req.query['error'] === 'string' ? req.query['error'] : '';

  res.clearCookie(GDRIVE_OAUTH_CTX_COOKIE, getGDriveCookieOptions(req));

  if (!ctx || !state) {
    res
      .status(410)
      .type('html')
      .send('<!doctype html><html><body><p>Deprecated or invalid OAuth callback. Open Settings &gt; Google Drive Backup in Bitacorner to connect.</p></body></html>');
    return;
  }

  const oauthBundle = getGDriveOAuthService();
  const redirectUri = oauthBundle ? resolveCallbackRedirectUri(req, oauthBundle.redirectUris) : null;
  if (!oauthBundle || !redirectUri) {
    res
      .status(503)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Google Drive OAuth server configuration is incomplete.', ctx.openerOrigin));
    return;
  }

  const consumed = await oauthBundle.service.consume({
    state,
    expectedPurpose: ctx.purpose,
    sessionId: ctx.sid,
    redirectUri,
  });
  if (!consumed) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'OAuth session expired or did not match. Please try connecting again.', ctx.openerOrigin));
    return;
  }

  if (oauthError) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Google Drive authorization was cancelled.', ctx.openerOrigin));
    return;
  }

  if (!code) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Missing authorization code from Google.', ctx.openerOrigin));
    return;
  }

  try {
    const tokens = await exchangeCodeForGoogleTokens({
      code,
      codeVerifier: consumed.codeVerifier,
      redirectUri: consumed.redirectUri,
    });
    const fallbackEmail = ctx.purpose === 'admin_backup' ? getConfiguredAdminEmail() : '';
    const account = await fetchGoogleDriveAccountInfo(tokens.accessToken, {
      displayName: ctx.purpose === 'admin_backup' ? 'Admin Google Drive' : 'Google Drive',
      email: fallbackEmail,
    });

    if (ctx.purpose === 'admin_backup') {
      saveAdminDestinationConnection({
        ownerUid: ctx.uid,
        ownerEmail: getConfiguredAdminEmail(),
        account,
        tokens,
      });
    } else {
      savePersonalDriveConnection({
        uid: ctx.uid,
        account,
        tokens,
      });
    }

    res
      .status(200)
      .type('html')
      .send(renderOAuthCallbackHtml(true, undefined, ctx.openerOrigin));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Google Drive connection failed.';
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, msg, ctx.openerOrigin));
  }
});

function extractClientDriveToken(req: Request): string | null {
  const raw = req.header('x-google-drive-token');
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 20 || trimmed.length > 4096) return null;
  if (!/^[A-Za-z0-9._\-+/=]+$/.test(trimmed)) return null;
  return trimmed;
}

function extractBitacornerVideoIdFromUrl(videoUrl?: string): string | null {
  if (!videoUrl) return null;
  const match = videoUrl.match(/\/api\/videos\/([a-zA-Z0-9_\-]+)\/stream(?:\?|$)/);
  if (!match) return null;
  return isValidVideoId(match[1]) ? match[1] : null;
}

// 3. Live Google Drive status, OAuth start/disconnect, user consent/revocation, personal backup, and separate verified admin destination routes
app.get('/api/gdrive/status', requireFirebaseUser, (req: AuthenticatedRequest, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { configured } = getGoogleDriveCredentials();
  const redirectUris = getRegisteredHttpsRedirectUris();
  const serverOAuthReady = configured && redirectUris.length > 0;
  const personal = getPersonalDriveConnectionRecord(req.firebaseUid!);
  const consent = getUserConsentRecord(req.firebaseUid!);
  const isAdmin = isServerVerifiedAdmin(req.firebaseEmail, req.firebaseEmailVerified);

  let adminDestination:
    | {
        connected: boolean;
        schemaVerified: boolean;
        enabled: boolean;
        verifiedAt: string | null;
        lastBackupAt: string | null;
        account?: { displayName: string; email: string };
        consentedUsersCount: number;
        consentedUsers: Array<{
          uid: string;
          name: string;
          username: string;
          consentedAt: string;
          postsCount: number;
        }>;
      }
    | undefined;

  if (isAdmin) {
    const adminRec = getAdminDestinationRecord();
    const consentedSnapshots = listConsentedAdminSnapshots();
    adminDestination = {
      connected: Boolean(adminRec),
      schemaVerified: Boolean(adminRec?.record.schemaVerified),
      enabled: Boolean(adminRec?.record.schemaVerified && adminRec?.record.enabled),
      verifiedAt: adminRec?.record.verifiedAt ?? null,
      lastBackupAt: adminRec?.record.lastBackupAt ?? null,
      account: adminRec?.record.account,
      consentedUsersCount: consentedSnapshots.length,
      consentedUsers: consentedSnapshots.map((entry) => ({
        uid: entry.uid,
        name: entry.snapshot.profile.name || entry.snapshot.profile.username || entry.uid.slice(0, 8),
        username: entry.snapshot.profile.username || '',
        consentedAt: entry.consentedAt,
        postsCount: entry.snapshot.posts.length,
      })),
    };
  }

  const message = personal
    ? 'Google Drive is connected with narrow drive.file permission.'
    : 'Ready to connect Google Drive to back up your profile, settings, posts, and video files.';

  res.json({
    connected: Boolean(personal),
    configured: true,
    serverOAuthConfigured: serverOAuthReady,
    backendAvailable: true,
    scope: DRIVE_FILE_SCOPE,
    account: personal?.record.account,
    lastBackupAt: personal?.record.lastBackupAt ?? null,
    consent: {
      optedIn: consent.optedIn,
      consentedAt: consent.consentedAt,
      revokedAt: consent.revokedAt,
    },
    isAdmin,
    adminEmail: isAdmin ? getConfiguredAdminEmail() : undefined,
    adminDestination,
    message,
  });
});

app.post('/api/gdrive/connect/start', requireFirebaseUser, async (req: AuthenticatedRequest, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const body = (req.body || {}) as { target?: unknown };
  const target = body.target === 'admin' ? 'admin' : 'personal';
  if (target === 'admin' && !isServerVerifiedAdmin(req.firebaseEmail, req.firebaseEmailVerified)) {
    res.status(403).json({ error: 'Only the verified administrator can connect the admin Drive destination.' });
    return;
  }

  const oauthBundle = getGDriveOAuthService();
  if (!oauthBundle) {
    res.status(503).json({ error: 'Google Drive OAuth is not configured on the server.' });
    return;
  }
  const redirectUri = resolveCallbackRedirectUri(req, oauthBundle.redirectUris);
  if (!redirectUri) {
    res.status(400).json({ error: 'Current app origin is not registered as an HTTPS OAuth callback.' });
    return;
  }

  const purpose: OAuthPurpose = target === 'admin' ? 'admin_backup' : 'personal_backup';
  const sid = crypto.randomBytes(24).toString('hex');

  try {
    const { authorizationUrl, expiresAtMs } = await oauthBundle.service.begin({
      purpose,
      sessionId: sid,
      redirectUri,
      scopes: [DRIVE_FILE_SCOPE],
    });
    const parsedUrl = new URL(authorizationUrl);
    parsedUrl.searchParams.set('access_type', 'offline');
    parsedUrl.searchParams.set('prompt', 'consent');

    const openerOrigin = getMatchedOriginForReq(req) || getExpectedOrigin();
    const signedCtx = signOAuthContextCookie({
      sid,
      uid: req.firebaseUid!,
      purpose,
      openerOrigin,
      exp: expiresAtMs,
    });
    res.cookie(GDRIVE_OAUTH_CTX_COOKIE, signedCtx, getGDriveCookieOptions(req, 600_000));
    res.json({ url: parsedUrl.toString(), expiresAtMs });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Could not initiate Google Drive connection.',
    });
  }
});

app.post('/api/gdrive/disconnect', requireFirebaseUser, async (req: AuthenticatedRequest, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const body = (req.body || {}) as { target?: unknown };
  const target = body.target === 'admin' ? 'admin' : 'personal';

  if (target === 'admin') {
    if (!isServerVerifiedAdmin(req.firebaseEmail, req.firebaseEmailVerified)) {
      res.status(403).json({ error: 'Administrator access required.' });
      return;
    }
    const existing = getAdminDestinationRecord();
    if (existing) {
      await revokeGoogleDriveTokenBestEffort(existing.tokens);
      deleteAdminDestinationConnection();
    }
    res.json({ ok: true });
    return;
  }

  const existing = getPersonalDriveConnectionRecord(req.firebaseUid!);
  if (existing) {
    await revokeGoogleDriveTokenBestEffort(existing.tokens);
    deletePersonalDriveConnection(req.firebaseUid!);
  }
  res.json({ ok: true });
});

app.get('/api/gdrive/consent', requireFirebaseUser, (req: AuthenticatedRequest, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const record = getUserConsentRecord(req.firebaseUid!);
  res.json({
    optedIn: record.optedIn,
    consentedAt: record.consentedAt,
    revokedAt: record.revokedAt,
    updatedAt: record.updatedAt,
  });
});

app.post('/api/gdrive/consent', requireFirebaseUser, (req: AuthenticatedRequest, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const body = (req.body || {}) as { consent?: unknown; snapshot?: unknown };
  if (typeof body.consent !== 'boolean') {
    res.status(400).json({ error: 'Explicit boolean consent decision is required.' });
    return;
  }

  try {
    const updated = setUserConsentRecord({
      uid: req.firebaseUid!,
      optedIn: body.consent,
      rawSnapshot: body.consent ? body.snapshot : undefined,
    });
    res.json({
      ok: true,
      optedIn: updated.optedIn,
      consentedAt: updated.consentedAt,
      revokedAt: updated.revokedAt,
      updatedAt: updated.updatedAt,
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Invalid backup consent payload.',
    });
  }
});

app.post('/api/gdrive/backup', requireFirebaseUser, async (req: AuthenticatedRequest, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const body = (req.body || {}) as {
    consentConfirmed?: unknown;
    snapshot?: unknown;
    options?: {
      includeProfileAndSettings?: unknown;
      includePosts?: unknown;
      includeVideos?: unknown;
    };
  };
  if (body.consentConfirmed !== true) {
    res.status(400).json({ error: 'Explicit consent confirmation is required before backing up to Google Drive.' });
    return;
  }

  const includeProfileAndSettings = body.options?.includeProfileAndSettings !== false;
  const includePosts = body.options?.includePosts !== false;
  const includeVideos = body.options?.includeVideos !== false;
  if (!includeProfileAndSettings && !includePosts && !includeVideos) {
    res.status(400).json({ error: 'Select at least one category to back up.' });
    return;
  }

  const clientDriveToken = extractClientDriveToken(req);
  const existing = getPersonalDriveConnectionRecord(req.firebaseUid!);
  if (!clientDriveToken && !existing) {
    res.status(401).json({ error: 'Connect or re-authorize your Google Drive account first.' });
    return;
  }

  let sanitizedPayload;
  try {
    sanitizedPayload = sanitizeUserBackupPayload(req.firebaseUid!, body.snapshot);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Invalid backup payload.',
    });
    return;
  }

  try {
    let driveAccessToken = clientDriveToken || '';
    if (!driveAccessToken && existing) {
      const freshTokens = await refreshGoogleDriveTokenSet(existing.tokens);
      if (freshTokens.accessToken !== existing.tokens.accessToken) {
        savePersonalDriveConnection({
          uid: req.firebaseUid!,
          account: existing.record.account,
          tokens: freshTokens,
        });
      }
      driveAccessToken = freshTokens.accessToken;
    }

    let videosBackedUp = 0;
    let videosMissing = 0;

    if (includeVideos) {
      for (const post of sanitizedPayload.posts) {
        const videoId = extractBitacornerVideoIdFromUrl(post.videoUrl);
        if (!videoId) continue;
        const meta = getVideoMetaById(videoId);
        if (!meta || meta.ownerUid !== req.firebaseUid) {
          continue;
        }
        if (meta.driveFileId && DRIVE_FILE_ID_REGEX.test(meta.driveFileId)) {
          post.videoDriveFileId = meta.driveFileId;
          post.videoDriveUrl = `https://drive.google.com/file/d/${meta.driveFileId}/view`;
          videosBackedUp += 1;
          continue;
        }
        const diskPath = dataPathForVideo(videoId);
        try {
          const st = await fs.promises.stat(diskPath);
          if (!st.isFile() || st.size <= 0) {
            videosMissing += 1;
            continue;
          }
          const uploadedVideo = await uploadVideoFileToGoogleDrive({
            accessToken: driveAccessToken,
            folderName: 'Bitacorner Videos',
            fileName: `bitacorner_${meta.videoId}_${meta.fileName}`,
            mimeType: meta.mimeType || 'video/mp4',
            filePath: diskPath,
            totalBytes: st.size,
          });
          setVideoDriveFileId(meta.videoId, uploadedVideo.fileId);
          post.videoDriveFileId = uploadedVideo.fileId;
          post.videoDriveUrl = `https://drive.google.com/file/d/${uploadedVideo.fileId}/view`;
          videosBackedUp += 1;
        } catch (vidErr) {
          console.warn('[gdriveBackup] Real video file backup failed:', videoId, vidErr);
          videosMissing += 1;
        }
      }
    }

    const postsForJson = includePosts
      ? sanitizedPayload.posts
      : includeVideos
      ? sanitizedPayload.posts.filter((p) => Boolean(p.videoUrl || p.videoDriveFileId))
      : [];

    const manifestPayload = {
      schemaVersion: sanitizedPayload.schemaVersion,
      uid: sanitizedPayload.uid,
      exportedAt: sanitizedPayload.exportedAt,
      excludesMessages: true as const,
      backedUpScope: {
        profileAndSettings: includeProfileAndSettings,
        posts: includePosts,
        videos: includeVideos,
      },
      videosBackedUp,
      videosMissing,
      ...(includeProfileAndSettings
        ? {
            profile: sanitizedPayload.profile,
            accountSettings: sanitizedPayload.accountSettings,
          }
        : {}),
      posts: postsForJson,
    };

    const uploaded = await upsertJsonBackupInGoogleDrive({
      accessToken: driveAccessToken,
      folderName: 'Bitacorner Backups',
      fileName: 'bitacorner-personal-backup.json',
      payload: manifestPayload,
    });
    if (existing) touchPersonalLastBackup(req.firebaseUid!);

    res.json({
      ok: true,
      fileId: uploaded.fileId,
      fileName: uploaded.name,
      modifiedTime: uploaded.modifiedTime,
      postsBackedUp: postsForJson.length,
      videosBackedUp,
      videosMissing,
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Personal Google Drive backup upload failed.',
    });
  }
});

app.post(
  '/api/gdrive/admin/destination/verify',
  requireFirebaseUser,
  requireAdminUser,
  (req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!hasAllowedBearerMutationOrigin(req)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }

    const body = (req.body || {}) as { enabled?: unknown };
    const enabled = body.enabled !== false;

    try {
      const updated = verifyAndEnableAdminDestination(
        req.firebaseUid!,
        req.firebaseEmail!,
        enabled
      );
      res.json({
        ok: true,
        schemaVerified: updated.schemaVerified,
        enabled: updated.enabled,
        verifiedAt: updated.verifiedAt,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not verify admin destination schema.',
      });
    }
  }
);

app.post(
  '/api/gdrive/admin/backup',
  requireFirebaseUser,
  requireAdminUser,
  async (req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!hasAllowedBearerMutationOrigin(req)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }

    const adminDest = getAdminDestinationRecord();
    if (!adminDest) {
      res.status(400).json({ error: 'Admin Google Drive destination is not connected.' });
      return;
    }
    if (!adminDest.record.schemaVerified || !adminDest.record.enabled) {
      res.status(409).json({
        error: 'Admin Google Drive destination is disabled until its schema is verified.',
      });
      return;
    }

    const consentedSnapshots = listConsentedAdminSnapshots();
    if (consentedSnapshots.length === 0) {
      res.status(400).json({
        error: 'No users have given active consent for administrator backup.',
      });
      return;
    }

    try {
      const freshTokens = await refreshGoogleDriveTokenSet(adminDest.tokens);
      if (freshTokens.accessToken !== adminDest.tokens.accessToken) {
        updateAdminDestinationTokens(freshTokens);
      }

      const uploadedSummaries: Array<{
        uid: string;
        username: string;
        consentedAt: string;
        postsCount: number;
        fileId: string;
        modifiedTime: string;
      }> = [];

      for (const entry of consentedSnapshots) {
        const uploaded = await upsertJsonBackupInGoogleDrive({
          accessToken: freshTokens.accessToken,
          folderName: 'Bitacorner Admin Backups',
          fileName: `bitacorner-consented-user-${entry.uid.slice(0, 16)}.json`,
          payload: {
            schemaVersion: 1,
            destination: 'admin_google_drive',
            consentedAt: entry.consentedAt,
            excludesMessages: true,
            userRecord: entry.snapshot,
          },
        });
        uploadedSummaries.push({
          uid: entry.uid,
          username: entry.snapshot.profile.username,
          consentedAt: entry.consentedAt,
          postsCount: entry.snapshot.posts.length,
          fileId: uploaded.fileId,
          modifiedTime: uploaded.modifiedTime,
        });
      }

      const manifestUpload = await upsertJsonBackupInGoogleDrive({
        accessToken: freshTokens.accessToken,
        folderName: 'Bitacorner Admin Backups',
        fileName: 'bitacorner-admin-consent-manifest.json',
        payload: {
          schemaVersion: 1,
          destination: 'admin_google_drive',
          exportedAt: new Date().toISOString(),
          adminEmail: getConfiguredAdminEmail(),
          excludesMessages: true,
          consentedUsersCount: uploadedSummaries.length,
          users: uploadedSummaries,
        },
      });

      touchAdminLastBackup();
      res.json({
        ok: true,
        backedUpCount: uploadedSummaries.length,
        manifestFileId: manifestUpload.fileId,
        modifiedTime: manifestUpload.modifiedTime,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Admin Google Drive backup upload failed.',
      });
    }
  }
);

app.get(
  '/api/backup/webhost/status',
  requireFirebaseUser,
  requireAdminUser,
  async (_req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const cfg = getWebhostBackupConfig();
    if (!cfg.configured) {
      res.json({
        configured: false,
        host: cfg.host,
        reachable: false,
        writable: false,
        consentedUsersCount: listConsentedAdminSnapshots().length,
      });
      return;
    }
    const health = await checkWebhostBackupHealth(cfg);
    res.json({
      ...health,
      consentedUsersCount: listConsentedAdminSnapshots().length,
    });
  }
);

app.post(
  '/api/backup/webhost/run',
  requireFirebaseUser,
  requireAdminUser,
  async (req: AuthenticatedRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!hasAllowedBearerMutationOrigin(req)) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    const cfg = getWebhostBackupConfig();
    if (!cfg.configured) {
      res.status(400).json({
        error: 'Spaceship backup storage is not configured yet (set WEBHOST_BACKUP_URL and WEBHOST_BACKUP_TOKEN on the server).',
      });
      return;
    }

    const consentedSnapshots = listConsentedAdminSnapshots();
    if (consentedSnapshots.length === 0) {
      res.status(400).json({
        error: 'No users have given active consent for administrator backup.',
      });
      return;
    }

    try {
      const uploadedSummaries: Array<{
        uid: string;
        username: string;
        consentedAt: string;
        postsCount: number;
        fileName: string;
        bytes: number;
      }> = [];

      for (const entry of consentedSnapshots) {
        const fileName = `bitacorner-consented-user-${entry.uid.slice(0, 16)}.json`;
        const uploaded = await uploadJsonBackupToWebhost({
          config: cfg,
          fileName,
          kind: 'backup_json',
          payload: {
            schemaVersion: 1,
            destination: 'spaceship_webhost',
            consentedAt: entry.consentedAt,
            excludesMessages: true,
            userRecord: entry.snapshot,
          },
        });
        uploadedSummaries.push({
          uid: entry.uid,
          username: entry.snapshot.profile.username,
          consentedAt: entry.consentedAt,
          postsCount: entry.snapshot.posts.length,
          fileName: uploaded.fileName,
          bytes: uploaded.bytes,
        });
      }

      const manifestUpload = await uploadJsonBackupToWebhost({
        config: cfg,
        fileName: 'bitacorner-admin-consent-manifest.json',
        kind: 'manifest',
        payload: {
          schemaVersion: 1,
          destination: 'spaceship_webhost',
          exportedAt: new Date().toISOString(),
          adminEmail: req.firebaseEmail || getConfiguredAdminEmail(),
          excludesMessages: true,
          consentedUsersCount: uploadedSummaries.length,
          users: uploadedSummaries,
        },
      });

      touchAdminLastBackup();
      res.json({
        ok: true,
        backedUpCount: uploadedSummaries.length,
        manifestFile: manifestUpload.fileName,
        storedAt: manifestUpload.storedAt || new Date().toISOString(),
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Spaceship Web Hosting backup upload failed.',
      });
    }
  }
);

app.get(
  '/api/downloads/spaceship-backup-php',
  requireFirebaseUser,
  requireAdminUser,
  (_req: AuthenticatedRequest, res) => {
    const phpPath = path.resolve('server/spaceship-backup/bitacorner-backup.php');
    if (!fs.existsSync(phpPath)) {
      res.status(404).json({ error: 'Spaceship backup PHP script not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', 'attachment; filename="bitacorner-backup.php"');
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(phpPath);
  }
);

app.get(
  '/api/downloads/spaceship-site-zip',
  requireFirebaseUser,
  requireAdminUser,
  (_req: AuthenticatedRequest, res) => {
    const distDir = path.resolve('dist');
    const distIndex = path.join(distDir, 'index.html');
    if (!fs.existsSync(distIndex)) {
      res.status(404).json({ error: 'Compiled dist/ folder not found. Run npm run build first.' });
      return;
    }
    try {
      const zipBuf = buildZipFromDirectory(distDir, {
        excludePrefixes: ['assets/aistudio'],
      });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="bitacorner-public_html.zip"');
      res.setHeader('Content-Length', String(zipBuf.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuf);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Could not package built site ZIP.',
      });
    }
  }
);

// 6b. Cloudflare R2 Media Storage (bucket: bitacorner-media, folder: uploads)
const R2_AUTO_SYNC_INTERVAL_MS = 5 * 60_000;
const r2SyncState: {
  running: boolean;
  lastSyncAtIso: string | null;
  lastSyncedCount: number;
  lastFailedCount: number;
  lastError: string | null;
} = {
  running: false,
  lastSyncAtIso: null,
  lastSyncedCount: 0,
  lastFailedCount: 0,
  lastError: null,
};

async function runR2AutoSync(): Promise<{
  skipped?: string;
  synced: number;
  failed: number;
  pending: number;
}> {
  const cfg = getR2Config();
  if (!cfg.configured) {
    return { skipped: 'not_configured', synced: 0, failed: 0, pending: listCompleteVideosMissingR2().length };
  }
  if (r2SyncState.running) {
    return { skipped: 'already_running', synced: 0, failed: 0, pending: listCompleteVideosMissingR2().length };
  }

  r2SyncState.running = true;
  let synced = 0;
  let failed = 0;
  let lastError: string | null = null;
  try {
    const pending = listCompleteVideosMissingR2();
    for (const meta of pending) {
      try {
        const videoFilePath = dataPathForVideo(meta.videoId);
        const stat = await fs.promises.stat(videoFilePath);
        if (!stat.isFile() || stat.size <= 0) continue;
        const key = buildR2ObjectKey(cfg.folderPrefix, meta.videoId, meta.mimeType || 'video/mp4');
        await uploadFileToR2({
          config: cfg,
          objectKey: key,
          filePath: videoFilePath,
          mimeType: meta.mimeType || 'video/mp4',
          totalBytes: stat.size,
        });
        setVideoR2ObjectKey(meta.videoId, key);
        synced += 1;
      } catch (err) {
        failed += 1;
        lastError = err instanceof Error ? err.message.slice(0, 160) : 'R2 sync upload failed';
      }
    }
    r2SyncState.lastSyncAtIso = new Date().toISOString();
    r2SyncState.lastSyncedCount = synced;
    r2SyncState.lastFailedCount = failed;
    r2SyncState.lastError = lastError;
    return { synced, failed, pending: listCompleteVideosMissingR2().length };
  } finally {
    r2SyncState.running = false;
  }
}

const meetingRoomStore = new MeetingRoomStore();
const meetingSseStreams = new Map<string, Map<string, Response>>();

app.post(
  '/api/turn/credentials',
  createTurnCredentialsRouter({
    meetingRoomStore,
    verifyFirebaseBearer: async (req) => {
      const verified = await verifyFirebaseBearerUser(req);
      return verified.ok ? { uid: verified.uid } : null;
    },
    isAllowedOrigin: hasAllowedBearerMutationOrigin,
  })
);


function sendMeetingSseEvent(res: Response, event: string, data: unknown): void {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch {
    // Closed connection will be pruned on close event
  }
}

function broadcastMeetingEvent(
  roomId: string,
  event: string,
  data: unknown,
  excludePeerId?: string
): void {
  const peers = meetingSseStreams.get(roomId);
  if (!peers) return;
  for (const [peerId, res] of peers.entries()) {
    if (excludePeerId && peerId === excludePeerId) continue;
    sendMeetingSseEvent(res, event, data);
  }
}

function sendMeetingEventToPeer(
  roomId: string,
  toPeerId: string,
  event: string,
  data: unknown
): boolean {
  const target = meetingSseStreams.get(roomId)?.get(toPeerId);
  if (!target) return false;
  sendMeetingSseEvent(target, event, data);
  return true;
}

const meetingPruneTimer = setInterval(() => {
  const removed = meetingRoomStore.prune();
  for (const item of removed) {
    const stream = meetingSseStreams.get(item.roomId)?.get(item.peerId);
    if (stream) {
      meetingSseStreams.get(item.roomId)?.delete(item.peerId);
      try {
        stream.end();
      } catch {
        // Ignore already-closed stream
      }
    }
    broadcastMeetingEvent(item.roomId, 'peer:left', { peerId: item.peerId });
  }
  for (const [roomId, map] of meetingSseStreams.entries()) {
    if (map.size === 0) meetingSseStreams.delete(roomId);
  }
}, 20_000);
meetingPruneTimer.unref();

app.get('/api/meetings/:roomId/info', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''));
  if (!roomId) {
    res.status(400).json({ error: 'Invalid meeting room ID' });
    return;
  }
  res.json(meetingRoomStore.getRoomInfo(roomId));
});

app.post('/api/meetings/:roomId/join', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''));
  if (!roomId) {
    res.status(400).json({ error: 'Invalid meeting room ID' });
    return;
  }
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const result = meetingRoomStore.joinParticipant({
    roomId,
    peerId: typeof body['peerId'] === 'string' ? body['peerId'] : undefined,
    peerToken: typeof body['peerToken'] === 'string' ? body['peerToken'] : undefined,
    name: body['name'],
    title: body['title'],
    uid: typeof body['uid'] === 'string' ? body['uid'].slice(0, 128) : undefined,
    media: body['media'],
  });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  if (result.isNew) {
    broadcastMeetingEvent(
      roomId,
      'peer:joined',
      {
        peer: {
          peerId: result.participant.peerId,
          name: result.participant.name,
          ...(result.participant.uid ? { uid: result.participant.uid } : {}),
          media: result.participant.media,
          joinedAtMs: result.participant.joinedAtMs,
        },
      },
      result.peerId
    );
  }
  res.json({
    peerId: result.peerId,
    peerToken: result.peerToken,
    snapshot: result.snapshot,
  });
});

app.get('/api/meetings/:roomId/snapshot', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''));
  const peerId = String(req.query['peerId'] || '');
  const peerToken = String(req.query['token'] || '');
  if (!roomId || !MEETING_PEER_ID_RE.test(peerId) || !peerToken) {
    res.status(400).json({ error: 'Missing room, peerId, or token' });
    return;
  }
  if (!meetingRoomStore.verifyPeer(roomId, peerId, peerToken)) {
    res.status(403).json({ error: 'Unauthorized meeting snapshot' });
    return;
  }
  res.json({
    ok: true,
    snapshot: meetingRoomStore.getSnapshot(roomId),
  });
});

app.get('/api/meetings/:roomId/events', (req, res) => {
  const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''));
  const peerId = String(req.query['peerId'] || '');
  const peerToken = String(req.query['token'] || '');
  if (!roomId || !MEETING_PEER_ID_RE.test(peerId) || !peerToken) {
    res.status(400).json({ error: 'Missing room, peerId, or token' });
    return;
  }
  if (!meetingRoomStore.verifyPeer(roomId, peerId, peerToken)) {
    res.status(403).json({ error: 'Unauthorized meeting stream' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let roomStreams = meetingSseStreams.get(roomId);
  if (!roomStreams) {
    roomStreams = new Map();
    meetingSseStreams.set(roomId, roomStreams);
  }
  const previous = roomStreams.get(peerId);
  if (previous && previous !== res) {
    try {
      previous.end();
    } catch {
      // Ignore closed previous stream
    }
  }
  roomStreams.set(peerId, res);

  sendMeetingSseEvent(res, 'init', meetingRoomStore.getSnapshot(roomId));

  const heartbeatTimer = setInterval(() => {
    if (!meetingRoomStore.verifyPeer(roomId, peerId, peerToken)) {
      clearInterval(heartbeatTimer);
      try {
        res.end();
      } catch {
        // Ignore
      }
      return;
    }
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(heartbeatTimer);
    }
  }, 15_000);
  heartbeatTimer.unref();

  req.on('close', () => {
    clearInterval(heartbeatTimer);
    const currentMap = meetingSseStreams.get(roomId);
    if (currentMap && currentMap.get(peerId) === res) {
      currentMap.delete(peerId);
      if (currentMap.size === 0) meetingSseStreams.delete(roomId);
    }
  });
});

app.post('/api/meetings/:roomId/signal', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''));
  if (!roomId) {
    res.status(400).json({ error: 'Invalid meeting room ID' });
    return;
  }
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const fromPeerId = typeof body['peerId'] === 'string' ? body['peerId'] : '';
  const peerToken = typeof body['peerToken'] === 'string' ? body['peerToken'] : '';
  if (!meetingRoomStore.verifyPeer(roomId, fromPeerId, peerToken)) {
    res.status(403).json({ error: 'Unauthorized participant' });
    return;
  }
  if (!isValidSignalEnvelope(body)) {
    res.status(400).json({ error: 'Invalid WebRTC signal payload' });
    return;
  }
  if (body.toPeerId === fromPeerId) {
    res.status(400).json({ error: 'Cannot signal self' });
    return;
  }
  const delivered = sendMeetingEventToPeer(roomId, body.toPeerId, 'signal', {
    fromPeerId,
    kind: body.kind,
    payload: body.payload,
  });
  res.json({ ok: true, delivered });
});

app.post('/api/meetings/:roomId/media', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''));
  if (!roomId) {
    res.status(400).json({ error: 'Invalid meeting room ID' });
    return;
  }
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const peerId = typeof body['peerId'] === 'string' ? body['peerId'] : '';
  const peerToken = typeof body['peerToken'] === 'string' ? body['peerToken'] : '';
  const updated = meetingRoomStore.updateMedia(roomId, peerId, peerToken, body['media']);
  if (!updated) {
    res.status(403).json({ error: 'Unauthorized participant' });
    return;
  }
  broadcastMeetingEvent(roomId, 'peer:media', { peerId, media: updated }, peerId);
  res.json({ ok: true, media: updated });
});

app.post('/api/meetings/:roomId/chat', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''));
  if (!roomId) {
    res.status(400).json({ error: 'Invalid meeting room ID' });
    return;
  }
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const peerId = typeof body['peerId'] === 'string' ? body['peerId'] : '';
  const peerToken = typeof body['peerToken'] === 'string' ? body['peerToken'] : '';
  const added = meetingRoomStore.addChatMessage({
    roomId,
    peerId,
    peerToken,
    text: body['text'],
    messageId: typeof body['messageId'] === 'string' ? body['messageId'] : undefined,
  });
  if (!added) {
    res.status(400).json({ error: 'Could not send message' });
    return;
  }
  if (!added.duplicate) {
    broadcastMeetingEvent(roomId, 'chat:message', added.message);
  }
  res.json({ ok: true, message: added.message });
});

app.post('/api/meetings/:roomId/leave', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''));
  if (!roomId) {
    res.status(400).json({ error: 'Invalid meeting room ID' });
    return;
  }
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const peerId = typeof body['peerId'] === 'string' ? body['peerId'] : '';
  const peerToken = typeof body['peerToken'] === 'string' ? body['peerToken'] : undefined;
  const removed = meetingRoomStore.leaveParticipant(roomId, peerId, peerToken);
  if (!removed) {
    res.status(403).json({ error: 'Unauthorized leave request' });
    return;
  }
  const currentMap = meetingSseStreams.get(roomId);
  if (currentMap?.has(peerId)) {
    const stream = currentMap.get(peerId);
    currentMap.delete(peerId);
    if (currentMap.size === 0) meetingSseStreams.delete(roomId);
    try {
      stream?.end();
    } catch {
      // Ignore
    }
  }
  broadcastMeetingEvent(roomId, 'peer:left', { peerId });
  res.json({ ok: true });
});

app.get('/api/r2/status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const cfg = getR2Config();
  res.json({
    configured: cfg.configured,
    bucketName: cfg.bucketName,
    folderPrefix: cfg.folderPrefix,
    publicUrlConfigured: Boolean(cfg.publicBaseUrl),
    missing: cfg.missing,
    autoSync: {
      enabled: cfg.configured,
      intervalSec: Math.round(R2_AUTO_SYNC_INTERVAL_MS / 1000),
      running: r2SyncState.running,
      pendingCount: listCompleteVideosMissingR2().length,
      lastSyncAtIso: r2SyncState.lastSyncAtIso,
      lastSyncedCount: r2SyncState.lastSyncedCount,
      lastFailedCount: r2SyncState.lastFailedCount,
      lastError: r2SyncState.lastError,
    },
  });
});

app.post('/api/r2/sync-now', requireFirebaseUser, requireAdminUser, async (req: AuthenticatedRequest, res) => {
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const result = await runR2AutoSync();
  res.json({ ok: result.failed === 0 && result.skipped !== 'not_configured', ...result });
});

app.post('/api/r2/presign-upload', requireFirebaseUser, (req: AuthenticatedRequest, res) => {
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const cfg = getR2Config();
  if (!cfg.configured) {
    res.status(503).json({
      error: `Cloudflare R2 is not configured yet (missing: ${cfg.missing.join(', ')})`,
      bucketName: cfg.bucketName,
      folderPrefix: cfg.folderPrefix,
      missing: cfg.missing,
    });
    return;
  }

  const body = (req.body || {}) as {
    fileName?: unknown;
    mimeType?: unknown;
    totalBytes?: unknown;
  };
  const safeMime = resolveSafeR2Mime(body.mimeType);
  if (!safeMime) {
    res.status(400).json({ error: 'Unsupported media type. Allowed: video, image, or audio.' });
    return;
  }
  const totalBytes = typeof body.totalBytes === 'number' ? Math.floor(body.totalBytes) : 0;
  if (totalBytes < 0 || totalBytes > VIDEO_MAX_BYTES) {
    res.status(400).json({ error: 'File size must not exceed 4 GB.' });
    return;
  }

  const rawName = typeof body.fileName === 'string' && body.fileName.trim() ? body.fileName.trim() : 'media';
  const uidPrefix = (req.firebaseUid || 'usr').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'usr';
  const nonce = crypto.randomBytes(6).toString('hex');
  const objectKey = buildR2ObjectKey(cfg.folderPrefix, `${uidPrefix}_${nonce}_${rawName}`, safeMime);

  const presigned = createPresignedR2PutUrl({
    config: cfg,
    objectKey,
    contentType: safeMime,
  });

  res.json({
    ...presigned,
    bucketName: cfg.bucketName,
    folderPrefix: cfg.folderPrefix,
    contentType: safeMime,
  });
});

// 7. TikTok-max Video Upload (up to 4 GB & 60 minutes) with chunked upload + HTTP Range streaming
app.post('/api/videos/init', requireFirebaseUser, async (req: AuthenticatedRequest, res) => {
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const body = (req.body || {}) as {
    fileName?: unknown;
    mimeType?: unknown;
    totalBytes?: unknown;
    durationSec?: unknown;
  };
  const totalBytes = typeof body.totalBytes === 'number' ? Math.floor(body.totalBytes) : NaN;
  const durationSecRaw = typeof body.durationSec === 'number' ? Math.round(body.durationSec) : 0;

  if (!Number.isSafeInteger(totalBytes) || totalBytes < 1 || totalBytes > VIDEO_MAX_BYTES) {
    res.status(400).json({ error: 'Video must be between 1 byte and 4 GB.' });
    return;
  }
  if (!Number.isFinite(durationSecRaw) || durationSecRaw < 0 || durationSecRaw > VIDEO_MAX_DURATION_SEC) {
    res.status(400).json({ error: 'Video duration cannot exceed 60 minutes.' });
    return;
  }

  const mimeType = resolveAllowedVideoMime(body.mimeType, body.fileName);
  if (!mimeType) {
    res.status(400).json({ error: 'Unsupported video format. Please choose MP4, MOV, WebM, M4V, 3GP, or OGV.' });
    return;
  }

  try {
    const meta = await initVideoUploadSession({
      ownerUid: req.firebaseUid!,
      mimeType,
      fileName: typeof body.fileName === 'string' ? body.fileName : 'video.mp4',
      totalBytes,
      durationSec: durationSecRaw,
    });
    res.json({
      uploadId: meta.uploadId,
      videoId: meta.videoId,
      chunkSize: VIDEO_CHUNK_SIZE,
      maxBytes: VIDEO_MAX_BYTES,
      maxDurationSec: VIDEO_MAX_DURATION_SEC,
    });
  } catch (err) {
    res.status(507).json({
      error: err instanceof Error ? err.message : 'Could not initialize video upload',
    });
  }
});

const handleVideoChunkUpload = async (req: AuthenticatedRequest, res: Response) => {
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const uploadId = typeof req.params['uploadId'] === 'string' ? req.params['uploadId'] : '';
  const offsetRaw = typeof req.query['offset'] === 'string' ? Number(req.query['offset']) : NaN;
  if (!isValidVideoId(uploadId) || !Number.isSafeInteger(offsetRaw) || offsetRaw < 0) {
    res.status(400).json({ error: 'Invalid uploadId or chunk offset' });
    return;
  }
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    res.status(400).json({ error: 'Binary video chunk body required' });
    return;
  }

  try {
    const updated = await writeVideoChunk({
      uploadId,
      ownerUid: req.firebaseUid!,
      offset: offsetRaw,
      chunk: req.body,
    });
    res.json({
      ok: true,
      offset: offsetRaw,
      written: req.body.length,
      receivedBytes: updated.receivedBytes,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Chunk write failed';
    const status = msg === 'Forbidden' ? 403 : msg === 'Upload session not found' ? 404 : 400;
    res.status(status).json({ error: msg });
  }
};

app.post(
  '/api/videos/chunk/:uploadId',
  requireFirebaseUser,
  express.raw({ type: () => true, limit: '8mb' }),
  handleVideoChunkUpload
);

app.put(
  '/api/videos/chunk/:uploadId',
  requireFirebaseUser,
  express.raw({ type: () => true, limit: '8mb' }),
  handleVideoChunkUpload
);

const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_\-]{10,128}$/;
const VIDEO_DRIVE_ARCHIVE_LIMIT_BYTES = 250 * 1024 * 1024;
let cachedEnvDriveToken: { accessToken: string; expiryDateMs: number } | null = null;

async function resolveVideoArchiveAccessToken(
  preferredUid?: string,
  clientAccessToken?: string | null
): Promise<string | null> {
  if (clientAccessToken) {
    return clientAccessToken;
  }

  const adminDest = getAdminDestinationRecord();
  if (adminDest) {
    try {
      const fresh = await refreshGoogleDriveTokenSet(adminDest.tokens);
      if (fresh.accessToken !== adminDest.tokens.accessToken) {
        updateAdminDestinationTokens(fresh);
      }
      return fresh.accessToken;
    } catch {
      // Fall through to env or personal token
    }
  }

  const envRefreshToken = (process.env['GDRIVE_ADMIN_REFRESH_TOKEN'] || '').trim();
  if (envRefreshToken) {
    try {
      if (cachedEnvDriveToken && Date.now() < cachedEnvDriveToken.expiryDateMs - 60_000) {
        return cachedEnvDriveToken.accessToken;
      }
      const fresh = await refreshGoogleDriveTokenSet({
        accessToken: '',
        refreshToken: envRefreshToken,
        expiryDateMs: 0,
        scope: DRIVE_FILE_SCOPE,
        tokenType: 'Bearer',
      });
      cachedEnvDriveToken = {
        accessToken: fresh.accessToken,
        expiryDateMs: fresh.expiryDateMs,
      };
      return fresh.accessToken;
    } catch {
      // Fall through
    }
  }

  if (preferredUid) {
    const personal = getPersonalDriveConnectionRecord(preferredUid);
    if (personal) {
      try {
        const fresh = await refreshGoogleDriveTokenSet(personal.tokens);
        if (fresh.accessToken !== personal.tokens.accessToken) {
          savePersonalDriveConnection({
            uid: preferredUid,
            account: personal.record.account,
            tokens: fresh,
          });
        }
        return fresh.accessToken;
      } catch {
        // Ignore
      }
    }
  }

  return null;
}

function readSafeDriveFileIdFromReq(req: Request, metaDriveId?: string): string | null {
  const rawQuery = typeof req.query['df'] === 'string' ? req.query['df'].trim() : '';
  if (rawQuery && DRIVE_FILE_ID_REGEX.test(rawQuery)) {
    return rawQuery;
  }
  if (metaDriveId && DRIVE_FILE_ID_REGEX.test(metaDriveId)) {
    return metaDriveId;
  }
  return null;
}

app.post('/api/videos/complete/:uploadId', requireFirebaseUser, async (req: AuthenticatedRequest, res) => {
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const uploadId = typeof req.params['uploadId'] === 'string' ? req.params['uploadId'] : '';
  if (!isValidVideoId(uploadId)) {
    res.status(400).json({ error: 'Invalid uploadId' });
    return;
  }

  try {
    const meta = await finalizeVideoUpload({
      uploadId,
      ownerUid: req.firebaseUid!,
    });

    let driveFileId: string | undefined;
    if (meta.totalBytes <= VIDEO_DRIVE_ARCHIVE_LIMIT_BYTES) {
      try {
        const clientDriveToken = extractClientDriveToken(req);
        const archiveToken = await resolveVideoArchiveAccessToken(req.firebaseUid, clientDriveToken);
        if (archiveToken) {
          const uploadedDrive = await uploadVideoFileToGoogleDrive({
            accessToken: archiveToken,
            folderName: 'Bitacorner Videos',
            fileName: `bitacorner_${meta.videoId}_${meta.fileName}`,
            mimeType: meta.mimeType || 'video/mp4',
            filePath: dataPathForVideo(meta.videoId),
            totalBytes: meta.totalBytes,
          });
          driveFileId = uploadedDrive.fileId;
          setVideoDriveFileId(meta.videoId, driveFileId);
        }
      } catch (driveErr) {
        console.warn('[videoArchive] Non-fatal Google Drive mirror failed:', driveErr);
      }
    }

    const r2Cfg = getR2Config();
    let r2ObjectKey: string | undefined;
    let r2PublicUrl: string | undefined;
    if (r2Cfg.configured) {
      try {
        const videoFilePath = dataPathForVideo(meta.videoId);
        const key = buildR2ObjectKey(r2Cfg.folderPrefix, meta.videoId, meta.mimeType || 'video/mp4');
        const uploadedR2 = await uploadFileToR2({
          config: r2Cfg,
          objectKey: key,
          filePath: videoFilePath,
          mimeType: meta.mimeType || 'video/mp4',
          totalBytes: meta.totalBytes,
        });
        r2ObjectKey = uploadedR2.objectKey;
        r2PublicUrl = uploadedR2.publicUrl || undefined;
        setVideoR2ObjectKey(meta.videoId, r2ObjectKey);
      } catch (r2Err) {
        console.warn('[videoArchive] Non-fatal Cloudflare R2 upload failed:', r2Err);
      }
    }

    const webhostCfg = getWebhostBackupConfig();
    if (webhostCfg.configured) {
      const videoFilePath = dataPathForVideo(meta.videoId);
      void uploadVideoFileToWebhost({
        config: webhostCfg,
        fileName: `${meta.videoId}.mp4`,
        mimeType: meta.mimeType || 'video/mp4',
        filePath: videoFilePath,
        totalBytes: meta.totalBytes,
      }).catch((whErr) => {
        console.warn('[videoArchive] Non-fatal Spaceship Web Hosting mirror failed:', whErr);
      });
    }

    res.json({
      videoId: meta.videoId,
      streamUrl: `/api/videos/${meta.videoId}/stream`,
      size: meta.totalBytes,
      durationSec: meta.durationSec,
      mimeType: meta.mimeType,
      ...(driveFileId ? { driveFileId } : {}),
      ...(r2ObjectKey ? { r2ObjectKey } : {}),
      ...(r2PublicUrl ? { r2PublicUrl } : {}),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Could not finalize video';
    const status = msg === 'Forbidden' ? 403 : msg === 'Upload session not found' ? 404 : 400;
    res.status(status).json({ error: msg });
  }
});

app.delete('/api/videos/:videoId', requireFirebaseUser, (req: AuthenticatedRequest, res) => {
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }

  const videoId = typeof req.params['videoId'] === 'string' ? req.params['videoId'] : '';
  if (!isValidVideoId(videoId)) {
    res.status(400).json({ error: 'Invalid video ID' });
    return;
  }

  const existingMeta = getVideoMetaById(videoId);
  const result = deleteVideoByOwner(videoId, req.firebaseUid!);
  if (result === 'forbidden') {
    res.status(403).json({ error: 'Only the video owner can delete this video' });
    return;
  }
  if (result === 'not_found') {
    res.status(404).json({ error: 'Video not found' });
    return;
  }
  const r2Cfg = getR2Config();
  if (r2Cfg.configured && existingMeta?.r2ObjectKey) {
    void deleteObjectFromR2({
      config: r2Cfg,
      objectKey: existingMeta.r2ObjectKey,
    }).catch(() => undefined);
  }
  res.json({ ok: true });
});

app.get('/api/videos/:videoId/info', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const videoId = typeof req.params['videoId'] === 'string' ? req.params['videoId'] : '';
  const meta = getVideoMetaById(videoId);
  if (meta && meta.complete) {
    try {
      const filePath = dataPathForVideo(videoId);
      const stat = await fs.promises.stat(filePath);
      if (stat.isFile() && stat.size > 0) {
        res.json({
          videoId,
          exists: true,
          size: stat.size,
          mimeType: meta.mimeType || 'video/mp4',
          durationSec: meta.durationSec || 0,
        });
        return;
      }
    } catch {
      // Local disk file missing — try Drive fallback below
    }
  }

  const driveFileId = readSafeDriveFileIdFromReq(req, meta?.driveFileId);
  if (driveFileId) {
    try {
      const archiveToken = await resolveVideoArchiveAccessToken(meta?.ownerUid);
      if (archiveToken) {
        const driveMeta = await getGoogleDriveVideoMeta(archiveToken, driveFileId);
        if (driveMeta) {
          res.json({
            videoId,
            exists: true,
            size: driveMeta.size,
            mimeType: meta?.mimeType || driveMeta.mimeType || 'video/mp4',
            durationSec: meta?.durationSec || 0,
          });
          return;
        }
      }
    } catch {
      // Fall through to 404
    }
  }

  const r2Cfg = getR2Config();
  if (r2Cfg.configured && isValidVideoId(videoId)) {
    try {
      const candidateKey =
        meta?.r2ObjectKey || buildR2ObjectKey(r2Cfg.folderPrefix, videoId, meta?.mimeType || 'video/mp4');
      let resolvedKey = candidateKey;
      let r2Res = await fetchObjectFromR2({
        config: r2Cfg,
        objectKey: resolvedKey,
        method: 'HEAD',
      });
      if (!r2Res) {
        const foundKey = await findR2ObjectKeyByPrefix({
          config: r2Cfg,
          prefix: `${r2Cfg.folderPrefix}/${videoId}`,
        });
        if (foundKey && foundKey !== resolvedKey) {
          resolvedKey = foundKey;
          r2Res = await fetchObjectFromR2({
            config: r2Cfg,
            objectKey: resolvedKey,
            method: 'HEAD',
          });
        }
      }
      if (r2Res) {
        if (meta && !meta.r2ObjectKey) {
          setVideoR2ObjectKey(videoId, resolvedKey);
        }
        const sizeHeader = Number(r2Res.headers.get('content-length') || '0');
        res.json({
          videoId,
          exists: true,
          size: Number.isFinite(sizeHeader) && sizeHeader > 0 ? sizeHeader : meta?.totalBytes || 0,
          mimeType: meta?.mimeType || r2Res.headers.get('content-type') || 'video/mp4',
          durationSec: meta?.durationSec || 0,
          source: 'r2',
          ...(buildR2PublicUrl(r2Cfg, resolvedKey) ? { publicUrl: buildR2PublicUrl(r2Cfg, resolvedKey) } : {}),
        });
        return;
      }
    } catch {
      // Fall through to Spaceship / 404
    }
  }

  const webhostCfg = getWebhostBackupConfig();
  if (webhostCfg.configured && isValidVideoId(videoId)) {
    try {
      const whRes = await fetchVideoStreamFromWebhost({
        config: webhostCfg,
        fileName: `${videoId}.mp4`,
        method: 'HEAD',
      });
      if (whRes) {
        const sizeHeader = Number(whRes.headers.get('content-length') || '0');
        res.json({
          videoId,
          exists: true,
          size: Number.isFinite(sizeHeader) && sizeHeader > 0 ? sizeHeader : meta?.totalBytes || 0,
          mimeType: meta?.mimeType || whRes.headers.get('content-type') || 'video/mp4',
          durationSec: meta?.durationSec || 0,
          source: 'spaceship',
        });
        return;
      }
    } catch {
      // Fall through to 404
    }
  }

  res.status(404).json({ videoId, exists: false, error: 'Video stream unavailable' });
});

app.get('/api/videos/:videoId/stream', async (req, res) => {
  const videoId = typeof req.params['videoId'] === 'string' ? req.params['videoId'] : '';
  const meta = getVideoMetaById(videoId);
  const driveFileId = readSafeDriveFileIdFromReq(req, meta?.driveFileId);

  let filePath = '';
  let fileSize = 0;
  let localFound = false;

  if (meta && meta.complete) {
    try {
      filePath = dataPathForVideo(videoId);
      const stat = await fs.promises.stat(filePath);
      if (stat.isFile() && stat.size > 0) {
        fileSize = stat.size;
        localFound = true;
      }
    } catch {
      localFound = false;
    }
  }

  if (!localFound && driveFileId) {
    try {
      const archiveToken = await resolveVideoArchiveAccessToken(meta?.ownerUid);
      if (archiveToken) {
        const driveMeta = await getGoogleDriveVideoMeta(archiveToken, driveFileId);
        if (driveMeta) {
          const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range.trim() : undefined;
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Content-Type', meta?.mimeType || driveMeta.mimeType || 'video/mp4');
          res.setHeader('Content-Disposition', 'inline');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
          res.setHeader('Vary', 'Origin, Range');

          if (req.method === 'HEAD') {
            res.status(200);
            res.setHeader('Content-Length', String(driveMeta.size));
            res.end();
            return;
          }

          const driveRes = await fetchGoogleDriveMediaResponse(archiveToken, driveFileId, rangeHeader);
          if (driveRes.ok || driveRes.status === 206) {
            res.status(driveRes.status);
            const upstreamRange = driveRes.headers.get('content-range');
            const upstreamLen = driveRes.headers.get('content-length');
            if (upstreamRange) res.setHeader('Content-Range', upstreamRange);
            if (upstreamLen) res.setHeader('Content-Length', upstreamLen);
            if (!driveRes.body) {
              res.end();
              return;
            }
            const nodeStream = Readable.fromWeb(driveRes.body as unknown as NodeWebReadableStream<Uint8Array>);
            nodeStream.on('error', () => {
              if (!res.headersSent) res.status(500).end();
              else res.end();
            });
            res.on('close', () => nodeStream.destroy());
            nodeStream.pipe(res);
            return;
          }
        }
      }
    } catch {
      // Fall through to 404
    }
  }

  if (!localFound) {
    const r2Cfg = getR2Config();
    if (r2Cfg.configured && isValidVideoId(videoId)) {
      try {
        const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range.trim() : undefined;
        const candidateKey =
          meta?.r2ObjectKey || buildR2ObjectKey(r2Cfg.folderPrefix, videoId, meta?.mimeType || 'video/mp4');
        let resolvedKey = candidateKey;
        let r2Res = await fetchObjectFromR2({
          config: r2Cfg,
          objectKey: resolvedKey,
          rangeHeader,
          method: req.method === 'HEAD' ? 'HEAD' : 'GET',
        });
        if (!r2Res) {
          const foundKey = await findR2ObjectKeyByPrefix({
            config: r2Cfg,
            prefix: `${r2Cfg.folderPrefix}/${videoId}`,
          });
          if (foundKey && foundKey !== resolvedKey) {
            resolvedKey = foundKey;
            r2Res = await fetchObjectFromR2({
              config: r2Cfg,
              objectKey: resolvedKey,
              rangeHeader,
              method: req.method === 'HEAD' ? 'HEAD' : 'GET',
            });
          }
        }
        if (r2Res) {
          if (meta && !meta.r2ObjectKey) {
            setVideoR2ObjectKey(videoId, resolvedKey);
          }
          res.status(r2Res.status);
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Content-Type', meta?.mimeType || r2Res.headers.get('content-type') || 'video/mp4');
          res.setHeader('Content-Disposition', 'inline');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
          res.setHeader('Vary', 'Origin, Range');
          const upstreamRange = r2Res.headers.get('content-range');
          const upstreamLen = r2Res.headers.get('content-length');
          if (upstreamRange) res.setHeader('Content-Range', upstreamRange);
          if (upstreamLen) res.setHeader('Content-Length', upstreamLen);
          if (req.method === 'HEAD' || !r2Res.body) {
            res.end();
            return;
          }
          const nodeStream = Readable.fromWeb(r2Res.body as unknown as NodeWebReadableStream<Uint8Array>);
          nodeStream.on('error', () => {
            if (!res.headersSent) res.status(500).end();
            else res.end();
          });
          res.on('close', () => nodeStream.destroy());
          nodeStream.pipe(res);
          return;
        }
      } catch {
        // Fall through to Spaceship / 404
      }
    }

    const webhostCfg = getWebhostBackupConfig();
    if (webhostCfg.configured && isValidVideoId(videoId)) {
      try {
        const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range.trim() : undefined;
        const whRes = await fetchVideoStreamFromWebhost({
          config: webhostCfg,
          fileName: `${videoId}.mp4`,
          rangeHeader,
          method: req.method === 'HEAD' ? 'HEAD' : 'GET',
        });
        if (whRes) {
          res.status(whRes.status);
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Content-Type', meta?.mimeType || whRes.headers.get('content-type') || 'video/mp4');
          res.setHeader('Content-Disposition', 'inline');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
          res.setHeader('Vary', 'Origin, Range');
          const upstreamRange = whRes.headers.get('content-range');
          const upstreamLen = whRes.headers.get('content-length');
          if (upstreamRange) res.setHeader('Content-Range', upstreamRange);
          if (upstreamLen) res.setHeader('Content-Length', upstreamLen);
          if (req.method === 'HEAD' || !whRes.body) {
            res.end();
            return;
          }
          const nodeStream = Readable.fromWeb(whRes.body as unknown as NodeWebReadableStream<Uint8Array>);
          nodeStream.on('error', () => {
            if (!res.headersSent) res.status(500).end();
            else res.end();
          });
          res.on('close', () => nodeStream.destroy());
          nodeStream.pipe(res);
          return;
        }
      } catch {
        // Fall through to 404
      }
    }
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({ error: 'Video not found', code: 'VIDEO_NOT_FOUND' });
    return;
  }

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', meta?.mimeType || 'video/mp4');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Vary', 'Origin, Range');

  const rangeHeader = req.headers.range;
  if (!rangeHeader) {
    res.status(200);
    res.setHeader('Content-Length', String(fileSize));
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) res.status(500).end();
      else res.end();
    });
    res.on('close', () => stream.destroy());
    stream.pipe(res);
    return;
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
  if (!match) {
    res.status(416);
    res.setHeader('Content-Range', `bytes */${fileSize}`);
    res.end();
    return;
  }

  let start: number;
  let end: number;
  if (match[1] === '' && match[2] !== '') {
    const suffixLen = Number(match[2]);
    if (!Number.isSafeInteger(suffixLen) || suffixLen <= 0) {
      res.status(416);
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      res.end();
      return;
    }
    start = Math.max(0, fileSize - suffixLen);
    end = fileSize - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === '' ? fileSize - 1 : Number(match[2]);
  }

  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    end < start ||
    start >= fileSize
  ) {
    res.status(416);
    res.setHeader('Content-Range', `bytes */${fileSize}`);
    res.end();
    return;
  }
  end = Math.min(end, fileSize - 1);

  const chunkSize = end - start + 1;
  res.status(206);
  res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
  res.setHeader('Content-Length', String(chunkSize));

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = fs.createReadStream(filePath, { start, end });
  stream.on('error', () => {
    if (!res.headersSent) res.status(500).end();
    else res.end();
  });
  res.on('close', () => stream.destroy());
  stream.pipe(res);
});

app.get('/api/downloads/bitacorner-video-router.zip', (_req, res) => {
  const routerCandidates = [
    path.resolve('server', 'bitacornerVideoRouter.mjs'),
    typeof import.meta.dirname === 'string'
      ? path.resolve(import.meta.dirname, 'server', 'bitacornerVideoRouter.mjs')
      : '',
  ].filter(Boolean);

  let routerSource = '';
  for (const candidate of routerCandidates) {
    try {
      routerSource = fs.readFileSync(candidate, 'utf8');
      break;
    } catch {
      // Try next path
    }
  }
  if (!routerSource) {
    res.status(404).json({ error: 'Router module file not found' });
    return;
  }

  const exampleServer = `import express from 'express';
import { createVideoUploadRouter } from './bitacornerVideoRouter.mjs';

const app = express();
app.set('trust proxy', 1);

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use(
  '/api/videos',
  createVideoUploadRouter({
    // Add your frontend URL(s) if hosted on a separate domain:
    // allowedOrigins: ['https://your-frontend-domain.com'],
  })
);

const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () => {
  console.log(\`Bitacorner video server listening on http://0.0.0.0:\${port}\`);
});
`;

  const starterPkg = JSON.stringify(
    {
      name: 'bitacorner-video-router',
      version: '1.0.0',
      private: true,
      type: 'module',
      scripts: {
        start: 'node server.mjs',
      },
      dependencies: {
        express: '^5.1.0',
      },
    },
    null,
    2
  );

  const readme = `# Bitacorner Video Upload Router (Node.js)

Supports chunked uploads up to 4 GB / 60 minutes (TikTok spec) and HTTP 206 Range streaming.

## Quick start

1. Install Express:
   \`\`\`bash
   npm install
   \`\`\`
2. Start the server:
   \`\`\`bash
   npm start
   \`\`\`
3. Or import \`bitacornerVideoRouter.mjs\` into your existing Node.js Express app:
   \`\`\`js
   import { createVideoUploadRouter } from './bitacornerVideoRouter.mjs';
   app.use('/api/videos', createVideoUploadRouter());
   \`\`\`
`;

  const zipBuffer = createZipBuffer([
    { name: 'bitacorner-video-router/bitacornerVideoRouter.mjs', content: routerSource },
    { name: 'bitacorner-video-router/server.mjs', content: exampleServer },
    { name: 'bitacorner-video-router/package.json', content: `${starterPkg}\n` },
    { name: 'bitacorner-video-router/README.md', content: readme },
  ]);

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="bitacorner-video-router.zip"');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Length', String(zipBuffer.length));
  res.send(zipBuffer);
});

app.get('/api/push/public-key', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    res.json({ publicKey: getVapidPublicKey() });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Push notifications unavailable',
    });
  }
});

app.post('/api/push/subscribe', requireFirebaseUser, (req: AuthenticatedRequest, res) => {
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const sub = sanitizeIncomingSubscription(req.body?.subscription ?? req.body);
  if (!sub) {
    res.status(400).json({ error: 'Invalid Web Push subscription payload' });
    return;
  }
  const count = saveUserPushSubscription(req.firebaseUid!, sub);
  res.json({ ok: true, devices: count });
});

app.post('/api/push/unsubscribe', requireFirebaseUser, (req: AuthenticatedRequest, res) => {
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : undefined;
  removeUserPushSubscription(req.firebaseUid!, endpoint);
  res.json({ ok: true });
});

app.post('/api/push/dispatch', requireFirebaseUser, async (req: AuthenticatedRequest, res) => {
  if (!hasAllowedBearerMutationOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  const body = (req.body || {}) as {
    recipientUid?: unknown;
    title?: unknown;
    body?: unknown;
    url?: unknown;
    tag?: unknown;
  };
  const recipientUid = typeof body.recipientUid === 'string' ? body.recipientUid.trim() : '';
  const msgBody = typeof body.body === 'string' ? body.body.trim() : '';
  const title = typeof body.title === 'string' ? body.title.trim() : 'Bitacorner';
  const url = typeof body.url === 'string' ? body.url.trim() : '/';
  const tag = typeof body.tag === 'string' ? body.tag.trim() : 'bitacorner';

  if (!recipientUid || !/^[a-zA-Z0-9_-]{1,128}$/.test(recipientUid) || !msgBody) {
    res.status(400).json({ error: 'Valid recipientUid and message body are required' });
    return;
  }

  try {
    const result = await sendWebPushToUser({
      recipientUid,
      title,
      body: msgBody,
      url,
      tag,
    });
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Push dispatch failed',
    });
  }
});

app.get('/.well-known/assetlinks.json', (_req, res) => {
  res.type('application/json');
  res.setHeader('Cache-Control', 'public, max-age=300');
  for (const candidate of [
    path.resolve('public/.well-known/assetlinks.json'),
    path.resolve('dist/.well-known/assetlinks.json'),
  ]) {
    if (fs.existsSync(candidate)) {
      res.send(fs.readFileSync(candidate, 'utf8'));
      return;
    }
  }
  res.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'cfd.bitacorn.twa',
        sha256_cert_fingerprints: [
          'A9:91:0C:C1:B4:5D:0C:AF:C6:77:66:C8:CB:50:BD:EF:7F:A3:4C:A0:A8:8B:ED:09:90:8C:80:45:FF:87:DB:5B',
          'AF:B3:FB:79:4C:82:27:39:07:0D:7B:36:77:F5:76:9A:D1:47:1F:79:2A:2E:35:80:10:BB:C5:6F:B1:48:73:FD',
        ],
      },
    },
  ]);
});

app.get(
  ['/privacy', '/privacy.html', '/privacy-policy', '/privacy-policy.html'],
  (_req, res) => {
    for (const candidate of [
      path.resolve('public/privacy.html'),
      path.resolve('dist/privacy.html'),
    ]) {
      if (fs.existsSync(candidate)) {
        res.type('text/html');
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.sendFile(candidate);
        return;
      }
    }
    res.status(404).type('text/plain').send('Privacy Policy not found');
  }
);

app.get(
  ['/terms', '/terms.html', '/terms-of-service', '/terms-of-service.html'],
  (_req, res) => {
    for (const candidate of [
      path.resolve('public/terms.html'),
      path.resolve('dist/terms.html'),
    ]) {
      if (fs.existsSync(candidate)) {
        res.type('text/html');
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.sendFile(candidate);
        return;
      }
    }
    res.status(404).type('text/plain').send('Terms of Service not found');
  }
);

app.get('/public/privacy.html', (_req, res) => res.redirect(301, '/privacy.html'));
app.get('/public/terms.html', (_req, res) => res.redirect(301, '/terms.html'));

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  if (req.path.startsWith('/api/')) {
    const status =
      typeof (err as { status?: unknown })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      status < 500 && err instanceof Error
        ? err.message
        : 'Server error processing video request';
    res.status(status).json({ error: message });
    return;
  }
  next(err);
});

async function startServer() {
  const port = Number(process.env['APPLICATION_PORT'] || process.env['PORT'] || 3000);
  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const startMarker = 'const transport = normalizeModuleRunnerTransport(';
        const endMarker = '\nlet willUnload = false;';
        const startIdx = result.code.indexOf(startMarker);
        const endIdx = startIdx >= 0 ? result.code.indexOf(endMarker, startIdx) : -1;
        const safeCode =
          startIdx >= 0 && endIdx > startIdx
            ? `${result.code.slice(0, startIdx)}const transport = normalizeModuleRunnerTransport({\n  async connect() {},\n  async disconnect() {},\n  async send() {},\n});${result.code.slice(endIdx)}`
            : result.code;
        res
          .status(200)
          .type('application/javascript')
          .setHeader('Cache-Control', 'no-cache')
          .send(safeCode);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve('dist');
    app.use(
      express.static(distPath, {
        dotfiles: 'allow',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.endsWith('assetlinks.json')) {
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Cache-Control', 'public, max-age=300');
          }
        },
      })
    );
    app.get(/.*/, (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint not found' });
        return;
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
    if (getR2Config().configured) {
      const bootTimer = setTimeout(() => {
        void runR2AutoSync().catch(() => undefined);
      }, 15_000);
      bootTimer.unref();
      const syncTimer = setInterval(() => {
        void runR2AutoSync().catch(() => undefined);
      }, R2_AUTO_SYNC_INTERVAL_MS);
      syncTimer.unref();
    }
  });
}

startServer();
