import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export type OAuthPurpose = 'personal_backup' | 'admin_backup';

export interface EncryptedTokenEnvelope {
  v: 1;
  iv: string;
  tag: string;
  ct: string;
}

export interface GoogleDriveTokenSet {
  accessToken: string;
  refreshToken?: string;
  expiryDateMs: number;
  scope: string;
  tokenType: string;
}

export interface DriveAccountInfo {
  displayName: string;
  email: string;
}

export interface SanitizedBackupProfile {
  uid: string;
  name: string;
  username: string;
  email: string;
  bio: string;
  category: string;
  availableToTalk: boolean;
  isPublic: boolean;
  tier: 'Basic' | 'Premium';
  verified: boolean;
  photoUrl?: string;
}

export interface SanitizedAccountSettings {
  announcements: boolean;
  privateMessages: boolean;
  groupAlerts: boolean;
  language: string;
  availableToTalk: boolean;
  showInSearch: boolean;
}

export interface SanitizedBackupPost {
  id: string;
  authorUid: string;
  authorName: string;
  authorUsername: string;
  text: string;
  visibility: 'public' | 'followers';
  videoUrl?: string;
  videoMime?: string;
  videoSize?: number;
  videoDurationSec?: number;
  videoDriveFileId?: string;
  videoDriveUrl?: string;
  createdAtSec?: number;
  updatedAtSec?: number;
}

export interface SanitizedUserBackupRecord {
  schemaVersion: 1;
  uid: string;
  exportedAt: string;
  excludesMessages: true;
  profile: SanitizedBackupProfile;
  accountSettings: SanitizedAccountSettings;
  posts: SanitizedBackupPost[];
}

export interface PersonalDriveConnectionRecord {
  schemaVersion: 1;
  uid: string;
  account: DriveAccountInfo;
  encryptedTokens: EncryptedTokenEnvelope;
  connectedAt: string;
  updatedAt: string;
  lastBackupAt: string | null;
}

export interface AdminDriveDestinationRecord {
  schemaVersion: 1;
  destination: 'admin_google_drive';
  ownerUid: string;
  ownerEmail: string;
  schemaVerified: boolean;
  enabled: boolean;
  verifiedAt: string | null;
  account: DriveAccountInfo;
  encryptedTokens: EncryptedTokenEnvelope;
  connectedAt: string;
  updatedAt: string;
  lastBackupAt: string | null;
}

export interface UserConsentRecord {
  schemaVersion: 1;
  uid: string;
  optedIn: boolean;
  consentedAt: string | null;
  revokedAt: string | null;
  updatedAt: string;
  snapshot: SanitizedUserBackupRecord | null;
}

export interface OAuthStateRecord {
  stateHash: string;
  codeVerifier: string;
  purpose: string;
  sessionBindingHash: string;
  redirectUri: string;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface SignedOAuthContext {
  sid: string;
  uid: string;
  purpose: OAuthPurpose;
  openerOrigin: string;
  exp: number;
}

const HEX_SHA256_REGEX = /^[a-f0-9]{64}$/;
const STATE_CLEANUP_GRACE_MS = 10 * 60 * 1000;

const FORBIDDEN_TOP_LEVEL_KEYS = new Set([
  'chats',
  'chat',
  'messages',
  'chatmessages',
  'privatemessages',
  'groupmessages',
  'conversations',
  'requests',
  'chatrequests',
  'blocks',
  'accesstoken',
  'refreshtoken',
  'clientsecret',
  'idtoken',
  'tokens',
  'secret',
]);

const DEFAULT_ADMIN_EMAILS = ['muyimbwad3@gmail.com', 'muyimbwad3gmail.com@bitacorn.cfd'];

export function getConfiguredAdminEmails(): string[] {
  const raw = (process.env['ADMIN_NOTIFICATION_EMAIL'] || '').trim();
  const parsed = raw
    ? raw
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter((e) => e.includes('@'))
    : [];
  return Array.from(new Set([...parsed, ...DEFAULT_ADMIN_EMAILS]));
}

export function getConfiguredAdminEmail(): string {
  return getConfiguredAdminEmails()[0] || 'muyimbwad3@gmail.com';
}

export function isServerVerifiedAdmin(
  email: string | undefined,
  emailVerified: boolean | undefined
): boolean {
  if (emailVerified !== true || typeof email !== 'string') return false;
  return getConfiguredAdminEmails().includes(email.trim().toLowerCase());
}

export function getGoogleDriveCredentials(): {
  clientId: string;
  clientSecret: string;
  configured: boolean;
} {
  const clientId = (process.env['GOOGLE_DRIVE_CLIENT_ID'] || '').trim();
  const clientSecret = (process.env['GOOGLE_DRIVE_CLIENT_SECRET'] || '').trim();
  return {
    clientId,
    clientSecret,
    configured: Boolean(clientId && clientSecret),
  };
}

function getStorageRoot(): string {
  const fallback = path.join(os.tmpdir(), 'bitacorner-gdrive-store');
  const custom = (process.env['GDRIVE_STORAGE_DIR'] || '').trim();
  if (custom) {
    const resolved = path.resolve(custom);
    try {
      fs.mkdirSync(resolved, { recursive: true, mode: 0o700 });
      fs.accessSync(resolved, fs.constants.R_OK | fs.constants.W_OK);
      return resolved;
    } catch {
      // Fall back to writable temp directory
    }
  }
  return fallback;
}

function getSubdir(name: 'oauth_states' | 'tokens_personal' | 'tokens_admin' | 'consent'): string {
  const root = getStorageRoot();
  const dir =
    name === 'tokens_personal'
      ? path.join(root, 'tokens', 'personal')
      : name === 'tokens_admin'
      ? path.join(root, 'tokens', 'admin')
      : path.join(root, name);
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  return dir;
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function deriveWrappingKey(): Buffer {
  const explicitKey = (process.env['GDRIVE_ENCRYPTION_KEY'] || '').trim();
  if (explicitKey.length >= 32) {
    return crypto.createHash('sha256').update(explicitKey, 'utf8').digest();
  }
  const { clientSecret } = getGoogleDriveCredentials();
  if (!clientSecret) {
    throw new Error('Google Drive server encryption secret is not configured');
  }
  return crypto
    .createHmac('sha256', clientSecret)
    .update('bitacorner-gdrive-aes256gcm-v1', 'utf8')
    .digest();
}

function deriveCookieHmacKey(): Buffer {
  return crypto
    .createHmac('sha256', deriveWrappingKey())
    .update('bitacorner-oauth-ctx-hmac-v1', 'utf8')
    .digest();
}

export function encryptTokenSet(tokens: GoogleDriveTokenSet, aad: string): EncryptedTokenEnvelope {
  const key = deriveWrappingKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(aad, 'utf8'));
  const plaintext = Buffer.from(JSON.stringify(tokens), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    v: 1,
    iv: iv.toString('base64url'),
    tag: tag.toString('base64url'),
    ct: encrypted.toString('base64url'),
  };
}

export function decryptTokenSet(envelope: EncryptedTokenEnvelope, aad: string): GoogleDriveTokenSet {
  if (
    !envelope ||
    typeof envelope !== 'object' ||
    envelope.v !== 1 ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.tag !== 'string' ||
    typeof envelope.ct !== 'string'
  ) {
    throw new Error('Invalid encrypted token envelope');
  }
  const key = deriveWrappingKey();
  const iv = Buffer.from(envelope.iv, 'base64url');
  const tag = Buffer.from(envelope.tag, 'base64url');
  const ct = Buffer.from(envelope.ct, 'base64url');
  if (iv.length !== 12 || tag.length !== 16 || ct.length === 0) {
    throw new Error('Malformed encrypted token bytes');
  }
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from(aad, 'utf8'));
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
  const parsed = JSON.parse(decrypted) as Partial<GoogleDriveTokenSet>;
  if (
    typeof parsed.accessToken !== 'string' ||
    !parsed.accessToken ||
    typeof parsed.expiryDateMs !== 'number' ||
    !Number.isFinite(parsed.expiryDateMs)
  ) {
    throw new Error('Decrypted token payload failed schema validation');
  }
  return {
    accessToken: parsed.accessToken,
    refreshToken: typeof parsed.refreshToken === 'string' && parsed.refreshToken ? parsed.refreshToken : undefined,
    expiryDateMs: parsed.expiryDateMs,
    scope: typeof parsed.scope === 'string' ? parsed.scope : DRIVE_FILE_SCOPE,
    tokenType: typeof parsed.tokenType === 'string' ? parsed.tokenType : 'Bearer',
  };
}

function writeJsonAtomic(filePath: string, payload: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmpPath = `${filePath}.${crypto.randomBytes(8).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function readJsonSafe<T>(filePath: string): T | null {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function signOAuthContextCookie(ctx: SignedOAuthContext): string {
  const key = deriveCookieHmacKey();
  const payloadB64 = Buffer.from(JSON.stringify(ctx), 'utf8').toString('base64url');
  const sigB64 = crypto.createHmac('sha256', key).update(payloadB64, 'utf8').digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

export function verifyOAuthContextCookie(rawCookie: string | undefined): SignedOAuthContext | null {
  if (!rawCookie || typeof rawCookie !== 'string') return null;
  const parts = rawCookie.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  let expectedSig: Buffer;
  let actualSig: Buffer;
  try {
    const key = deriveCookieHmacKey();
    expectedSig = crypto.createHmac('sha256', key).update(payloadB64, 'utf8').digest();
    actualSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return null;
  }
  if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
    return null;
  }

  let parsed: Partial<SignedOAuthContext>;
  try {
    parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Partial<SignedOAuthContext>;
  } catch {
    return null;
  }
  if (
    typeof parsed.sid !== 'string' ||
    !parsed.sid ||
    typeof parsed.uid !== 'string' ||
    !parsed.uid ||
    (parsed.purpose !== 'personal_backup' && parsed.purpose !== 'admin_backup') ||
    typeof parsed.openerOrigin !== 'string' ||
    !parsed.openerOrigin ||
    typeof parsed.exp !== 'number' ||
    parsed.exp <= Date.now()
  ) {
    return null;
  }
  return {
    sid: parsed.sid,
    uid: parsed.uid,
    purpose: parsed.purpose,
    openerOrigin: parsed.openerOrigin,
    exp: parsed.exp,
  };
}

export function createDurableOAuthStateStore(): {
  putIfAbsent(record: OAuthStateRecord): Promise<boolean>;
  consume(stateHash: string): Promise<OAuthStateRecord | null>;
} {
  function pruneExpiredStates(statesDir: string): void {
    const now = Date.now();
    try {
      const files = fs.readdirSync(statesDir);
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
        const full = path.join(statesDir, file);
        const parsed = readJsonSafe<OAuthStateRecord>(full);
        if (!parsed || parsed.expiresAtMs + STATE_CLEANUP_GRACE_MS <= now) {
          try {
            fs.unlinkSync(full);
          } catch {
            // Ignore race
          }
        }
      }
    } catch {
      // Ignore cleanup errors
    }
  }

  return {
    async putIfAbsent(record: OAuthStateRecord): Promise<boolean> {
      if (!record || !HEX_SHA256_REGEX.test(record.stateHash)) {
        throw new Error('Invalid state hash');
      }
      const statesDir = getSubdir('oauth_states');
      pruneExpiredStates(statesDir);
      const targetPath = path.join(statesDir, `${record.stateHash}.json`);
      let fd: number | null = null;
      try {
        fd = fs.openSync(targetPath, 'wx', 0o600);
        fs.writeFileSync(fd, JSON.stringify(record), 'utf8');
        return true;
      } catch (err) {
        const code = (err as NodeJS.ErrnoException)?.code;
        if (code === 'EEXIST') return false;
        throw err;
      } finally {
        if (fd !== null) {
          try {
            fs.closeSync(fd);
          } catch {
            // Ignore
          }
        }
      }
    },

    async consume(stateHash: string): Promise<OAuthStateRecord | null> {
      if (typeof stateHash !== 'string' || !HEX_SHA256_REGEX.test(stateHash)) {
        return null;
      }
      const statesDir = getSubdir('oauth_states');
      const targetPath = path.join(statesDir, `${stateHash}.json`);
      const claimPath = path.join(
        statesDir,
        `${stateHash}.${crypto.randomBytes(6).toString('hex')}.consumed`
      );
      try {
        fs.renameSync(targetPath, claimPath);
      } catch {
        return null;
      }
      try {
        const raw = fs.readFileSync(claimPath, 'utf8');
        return JSON.parse(raw) as OAuthStateRecord;
      } catch {
        return null;
      } finally {
        try {
          fs.unlinkSync(claimPath);
        } catch {
          // Ignore
        }
      }
    },
  };
}

function personalTokenPath(uid: string): string {
  return path.join(getSubdir('tokens_personal'), `${sha256Hex(uid)}.json`);
}

function personalAad(uid: string): string {
  return `personal:${uid}`;
}

export function savePersonalDriveConnection(params: {
  uid: string;
  account: DriveAccountInfo;
  tokens: GoogleDriveTokenSet;
}): PersonalDriveConnectionRecord {
  const now = new Date().toISOString();
  const existing = getPersonalDriveConnectionRecord(params.uid);
  const mergedTokens: GoogleDriveTokenSet = {
    ...params.tokens,
    refreshToken: params.tokens.refreshToken || existing?.tokens.refreshToken,
  };
  const record: PersonalDriveConnectionRecord = {
    schemaVersion: 1,
    uid: params.uid,
    account: {
      displayName: (params.account.displayName || '').trim().slice(0, 120),
      email: (params.account.email || '').trim().slice(0, 180),
    },
    encryptedTokens: encryptTokenSet(mergedTokens, personalAad(params.uid)),
    connectedAt: existing?.record.connectedAt || now,
    updatedAt: now,
    lastBackupAt: existing?.record.lastBackupAt ?? null,
  };
  writeJsonAtomic(personalTokenPath(params.uid), record);
  return record;
}

export function getPersonalDriveConnectionRecord(
  uid: string
): { record: PersonalDriveConnectionRecord; tokens: GoogleDriveTokenSet } | null {
  const filePath = personalTokenPath(uid);
  const raw = readJsonSafe<PersonalDriveConnectionRecord>(filePath);
  if (!raw || raw.schemaVersion !== 1 || raw.uid !== uid || !raw.encryptedTokens) {
    return null;
  }
  try {
    const tokens = decryptTokenSet(raw.encryptedTokens, personalAad(uid));
    return { record: raw, tokens };
  } catch {
    return null;
  }
}

export function touchPersonalLastBackup(uid: string): void {
  const existing = getPersonalDriveConnectionRecord(uid);
  if (!existing) return;
  const updated: PersonalDriveConnectionRecord = {
    ...existing.record,
    updatedAt: new Date().toISOString(),
    lastBackupAt: new Date().toISOString(),
  };
  writeJsonAtomic(personalTokenPath(uid), updated);
}

export function deletePersonalDriveConnection(uid: string): void {
  try {
    fs.unlinkSync(personalTokenPath(uid));
  } catch {
    // Ignore if already deleted
  }
}

function adminDestinationPath(): string {
  return path.join(getSubdir('tokens_admin'), 'admin_destination.json');
}

function adminAad(): string {
  return `admin:${getConfiguredAdminEmail()}`;
}

export function validateAdminDestinationRecordSchema(
  raw: unknown
): raw is AdminDriveDestinationRecord {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Partial<AdminDriveDestinationRecord>;
  if (
    r.schemaVersion !== 1 ||
    r.destination !== 'admin_google_drive' ||
    typeof r.ownerUid !== 'string' ||
    !r.ownerUid ||
    typeof r.ownerEmail !== 'string' ||
    r.ownerEmail.trim().toLowerCase() !== getConfiguredAdminEmail() ||
    typeof r.schemaVerified !== 'boolean' ||
    typeof r.enabled !== 'boolean' ||
    !r.account ||
    typeof r.account.displayName !== 'string' ||
    typeof r.account.email !== 'string' ||
    !r.encryptedTokens ||
    typeof r.connectedAt !== 'string' ||
    typeof r.updatedAt !== 'string'
  ) {
    return false;
  }
  try {
    decryptTokenSet(r.encryptedTokens, adminAad());
    return true;
  } catch {
    return false;
  }
}

export function saveAdminDestinationConnection(params: {
  ownerUid: string;
  ownerEmail: string;
  account: DriveAccountInfo;
  tokens: GoogleDriveTokenSet;
}): AdminDriveDestinationRecord {
  const normalizedOwnerEmail = params.ownerEmail.trim().toLowerCase();
  if (normalizedOwnerEmail !== getConfiguredAdminEmail()) {
    throw new Error('Only the verified administrator account may save the admin destination');
  }
  const existing = getAdminDestinationRecord();
  const mergedTokens: GoogleDriveTokenSet = {
    ...params.tokens,
    refreshToken: params.tokens.refreshToken || existing?.tokens.refreshToken,
  };
  const now = new Date().toISOString();
  // Always remain disabled until schema is explicitly verified after connection/update
  const record: AdminDriveDestinationRecord = {
    schemaVersion: 1,
    destination: 'admin_google_drive',
    ownerUid: params.ownerUid,
    ownerEmail: normalizedOwnerEmail,
    schemaVerified: false,
    enabled: false,
    verifiedAt: null,
    account: {
      displayName: (params.account.displayName || '').trim().slice(0, 120),
      email: (params.account.email || '').trim().slice(0, 180),
    },
    encryptedTokens: encryptTokenSet(mergedTokens, adminAad()),
    connectedAt: existing?.record.connectedAt || now,
    updatedAt: now,
    lastBackupAt: existing?.record.lastBackupAt ?? null,
  };
  writeJsonAtomic(adminDestinationPath(), record);
  return record;
}

export function updateAdminDestinationTokens(
  tokens: GoogleDriveTokenSet
): AdminDriveDestinationRecord | null {
  const existing = getAdminDestinationRecord();
  if (!existing) return null;
  const updated: AdminDriveDestinationRecord = {
    ...existing.record,
    encryptedTokens: encryptTokenSet(
      {
        ...tokens,
        refreshToken: tokens.refreshToken || existing.tokens.refreshToken,
      },
      adminAad()
    ),
    updatedAt: new Date().toISOString(),
  };
  writeJsonAtomic(adminDestinationPath(), updated);
  return updated;
}

export function verifyAndEnableAdminDestination(
  ownerUid: string,
  ownerEmail: string,
  enabled: boolean
): AdminDriveDestinationRecord {
  if (ownerEmail.trim().toLowerCase() !== getConfiguredAdminEmail()) {
    throw new Error('Forbidden');
  }
  const raw = readJsonSafe<unknown>(adminDestinationPath());
  if (!validateAdminDestinationRecordSchema(raw)) {
    throw new Error('Admin destination record failed schema verification');
  }
  if (raw.ownerUid !== ownerUid) {
    throw new Error('Admin destination owner mismatch');
  }
  const now = new Date().toISOString();
  const updated: AdminDriveDestinationRecord = {
    ...raw,
    schemaVerified: true,
    enabled: Boolean(enabled),
    verifiedAt: now,
    updatedAt: now,
  };
  writeJsonAtomic(adminDestinationPath(), updated);
  return updated;
}

export function getAdminDestinationRecord(): {
  record: AdminDriveDestinationRecord;
  tokens: GoogleDriveTokenSet;
} | null {
  const raw = readJsonSafe<unknown>(adminDestinationPath());
  if (!validateAdminDestinationRecordSchema(raw)) return null;
  try {
    const tokens = decryptTokenSet(raw.encryptedTokens, adminAad());
    return { record: raw, tokens };
  } catch {
    return null;
  }
}

export function touchAdminLastBackup(): void {
  const existing = getAdminDestinationRecord();
  if (!existing) return;
  const updated: AdminDriveDestinationRecord = {
    ...existing.record,
    updatedAt: new Date().toISOString(),
    lastBackupAt: new Date().toISOString(),
  };
  writeJsonAtomic(adminDestinationPath(), updated);
}

export function deleteAdminDestinationConnection(): void {
  try {
    fs.unlinkSync(adminDestinationPath());
  } catch {
    // Ignore
  }
}

function asTrimmedString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function asOptionalSafeUrl(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > maxLen) return undefined;
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/api/videos/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return undefined;
}

export function sanitizeUserBackupPayload(
  expectedUid: string,
  rawInput: unknown
): SanitizedUserBackupRecord {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    throw new Error('Backup payload must be a JSON object');
  }
  const obj = rawInput as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_TOP_LEVEL_KEYS.has(key.toLowerCase())) {
      throw new Error(`Disallowed field "${key}" cannot be included in backups`);
    }
  }

  const rawProfile = obj['profile'];
  if (!rawProfile || typeof rawProfile !== 'object' || Array.isArray(rawProfile)) {
    throw new Error('Backup payload requires a valid profile object');
  }
  const profObj = rawProfile as Record<string, unknown>;
  const profUid = asTrimmedString(profObj['uid'] || expectedUid, 128);
  if (profUid !== expectedUid) {
    throw new Error('Profile UID mismatch');
  }

  const profile: SanitizedBackupProfile = {
    uid: expectedUid,
    name: asTrimmedString(profObj['name'], 100),
    username: asTrimmedString(profObj['username'], 60),
    email: asTrimmedString(profObj['email'], 180),
    bio: asTrimmedString(profObj['bio'], 500),
    category: asTrimmedString(profObj['category'], 100),
    availableToTalk: profObj['availableToTalk'] !== false,
    isPublic: profObj['isPublic'] !== false,
    tier: profObj['tier'] === 'Premium' ? 'Premium' : 'Basic',
    verified: Boolean(profObj['verified']),
    ...(asOptionalSafeUrl(profObj['photoUrl'], 2000)
      ? { photoUrl: asOptionalSafeUrl(profObj['photoUrl'], 2000) }
      : {}),
  };

  const rawSettings = (obj['accountSettings'] || {}) as Record<string, unknown>;
  if (typeof rawSettings !== 'object' || Array.isArray(rawSettings)) {
    throw new Error('Backup payload requires valid accountSettings');
  }
  const accountSettings: SanitizedAccountSettings = {
    announcements: rawSettings['announcements'] !== false,
    privateMessages: rawSettings['privateMessages'] !== false,
    groupAlerts: rawSettings['groupAlerts'] !== false,
    language: asTrimmedString(rawSettings['language'] || 'auto', 16) || 'auto',
    availableToTalk: profile.availableToTalk,
    showInSearch: profile.isPublic,
  };

  const rawPosts = Array.isArray(obj['posts']) ? obj['posts'] : [];
  if (rawPosts.length > 1000) {
    throw new Error('Backup posts exceed maximum batch size');
  }

  const posts: SanitizedBackupPost[] = [];
  for (const item of rawPosts) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid post entry in backup payload');
    }
    const postObj = item as Record<string, unknown>;
    const authorUid = asTrimmedString(postObj['authorUid'], 128);
    if (authorUid !== expectedUid) {
      throw new Error('Cannot include posts owned by another user');
    }
    const id = asTrimmedString(postObj['id'], 128);
    if (!id) continue;
    const visibility = postObj['visibility'] === 'followers' ? 'followers' : 'public';
    const post: SanitizedBackupPost = {
      id,
      authorUid: expectedUid,
      authorName: asTrimmedString(postObj['authorName'], 100),
      authorUsername: asTrimmedString(postObj['authorUsername'], 60),
      text: asTrimmedString(postObj['text'], 5000),
      visibility,
    };
    const videoUrl = asOptionalSafeUrl(postObj['videoUrl'], 1024);
    if (videoUrl) post.videoUrl = videoUrl;
    const videoMime = asTrimmedString(postObj['videoMime'], 64);
    if (videoMime) post.videoMime = videoMime;
    if (typeof postObj['videoSize'] === 'number' && Number.isFinite(postObj['videoSize']) && postObj['videoSize'] >= 0) {
      post.videoSize = Math.floor(postObj['videoSize']);
    }
    if (
      typeof postObj['videoDurationSec'] === 'number' &&
      Number.isFinite(postObj['videoDurationSec']) &&
      postObj['videoDurationSec'] >= 0
    ) {
      post.videoDurationSec = Math.round(postObj['videoDurationSec']);
    }
    const videoDriveFileId = asTrimmedString(postObj['videoDriveFileId'], 128);
    if (videoDriveFileId && /^[a-zA-Z0-9_\-]{10,128}$/.test(videoDriveFileId)) {
      post.videoDriveFileId = videoDriveFileId;
      post.videoDriveUrl = `https://drive.google.com/file/d/${videoDriveFileId}/view`;
    }
    if (typeof postObj['createdAtSec'] === 'number' && Number.isFinite(postObj['createdAtSec'])) {
      post.createdAtSec = Math.floor(postObj['createdAtSec']);
    }
    if (typeof postObj['updatedAtSec'] === 'number' && Number.isFinite(postObj['updatedAtSec'])) {
      post.updatedAtSec = Math.floor(postObj['updatedAtSec']);
    }
    posts.push(post);
  }

  return {
    schemaVersion: 1,
    uid: expectedUid,
    exportedAt: new Date().toISOString(),
    excludesMessages: true,
    profile,
    accountSettings,
    posts,
  };
}

function consentFilePath(uid: string): string {
  return path.join(getSubdir('consent'), `${sha256Hex(uid)}.json`);
}

export function getUserConsentRecord(uid: string): UserConsentRecord {
  const existing = readJsonSafe<UserConsentRecord>(consentFilePath(uid));
  if (
    !existing ||
    existing.schemaVersion !== 1 ||
    existing.uid !== uid ||
    typeof existing.optedIn !== 'boolean'
  ) {
    return {
      schemaVersion: 1,
      uid,
      optedIn: false,
      consentedAt: null,
      revokedAt: null,
      updatedAt: new Date(0).toISOString(),
      snapshot: null,
    };
  }
  return existing;
}

export function setUserConsentRecord(params: {
  uid: string;
  optedIn: boolean;
  rawSnapshot?: unknown;
}): UserConsentRecord {
  const prev = getUserConsentRecord(params.uid);
  const now = new Date().toISOString();

  if (!params.optedIn) {
    const revokedRecord: UserConsentRecord = {
      schemaVersion: 1,
      uid: params.uid,
      optedIn: false,
      consentedAt: prev.consentedAt,
      revokedAt: now,
      updatedAt: now,
      snapshot: null,
    };
    writeJsonAtomic(consentFilePath(params.uid), revokedRecord);
    return revokedRecord;
  }

  const sanitizedSnapshot = sanitizeUserBackupPayload(params.uid, params.rawSnapshot);
  const optedInRecord: UserConsentRecord = {
    schemaVersion: 1,
    uid: params.uid,
    optedIn: true,
    consentedAt: prev.optedIn && prev.consentedAt ? prev.consentedAt : now,
    revokedAt: null,
    updatedAt: now,
    snapshot: sanitizedSnapshot,
  };
  writeJsonAtomic(consentFilePath(params.uid), optedInRecord);
  return optedInRecord;
}

export function listConsentedAdminSnapshots(): Array<{
  uid: string;
  consentedAt: string;
  updatedAt: string;
  snapshot: SanitizedUserBackupRecord;
}> {
  const consentDir = getSubdir('consent');
  const results: Array<{
    uid: string;
    consentedAt: string;
    updatedAt: string;
    snapshot: SanitizedUserBackupRecord;
  }> = [];

  let files: string[] = [];
  try {
    files = fs.readdirSync(consentDir);
  } catch {
    return [];
  }

  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    const raw = readJsonSafe<UserConsentRecord>(path.join(consentDir, file));
    if (!raw || raw.schemaVersion !== 1 || !raw.optedIn || !raw.snapshot) continue;
    try {
      const revalidated = sanitizeUserBackupPayload(raw.uid, raw.snapshot);
      results.push({
        uid: raw.uid,
        consentedAt: raw.consentedAt || raw.updatedAt,
        updatedAt: raw.updatedAt,
        snapshot: revalidated,
      });
    } catch {
      // Skip invalid or corrupted snapshot records without failing batch
    }
  }
  return results;
}
