import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as webpushNs from 'web-push';

const webpush: typeof webpushNs =
  (webpushNs as unknown as { default?: typeof webpushNs }).default ?? webpushNs;

export interface StoredPushSubscription {
  endpoint: string;
  expirationTime: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
  updatedAtMs: number;
}

interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
}

const DEFAULT_PUSH_STORAGE_ROOT = path.resolve(path.join(os.tmpdir(), 'bitacorner-push-store'));
const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const MAX_DEVICES_PER_USER = 6;

function resolvePushStorageRoot(): string {
  const candidateRaw = (process.env['PUSH_STORAGE_DIR'] || '').trim();
  if (candidateRaw) {
    const candidate = path.resolve(candidateRaw);
    try {
      fs.mkdirSync(candidate, { recursive: true });
      fs.accessSync(candidate, fs.constants.R_OK | fs.constants.W_OK);
      return candidate;
    } catch {
      // Fall back cleanly
    }
  }
  fs.mkdirSync(DEFAULT_PUSH_STORAGE_ROOT, { recursive: true });
  return DEFAULT_PUSH_STORAGE_ROOT;
}

let activePushRoot = resolvePushStorageRoot();

function getSubsDir(): string {
  const dir = path.join(activePushRoot, 'subscriptions');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function userSubsPath(uid: string): string {
  const digest = crypto.createHash('sha256').update(uid).digest('hex');
  return path.join(getSubsDir(), `${digest}.json`);
}

let cachedVapidKeys: VapidKeyPair | null = null;
let vapidConfigured = false;

export function getOrCreateVapidKeys(): VapidKeyPair {
  if (cachedVapidKeys) return cachedVapidKeys;

  const envPub = (process.env['VAPID_PUBLIC_KEY'] || '').trim();
  const envPriv = (process.env['VAPID_PRIVATE_KEY'] || '').trim();
  if (envPub && envPriv) {
    cachedVapidKeys = { publicKey: envPub, privateKey: envPriv };
    return cachedVapidKeys;
  }

  const keyFile = path.join(activePushRoot, 'vapid.json');
  try {
    const raw = fs.readFileSync(keyFile, 'utf8');
    const parsed = JSON.parse(raw) as Partial<VapidKeyPair>;
    if (
      typeof parsed.publicKey === 'string' &&
      parsed.publicKey.length > 20 &&
      typeof parsed.privateKey === 'string' &&
      parsed.privateKey.length > 20
    ) {
      cachedVapidKeys = {
        publicKey: parsed.publicKey,
        privateKey: parsed.privateKey,
      };
      return cachedVapidKeys;
    }
  } catch {
    // Generate fresh VAPID keys below
  }

  const generated = webpush.generateVAPIDKeys();
  cachedVapidKeys = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
  };
  try {
    fs.mkdirSync(activePushRoot, { recursive: true });
    fs.writeFileSync(keyFile, JSON.stringify(cachedVapidKeys), { mode: 0o600 });
  } catch {
    // Non-fatal if key file cannot be persisted
  }
  return cachedVapidKeys;
}

function ensureWebPushConfigured(): string {
  const keys = getOrCreateVapidKeys();
  if (!vapidConfigured) {
    const contactEmail = (process.env['ADMIN_EMAIL'] || 'muyimbwad3@gmail.com').trim();
    webpush.setVapidDetails(`mailto:${contactEmail}`, keys.publicKey, keys.privateKey);
    vapidConfigured = true;
  }
  return keys.publicKey;
}

export function getVapidPublicKey(): string {
  return ensureWebPushConfigured();
}

export function sanitizeIncomingSubscription(raw: unknown): StoredPushSubscription | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const endpoint = typeof obj['endpoint'] === 'string' ? obj['endpoint'].trim() : '';
  if (!endpoint || endpoint.length > 2048 || !/^https:\/\/.+/.test(endpoint)) {
    return null;
  }
  const rawKeys = obj['keys'];
  if (!rawKeys || typeof rawKeys !== 'object' || Array.isArray(rawKeys)) return null;
  const keysObj = rawKeys as Record<string, unknown>;
  const p256dh = typeof keysObj['p256dh'] === 'string' ? keysObj['p256dh'].trim() : '';
  const auth = typeof keysObj['auth'] === 'string' ? keysObj['auth'].trim() : '';
  if (!p256dh || !auth || p256dh.length > 256 || auth.length > 128) return null;

  const exp =
    typeof obj['expirationTime'] === 'number' && Number.isFinite(obj['expirationTime'])
      ? obj['expirationTime']
      : null;

  return {
    endpoint,
    expirationTime: exp,
    keys: { p256dh, auth },
    updatedAtMs: Date.now(),
  };
}

function readUserSubscriptions(uid: string): StoredPushSubscription[] {
  if (!ID_REGEX.test(uid)) return [];
  try {
    const raw = fs.readFileSync(userSubsPath(uid), 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredPushSubscription =>
        Boolean(item && typeof item === 'object' && typeof (item as StoredPushSubscription).endpoint === 'string')
    );
  } catch {
    return [];
  }
}

function writeUserSubscriptions(uid: string, list: StoredPushSubscription[]): void {
  if (!ID_REGEX.test(uid)) return;
  const filePath = userSubsPath(uid);
  if (!list.length) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // Ignore
    }
    return;
  }
  const tmp = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(list), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, filePath);
}

export function saveUserPushSubscription(uid: string, sub: StoredPushSubscription): number {
  const current = readUserSubscriptions(uid).filter((s) => s.endpoint !== sub.endpoint);
  current.unshift(sub);
  const trimmed = current.slice(0, MAX_DEVICES_PER_USER);
  writeUserSubscriptions(uid, trimmed);
  return trimmed.length;
}

export function removeUserPushSubscription(uid: string, endpoint?: string): void {
  if (!endpoint) {
    writeUserSubscriptions(uid, []);
    return;
  }
  const remaining = readUserSubscriptions(uid).filter((s) => s.endpoint !== endpoint);
  writeUserSubscriptions(uid, remaining);
}

export async function sendWebPushToUser(params: {
  recipientUid: string;
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<{ sent: number; total: number }> {
  if (!ID_REGEX.test(params.recipientUid)) return { sent: 0, total: 0 };
  const subs = readUserSubscriptions(params.recipientUid);
  if (!subs.length) return { sent: 0, total: 0 };

  ensureWebPushConfigured();

  const safeUrl =
    typeof params.url === 'string' && params.url.startsWith('/') && !params.url.startsWith('//')
      ? params.url.slice(0, 240)
      : '/';

  const payload = JSON.stringify({
    title: params.title.trim().slice(0, 80) || 'Bitacorner',
    body: params.body.trim().slice(0, 200),
    url: safeUrl,
    tag: (params.tag || 'bitacorner').slice(0, 64),
  });

  let sent = 0;
  const expiredEndpoints = new Set<string>();

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            expirationTime: sub.expirationTime,
            keys: sub.keys,
          },
          payload,
          { TTL: 60 * 60 * 24 }
        );
        sent += 1;
      } catch (err) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as { statusCode?: unknown }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          expiredEndpoints.add(sub.endpoint);
        }
      }
    })
  );

  if (expiredEndpoints.size > 0) {
    writeUserSubscriptions(
      params.recipientUid,
      subs.filter((s) => !expiredEndpoints.has(s.endpoint))
    );
  }

  return { sent, total: subs.length };
}
