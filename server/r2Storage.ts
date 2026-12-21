import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_R2_BUCKET_NAME = 'bitacorner-media';
export const DEFAULT_R2_FOLDER_PREFIX = 'uploads';
export const R2_MAX_PRESIGN_EXPIRES_SEC = 3600;
export const R2_DEFAULT_PRESIGN_EXPIRES_SEC = 900;

const R2_ACCOUNT_ID_RE = /^[a-f0-9]{16,64}$/i;
const R2_BUCKET_NAME_RE = /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/;
const SAFE_SEGMENT_RE = /^[a-zA-Z0-9._-]+$/;

const ALLOWED_PRESIGN_MIMES = new Set<string>([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-m4v',
  'video/3gpp',
  'video/3gpp2',
  'video/ogg',
  'video/x-matroska',
  'video/mpeg',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'audio/mpeg',
  'audio/mp4',
  'audio/ogg',
  'audio/webm',
  'audio/wav',
]);

const MIME_TO_EXT: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-m4v': '.m4v',
  'video/3gpp': '.3gp',
  'video/3gpp2': '.3g2',
  'video/ogg': '.ogv',
  'video/x-matroska': '.mkv',
  'video/mpeg': '.mpeg',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/ogg': '.ogg',
  'audio/webm': '.weba',
  'audio/wav': '.wav',
};

export interface R2Config {
  configured: boolean;
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  folderPrefix: string;
  endpoint: string;
  publicBaseUrl: string;
  missing: string[];
}

export function sanitizeR2FolderPrefix(raw?: string): string {
  const cleaned = (raw ?? '').trim().replace(/^\/+|\/+$/g, '');
  if (!cleaned) return DEFAULT_R2_FOLDER_PREFIX;
  const parts = cleaned.split('/').filter(Boolean);
  if (!parts.length) return DEFAULT_R2_FOLDER_PREFIX;
  for (const part of parts) {
    if (part === '.' || part === '..' || !SAFE_SEGMENT_RE.test(part)) {
      return DEFAULT_R2_FOLDER_PREFIX;
    }
  }
  return parts.join('/');
}

export function isValidR2PublicBaseUrl(raw: string): boolean {
  const clean = raw.trim();
  if (!clean) return false;
  try {
    const u = new URL(clean);
    if (u.protocol !== 'https:' || !u.hostname) return false;
    if (u.username || u.password) return false;
    const host = u.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return false;
    return true;
  } catch {
    return false;
  }
}

export function getR2Config(env: NodeJS.ProcessEnv = process.env): R2Config {
  const accountId = (env['R2_ACCOUNT_ID'] || '').trim();
  const accessKeyId = (env['R2_ACCESS_KEY_ID'] || '').trim();
  const secretAccessKey = (env['R2_SECRET_ACCESS_KEY'] || '').trim();
  const rawBucket = (env['R2_BUCKET_NAME'] || '').trim().toLowerCase();
  const bucketName = R2_BUCKET_NAME_RE.test(rawBucket) ? rawBucket : DEFAULT_R2_BUCKET_NAME;
  const folderPrefix = sanitizeR2FolderPrefix(env['R2_FOLDER_PREFIX']);
  const rawPublic = (env['R2_PUBLIC_BASE_URL'] || '').trim().replace(/\/+$/, '');
  const publicBaseUrl = rawPublic && isValidR2PublicBaseUrl(rawPublic) ? rawPublic : '';

  const missing: string[] = [];
  if (!R2_ACCOUNT_ID_RE.test(accountId)) missing.push('R2_ACCOUNT_ID');
  if (!accessKeyId) missing.push('R2_ACCESS_KEY_ID');
  if (!secretAccessKey) missing.push('R2_SECRET_ACCESS_KEY');

  const endpoint = R2_ACCOUNT_ID_RE.test(accountId)
    ? `https://${accountId.toLowerCase()}.r2.cloudflarestorage.com`
    : '';

  return {
    configured: missing.length === 0,
    accountId: accountId.toLowerCase(),
    accessKeyId,
    secretAccessKey,
    bucketName,
    folderPrefix,
    endpoint,
    publicBaseUrl,
    missing,
  };
}

export function resolveSafeR2Mime(mimeRaw: unknown): string | null {
  if (typeof mimeRaw !== 'string') return null;
  const base = mimeRaw.split(';')[0].trim().toLowerCase();
  return ALLOWED_PRESIGN_MIMES.has(base) ? base : null;
}

export function buildR2ObjectKey(
  folderPrefix: string,
  fileName: string,
  mimeType?: string
): string {
  const safeFolder = sanitizeR2FolderPrefix(folderPrefix);
  const baseName = path.basename(fileName.trim()).replace(/[^a-zA-Z0-9._-]/g, '_');
  const rawExt = path.extname(baseName).toLowerCase();
  const fallbackExt = (mimeType && MIME_TO_EXT[mimeType]) || '';
  const safeExt = /^\.[a-z0-9]{1,8}$/.test(rawExt) ? rawExt : fallbackExt;
  const stem = baseName
    .slice(0, rawExt ? -rawExt.length : undefined)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 64) || 'media';
  return `${safeFolder}/${stem}${safeExt}`;
}

export function isValidR2ObjectKey(key: string, requiredFolderPrefix?: string): boolean {
  const clean = key.trim();
  if (!clean || clean.length > 512) return false;
  if (clean.startsWith('/') || clean.endsWith('/') || clean.includes('\\') || clean.includes('\0')) {
    return false;
  }
  const parts = clean.split('/');
  if (parts.length < 2) return false;
  for (const part of parts) {
    if (!part || part === '.' || part === '..' || !SAFE_SEGMENT_RE.test(part)) {
      return false;
    }
  }
  if (requiredFolderPrefix) {
    const safePrefix = sanitizeR2FolderPrefix(requiredFolderPrefix);
    return clean.startsWith(`${safePrefix}/`);
  }
  return true;
}

export function buildR2PublicUrl(config: R2Config, objectKey: string): string | null {
  if (!config.publicBaseUrl || !isValidR2ObjectKey(objectKey, config.folderPrefix)) {
    return null;
  }
  const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
  return `${config.publicBaseUrl}/${encodedKey}`;
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

function sha256Hex(value: string | Buffer): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function hmacSha256(key: string | Buffer, data: string): Buffer {
  return crypto.createHmac('sha256', key).update(data, 'utf8').digest();
}

function formatAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
  return {
    amzDate: iso,
    dateStamp: iso.slice(0, 8),
  };
}

function deriveSigningKey(secretAccessKey: string, dateStamp: string, region = 'auto', service = 's3'): Buffer {
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, 'aws4_request');
}

function buildObjectUrl(config: R2Config, objectKey: string): { url: URL; host: string; canonicalUri: string } {
  if (!config.configured) {
    throw new Error(`Cloudflare R2 is not configured (missing: ${config.missing.join(', ')})`);
  }
  if (!isValidR2ObjectKey(objectKey, config.folderPrefix)) {
    throw new Error('Invalid R2 object key');
  }
  const canonicalUri = `/${encodeRfc3986(config.bucketName)}/${objectKey
    .split('/')
    .map(encodeRfc3986)
    .join('/')}`;
  const url = new URL(`${config.endpoint}${canonicalUri}`);
  return { url, host: url.host, canonicalUri };
}

export function buildSignedR2Headers(input: {
  config: R2Config;
  method: 'GET' | 'HEAD' | 'PUT' | 'DELETE';
  objectKey: string;
  extraHeaders?: Record<string, string>;
  now?: Date;
}): { url: string; headers: Record<string, string> } {
  const { url, host, canonicalUri } = buildObjectUrl(input.config, input.objectKey);
  const { amzDate, dateStamp } = formatAmzDate(input.now ?? new Date());
  const payloadHash = 'UNSIGNED-PAYLOAD';

  const headerMap = new Map<string, string>();
  headerMap.set('host', host);
  headerMap.set('x-amz-content-sha256', payloadHash);
  headerMap.set('x-amz-date', amzDate);
  if (input.extraHeaders) {
    for (const [k, v] of Object.entries(input.extraHeaders)) {
      const lower = k.trim().toLowerCase();
      if (lower && v.trim()) headerMap.set(lower, v.trim());
    }
  }

  const sortedKeys = [...headerMap.keys()].sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headerMap.get(k)}\n`).join('');
  const signedHeaders = sortedKeys.join(';');

  const canonicalRequest = [
    input.method,
    canonicalUri,
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = deriveSigningKey(input.config.secretAccessKey, dateStamp);
  const signature = crypto
    .createHmac('sha256', signingKey)
    .update(stringToSign, 'utf8')
    .digest('hex');

  const outHeaders: Record<string, string> = {};
  for (const [k, v] of headerMap.entries()) {
    if (k !== 'host') outHeaders[k] = v;
  }
  outHeaders['authorization'] = `AWS4-HMAC-SHA256 Credential=${input.config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return { url: url.toString(), headers: outHeaders };
}

export function createPresignedR2PutUrl(input: {
  config: R2Config;
  objectKey: string;
  contentType: string;
  expiresSec?: number;
  now?: Date;
}): { uploadUrl: string; objectKey: string; expiresIn: number; publicUrl: string | null } {
  const { url, host, canonicalUri } = buildObjectUrl(input.config, input.objectKey);
  const expiresIn = Math.max(
    60,
    Math.min(R2_MAX_PRESIGN_EXPIRES_SEC, Math.floor(input.expiresSec ?? R2_DEFAULT_PRESIGN_EXPIRES_SEC))
  );
  const { amzDate, dateStamp } = formatAmzDate(input.now ?? new Date());
  const scope = `${dateStamp}/auto/s3/aws4_request`;

  const queryParams: Array<[string, string]> = [
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${input.config.accessKeyId}/${scope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(expiresIn)],
    ['X-Amz-SignedHeaders', 'content-type;host'],
  ];
  queryParams.sort(([a], [b]) => a.localeCompare(b));
  const canonicalQuery = queryParams.map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`).join('&');
  const canonicalHeaders = `content-type:${input.contentType.trim()}\nhost:${host}\n`;

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    'content-type;host',
    'UNSIGNED-PAYLOAD',
  ].join('\n');

  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    scope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = deriveSigningKey(input.config.secretAccessKey, dateStamp);
  const signature = crypto
    .createHmac('sha256', signingKey)
    .update(stringToSign, 'utf8')
    .digest('hex');

  url.search = `${canonicalQuery}&X-Amz-Signature=${signature}`;
  return {
    uploadUrl: url.toString(),
    objectKey: input.objectKey,
    expiresIn,
    publicUrl: buildR2PublicUrl(input.config, input.objectKey),
  };
}

export async function uploadFileToR2(input: {
  config: R2Config;
  objectKey: string;
  filePath: string;
  mimeType: string;
  totalBytes: number;
  fetchImpl?: typeof fetch;
}): Promise<{ objectKey: string; publicUrl: string | null }> {
  const fetcher = input.fetchImpl ?? fetch;
  const { url, headers } = buildSignedR2Headers({
    config: input.config,
    method: 'PUT',
    objectKey: input.objectKey,
    extraHeaders: {
      'content-type': input.mimeType || 'application/octet-stream',
      'content-length': String(input.totalBytes),
      'cache-control': 'public, max-age=31536000, immutable',
    },
  });

  const stream = fs.createReadStream(input.filePath);
  const res = await fetcher(url, {
    method: 'PUT',
    headers,
    body: stream as unknown as BodyInit,
    duplex: 'half',
  } as RequestInit & { duplex: 'half' });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`R2 upload failed (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }

  return {
    objectKey: input.objectKey,
    publicUrl: buildR2PublicUrl(input.config, input.objectKey),
  };
}

export async function fetchObjectFromR2(input: {
  config: R2Config;
  objectKey: string;
  method?: 'GET' | 'HEAD';
  rangeHeader?: string;
  fetchImpl?: typeof fetch;
}): Promise<Response | null> {
  if (!input.config.configured || !isValidR2ObjectKey(input.objectKey, input.config.folderPrefix)) {
    return null;
  }
  const fetcher = input.fetchImpl ?? fetch;
  const method = input.method ?? 'GET';
  const extraHeaders: Record<string, string> = {};
  if (input.rangeHeader && /^bytes=\d*-\d*$/.test(input.rangeHeader.trim())) {
    extraHeaders['range'] = input.rangeHeader.trim();
  }
  const { url, headers } = buildSignedR2Headers({
    config: input.config,
    method,
    objectKey: input.objectKey,
    extraHeaders,
  });

  const res = await fetcher(url, { method, headers });
  if (res.status === 404) return null;
  if (!res.ok && res.status !== 206) return null;
  return res;
}

export async function findR2ObjectKeyByPrefix(input: {
  config: R2Config;
  prefix: string;
  fetchImpl?: typeof fetch;
}): Promise<string | null> {
  if (!input.config.configured) return null;
  const cleanPrefix = input.prefix.trim().replace(/^\/+/, '');
  const safeFolder = sanitizeR2FolderPrefix(input.config.folderPrefix);
  if (!cleanPrefix.startsWith(`${safeFolder}/`) || cleanPrefix.includes('..') || cleanPrefix.includes('\\')) {
    return null;
  }

  const fetcher = input.fetchImpl ?? fetch;
  const { amzDate, dateStamp } = formatAmzDate(new Date());
  const scope = `${dateStamp}/auto/s3/aws4_request`;
  const canonicalUri = `/${encodeRfc3986(input.config.bucketName)}`;
  const url = new URL(`${input.config.endpoint}${canonicalUri}`);
  const host = url.host;
  const queryParams: Array<[string, string]> = [
    ['list-type', '2'],
    ['max-keys', '1'],
    ['prefix', cleanPrefix],
  ];
  queryParams.sort(([a], [b]) => a.localeCompare(b));
  const canonicalQuery = queryParams.map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`).join('&');
  const payloadHash = 'UNSIGNED-PAYLOAD';
  const canonicalHeaders = `host:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
  const canonicalRequest = ['GET', canonicalUri, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
  const signingKey = deriveSigningKey(input.config.secretAccessKey, dateStamp);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

  url.search = canonicalQuery;
  const res = await fetcher(url.toString(), {
    method: 'GET',
    headers: {
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      authorization: `AWS4-HMAC-SHA256 Credential=${input.config.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  });
  if (!res.ok) return null;
  const xml = await res.text().catch(() => '');
  const match = /<Key>([^<]+)<\/Key>/.exec(xml);
  if (!match) return null;
  const candidate = match[1]
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
  return isValidR2ObjectKey(candidate, input.config.folderPrefix) ? candidate : null;
}

export async function deleteObjectFromR2(input: {
  config: R2Config;
  objectKey: string;
  fetchImpl?: typeof fetch;
}): Promise<boolean> {
  if (!input.config.configured || !isValidR2ObjectKey(input.objectKey, input.config.folderPrefix)) {
    return false;
  }
  const fetcher = input.fetchImpl ?? fetch;
  const { url, headers } = buildSignedR2Headers({
    config: input.config,
    method: 'DELETE',
    objectKey: input.objectKey,
  });
  const res = await fetcher(url, { method: 'DELETE', headers });
  return res.ok || res.status === 204 || res.status === 404;
}
