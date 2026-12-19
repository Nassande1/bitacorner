import crypto from 'node:crypto';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_SESSIONS = 5000;

const DEFAULT_PREVIEW_ORIGINS = [
  'https://bitacorn.cfd',
  'https://www.bitacorn.cfd',
  'https://muyimbwad3gmail.com.bitacorn.cfd',
  'https://185194f4091dca23f423541f1cbd1d4f.ingress-vorlis.hyperlift.io',
  'https://bitacorner.onrender.com',
  'https://boss-betting-50105.web.app',
  'https://boss-betting-50105.firebaseapp.com',
  'https://bitacorner-f09a3--preview-xxbe2skj.web.app',
  'https://bitacorner-f09a3-webapp.web.app',
];

interface PendingStateEntry {
  nonceHash: string;
  ownerUid: string;
  openerOrigin: string;
  expiresAt: number;
}

interface SessionEntry {
  accessToken: string;
  refreshToken?: string;
  ownerUid: string;
  expiresAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __oauthPendingStates?: Map<string, PendingStateEntry>;
  __oauthSessions?: Map<string, SessionEntry>;
};

const pendingStates = (globalStore.__oauthPendingStates ??= new Map());
const sessions = (globalStore.__oauthSessions ??= new Map());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>([...DEFAULT_PREVIEW_ORIGINS]);
  try {
    const expected = new URL(getAppUrl());
    allowed.add(expected.origin);
    const portSuffix = expected.port ? `:${expected.port}` : '';
    if (expected.hostname.startsWith('ais-dev-')) {
      allowed.add(`${expected.protocol}//${expected.hostname.replace(/^ais-dev-/, 'ais-pre-')}${portSuffix}`);
    } else if (expected.hostname.startsWith('ais-pre-')) {
      allowed.add(`${expected.protocol}//${expected.hostname.replace(/^ais-pre-/, 'ais-dev-')}${portSuffix}`);
    }
  } catch {
    allowed.add(getExpectedOrigin());
  }

  if (process.env['NODE_ENV'] !== 'production') {
    const ports = new Set<number>([
      Number(process.env['PORT'] || 3000),
      Number(process.env['DEFAULT_APP_PORT'] || 3000),
      3000,
    ]);
    for (const port of ports) {
      if (Number.isFinite(port) && port > 0) {
        allowed.add(`http://localhost:${port}`);
        allowed.add(`http://127.0.0.1:${port}`);
      }
    }
  }

  const extra = [process.env['ALLOWED_ORIGINS'] || '', process.env['SHARED_APP_URL'] || ''].join(',');
  for (const part of extra.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    try {
      allowed.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed origin entry
    }
  }
  return allowed;
}

export function getMatchedAllowedOrigin(originHeader: string | undefined): string | null {
  if (!originHeader) return null;
  return getAllowedOrigins().has(originHeader) ? originHeader : null;
}

export function isSameHostOrigin(
  originHeader: string | undefined,
  hostHeader: string | undefined,
  forwardedHostHeader?: string | string[]
): boolean {
  if (!originHeader) return false;
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(originHeader);
  } catch {
    return false;
  }
  if (parsedOrigin.protocol !== 'https:' && parsedOrigin.protocol !== 'http:') {
    return false;
  }
  const forwardedRaw = Array.isArray(forwardedHostHeader) ? forwardedHostHeader[0] : forwardedHostHeader;
  const candidateHosts = [forwardedRaw, hostHeader]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.split(',')[0].trim().toLowerCase());
  const originHost = parsedOrigin.host.toLowerCase();
  return candidateHosts.some((host) => host === originHost);
}

export function resolveAllowedOriginForRequest(
  originHeader: string | undefined,
  hostHeader: string | undefined,
  forwardedHostHeader?: string | string[]
): string | null {
  const staticMatch = getMatchedAllowedOrigin(originHeader);
  if (staticMatch) return staticMatch;
  if (originHeader && isSameHostOrigin(originHeader, hostHeader, forwardedHostHeader)) {
    return originHeader;
  }
  return null;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  return getMatchedAllowedOrigin(originHeader) !== null;
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createOAuthState(
  ownerUid: string,
  openerOrigin?: string
): { state: string; nonce: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const safeOpenerOrigin = getMatchedAllowedOrigin(openerOrigin) || getExpectedOrigin();
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    ownerUid,
    openerOrigin: safeOpenerOrigin,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce };
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): { valid: true; ownerUid: string; openerOrigin: string } | { valid: false } {
  if (!incomingState || !cookieNonce) return { valid: false };
  const entry = pendingStates.get(incomingState);
  if (!entry) return { valid: false };
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) return { valid: false };

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  const matches =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);
  if (!matches) return { valid: false };
  return { valid: true, ownerUid: entry.ownerUid, openerOrigin: entry.openerOrigin };
}

export function saveSessionToken(
  sessionId: string,
  ownerUid: string,
  accessToken: string,
  refreshToken?: string
): void {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  sessions.set(sessionId, {
    accessToken,
    refreshToken,
    ownerUid,
    expiresAt: now + SESSION_TTL_MS,
  });
}

export function getSessionTokenForUser(
  sessionId: string | undefined,
  expectedUid: string
): string | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  if (entry.ownerUid !== expectedUid) return null;
  return entry.accessToken;
}

export function deleteSessionTokenForUser(
  sessionId: string | undefined,
  expectedUid: string
): void {
  if (!sessionId) return;
  const entry = sessions.get(sessionId);
  if (entry && entry.ownerUid === expectedUid) {
    sessions.delete(sessionId);
  }
}

export function renderOAuthCallbackHtml(
  success: boolean,
  errorMessage?: string,
  openerOrigin?: string
): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const targetOrigin =
    openerOrigin && getAllowedOrigins().has(openerOrigin)
      ? openerOrigin
      : getExpectedOrigin();
  const safeTargetOrigin = JSON.stringify(targetOrigin).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Authentication successful. This window will close automatically.'
    : 'Authentication failed. You can close this window and try again.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>OAuth Callback</title></head>
  <body>
    <script>
      (function () {
        var msg = ${safeJson};
        var targetOrigin = ${safeTargetOrigin};
        if (window.opener) {
          window.opener.postMessage(msg, targetOrigin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
