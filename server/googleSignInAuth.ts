import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 1500;
const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);

export interface GoogleSignInPendingState {
  stateHash: string;
  nonce: string;
  clientId: string;
  redirectUri: string;
  returnOrigin: string;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface GoogleJwk {
  kid?: string;
  kty?: string;
  alg?: string;
  n?: string;
  e?: string;
  use?: string;
}

export interface VerifiedGoogleIdTokenPayload {
  iss: string;
  aud: string;
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  nonce?: string;
  iat: number;
  exp: number;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function defaultStateDir(): string {
  const custom = (process.env['GOOGLE_SIGNIN_STATE_DIR'] || '').trim();
  return custom || path.join(os.tmpdir(), 'bitacorner-signin-states');
}

export function buildGoogleOidcFormPostUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  nonce: string;
  loginHint?: string;
}): string {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', params.clientId);
  url.searchParams.set('redirect_uri', params.redirectUri);
  url.searchParams.set('response_type', 'id_token');
  url.searchParams.set('response_mode', 'form_post');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', params.state);
  url.searchParams.set('nonce', params.nonce);
  url.searchParams.set('prompt', 'select_account');
  if (params.loginHint && params.loginHint.trim()) {
    url.searchParams.set('login_hint', params.loginHint.trim().slice(0, 200));
  }
  return url.toString();
}

export function buildSignInReturnUrl(
  returnOrigin: string,
  result: { idToken: string } | { errorCode: string }
): string {
  const origin = new URL(returnOrigin).origin;
  if ('idToken' in result) {
    return `${origin}/#bc_gsi_token=${encodeURIComponent(result.idToken)}`;
  }
  return `${origin}/#bc_auth_error=${encodeURIComponent(result.errorCode)}`;
}

export function createGoogleSignInStateStore(options: { stateDir?: string } = {}) {
  const memory = new Map<string, GoogleSignInPendingState>();
  const stateDir = options.stateDir || defaultStateDir();

  function ensureDir(): void {
    try {
      fs.mkdirSync(stateDir, { recursive: true, mode: 0o700 });
    } catch {
      // Ignore if ephemeral FS restricts mkdir; memory map remains active
    }
  }

  function filePathForHash(stateHash: string): string {
    return path.join(stateDir, `${stateHash}.json`);
  }

  function pruneExpired(): void {
    const now = Date.now();
    for (const [k, v] of memory.entries()) {
      if (v.expiresAtMs <= now) {
        memory.delete(k);
        try {
          fs.rmSync(filePathForHash(k), { force: true });
        } catch {
          // Ignore
        }
      }
    }
    while (memory.size >= MAX_PENDING_STATES) {
      const oldest = memory.keys().next().value;
      if (!oldest) break;
      memory.delete(oldest);
    }
  }

  function prepareSignIn(params: {
    clientId: string;
    redirectUri: string;
    returnOrigin: string;
    loginHint?: string;
    ttlMs?: number;
  }): {
    state: string;
    nonce: string;
    authorizationUrl: string;
    expiresAtMs: number;
  } {
    pruneExpired();
    const state = crypto.randomBytes(24).toString('base64url');
    const nonce = crypto.randomBytes(24).toString('base64url');
    const stateHash = sha256Hex(state);
    const now = Date.now();
    const expiresAtMs = now + (params.ttlMs ?? STATE_TTL_MS);

    const record: GoogleSignInPendingState = {
      stateHash,
      nonce,
      clientId: params.clientId,
      redirectUri: params.redirectUri,
      returnOrigin: new URL(params.returnOrigin).origin,
      createdAtMs: now,
      expiresAtMs,
    };

    memory.set(stateHash, record);
    try {
      ensureDir();
      const tmp = path.join(stateDir, `${stateHash}.${crypto.randomBytes(4).toString('hex')}.tmp`);
      fs.writeFileSync(tmp, JSON.stringify(record), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmp, filePathForHash(stateHash));
    } catch {
      // Memory store still holds record cleanly
    }

    const authorizationUrl = buildGoogleOidcFormPostUrl({
      clientId: params.clientId,
      redirectUri: params.redirectUri,
      state,
      nonce,
      loginHint: params.loginHint,
    });

    return { state, nonce, authorizationUrl, expiresAtMs };
  }

  function consumeSignInState(state: string): GoogleSignInPendingState | null {
    if (!state || typeof state !== 'string' || state.length < 16 || state.length > 256) {
      return null;
    }
    const stateHash = sha256Hex(state);
    let record = memory.get(stateHash) ?? null;
    memory.delete(stateHash);

    const filePath = filePathForHash(stateHash);
    if (!record) {
      try {
        const raw = fs.readFileSync(filePath, 'utf8');
        record = JSON.parse(raw) as GoogleSignInPendingState;
      } catch {
        record = null;
      }
    }

    try {
      fs.rmSync(filePath, { force: true });
    } catch {
      // Ignore cleanup failures
    }

    if (!record || record.stateHash !== stateHash || record.expiresAtMs <= Date.now()) {
      return null;
    }
    return record;
  }

  return { prepareSignIn, consumeSignInState };
}

let cachedJwks: { keys: GoogleJwk[]; expiresAtMs: number } | null = null;

async function fetchGoogleJwksDefault(forceRefresh = false): Promise<GoogleJwk[]> {
  if (!forceRefresh && cachedJwks && cachedJwks.expiresAtMs > Date.now()) {
    return cachedJwks.keys;
  }
  const res = await fetch(GOOGLE_JWKS_URL, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Could not fetch Google signing certificates (HTTP ${res.status})`);
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 300_000;
  const body = (await res.json()) as { keys?: GoogleJwk[] };
  const keys = Array.isArray(body.keys) ? body.keys : [];
  cachedJwks = { keys, expiresAtMs: Date.now() + maxAgeMs };
  return keys;
}

function decodeJwtPart<T>(partB64Url: string): T {
  const raw = Buffer.from(partB64Url, 'base64url').toString('utf8');
  return JSON.parse(raw) as T;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export async function verifyGoogleIdToken(input: {
  idToken: string;
  expectedClientId: string;
  expectedNonce?: string;
  nowSec?: number;
  getJwks?: (forceRefresh?: boolean) => Promise<GoogleJwk[]>;
}): Promise<VerifiedGoogleIdTokenPayload> {
  const parts = input.idToken.trim().split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new Error('Malformed Google ID token');
  }

  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeJwtPart<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Unsupported Google ID token algorithm or missing key ID');
  }

  const getJwks = input.getJwks ?? fetchGoogleJwksDefault;
  let keys = await getJwks(false);
  let matchingKey = keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!matchingKey) {
    keys = await getJwks(true);
    matchingKey = keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  }
  if (!matchingKey) {
    throw new Error('Google signing certificate not found');
  }

  const publicKey = crypto.createPublicKey({
    key: matchingKey as crypto.webcrypto.JsonWebKey,
    format: 'jwk',
  });
  const signatureOk = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${headerB64}.${payloadB64}`, 'utf8'),
    publicKey,
    Buffer.from(sigB64, 'base64url')
  );
  if (!signatureOk) {
    throw new Error('Invalid Google ID token signature');
  }

  const payload = decodeJwtPart<Partial<VerifiedGoogleIdTokenPayload>>(payloadB64);
  const nowSec = input.nowSec ?? Math.floor(Date.now() / 1000);
  if (typeof payload.iss !== 'string' || !GOOGLE_ISSUERS.has(payload.iss)) {
    throw new Error('Invalid Google ID token issuer');
  }
  if (payload.aud !== input.expectedClientId) {
    throw new Error('Google ID token audience mismatch');
  }
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Missing subject in Google ID token');
  }
  if (typeof payload.exp !== 'number' || payload.exp + 60 < nowSec) {
    throw new Error('Google ID token expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat - 300 > nowSec) {
    throw new Error('Google ID token issued in the future');
  }
  if (input.expectedNonce !== undefined) {
    if (typeof payload.nonce !== 'string' || !timingSafeStringEqual(payload.nonce, input.expectedNonce)) {
      throw new Error('Google ID token nonce mismatch');
    }
  }

  return payload as VerifiedGoogleIdTokenPayload;
}
