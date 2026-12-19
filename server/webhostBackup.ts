import fs from 'node:fs';
import { Readable } from 'node:stream';

const SAFE_BACKUP_FILENAME_RE = /^[a-zA-Z0-9._-]{1,120}$/;
const ALLOWED_EXTENSIONS = new Set(['.json', '.mp4', '.webm', '.mov', '.m4v', '.3gp', '.mkv']);
const REQUEST_TIMEOUT_MS = 30_000;

export interface WebhostBackupConfig {
  url: string;
  token: string;
  configured: boolean;
  host: string;
}

export interface WebhostBackupHealth {
  configured: boolean;
  host: string;
  reachable: boolean;
  writable: boolean;
  fileCount?: number;
  freeBytes?: number;
  error?: string;
}

export interface WebhostUploadResult {
  ok: boolean;
  fileName: string;
  bytes: number;
  storedAt?: string;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h === '::1' || h === '0.0.0.0' || h.endsWith('.local') || h.endsWith('.internal')) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  if (h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80:')) {
    return true;
  }
  return false;
}

export function isAllowedWebhostBackupUrl(
  rawUrl: string,
  options?: { allowInsecureHttpForTests?: boolean }
): { ok: true; parsed: URL } | { ok: false; error: string } {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'WEBHOST_BACKUP_URL is not configured.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'WEBHOST_BACKUP_URL is not a valid URL.' };
  }
  const allowHttp = Boolean(options?.allowInsecureHttpForTests);
  if (parsed.protocol !== 'https:' && !(allowHttp && parsed.protocol === 'http:')) {
    return { ok: false, error: 'WEBHOST_BACKUP_URL must use https://.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'WEBHOST_BACKUP_URL must not contain embedded credentials.' };
  }
  if (!allowHttp && isPrivateOrLocalHostname(parsed.hostname)) {
    return { ok: false, error: 'WEBHOST_BACKUP_URL cannot point to a local or private network address.' };
  }
  return { ok: true, parsed };
}

export function sanitizeBackupFileName(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed.includes('..') || trimmed.includes('/') || trimmed.includes('\\')) {
    return null;
  }
  if (!SAFE_BACKUP_FILENAME_RE.test(trimmed)) {
    return null;
  }
  const dotIdx = trimmed.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  const ext = trimmed.slice(dotIdx).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) return null;
  return trimmed;
}

export function getWebhostBackupConfig(
  env: Record<string, string | undefined> = process.env
): WebhostBackupConfig {
  const url = (env['WEBHOST_BACKUP_URL'] || '').trim();
  const token = (env['WEBHOST_BACKUP_TOKEN'] || '').trim();
  const check = isAllowedWebhostBackupUrl(url);
  if (!check.ok || token.length < 16) {
    return {
      url: '',
      token: '',
      configured: false,
      host: check.ok ? check.parsed.hostname : '',
    };
  }
  return {
    url: check.parsed.toString(),
    token,
    configured: true,
    host: check.parsed.hostname,
  };
}

export async function checkWebhostBackupHealth(
  config: WebhostBackupConfig,
  fetchImpl: typeof fetch = fetch
): Promise<WebhostBackupHealth> {
  if (!config.configured) {
    return {
      configured: false,
      host: config.host,
      reachable: false,
      writable: false,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetchImpl(config.url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${config.token}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
      redirect: 'error',
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      writable?: boolean;
      fileCount?: number;
      freeBytes?: number;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        configured: true,
        host: config.host,
        reachable: res.status > 0,
        writable: false,
        error: data.error || `Spaceship backup endpoint returned HTTP ${res.status}.`,
      };
    }
    return {
      configured: true,
      host: config.host,
      reachable: true,
      writable: Boolean(data.writable),
      ...(typeof data.fileCount === 'number' ? { fileCount: data.fileCount } : {}),
      ...(typeof data.freeBytes === 'number' ? { freeBytes: data.freeBytes } : {}),
    };
  } catch (err) {
    return {
      configured: true,
      host: config.host,
      reachable: false,
      writable: false,
      error: err instanceof Error ? err.message : 'Could not reach Spaceship backup endpoint.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function uploadJsonBackupToWebhost(input: {
  config: WebhostBackupConfig;
  fileName: string;
  payload: unknown;
  kind?: 'backup_json' | 'manifest';
  fetchImpl?: typeof fetch;
}): Promise<WebhostUploadResult> {
  if (!input.config.configured) {
    throw new Error('Spaceship backup storage is not configured.');
  }
  const safeName = sanitizeBackupFileName(input.fileName);
  if (!safeName || !safeName.toLowerCase().endsWith('.json')) {
    throw new Error('Invalid JSON backup file name.');
  }

  const body = JSON.stringify(input.payload);
  const fetchImpl = input.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetchImpl(input.config.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${input.config.token}`,
        'Content-Type': 'application/json',
        'X-Bitacorner-Kind': input.kind || 'backup_json',
        'X-Bitacorner-Filename': safeName,
      },
      body,
      signal: controller.signal,
      redirect: 'error',
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      fileName?: string;
      bytes?: number;
      storedAt?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Spaceship backup upload failed (HTTP ${res.status}).`);
    }
    return {
      ok: true,
      fileName: safeName,
      bytes: typeof data.bytes === 'number' ? data.bytes : Buffer.byteLength(body, 'utf8'),
      storedAt: data.storedAt,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function uploadVideoFileToWebhost(input: {
  config: WebhostBackupConfig;
  fileName: string;
  mimeType: string;
  filePath: string;
  totalBytes: number;
  fetchImpl?: typeof fetch;
}): Promise<WebhostUploadResult> {
  if (!input.config.configured) {
    throw new Error('Spaceship backup storage is not configured.');
  }
  const safeName = sanitizeBackupFileName(input.fileName);
  if (!safeName) {
    throw new Error('Invalid video backup file name.');
  }

  const fetchImpl = input.fetchImpl ?? fetch;
  const fileStream = fs.createReadStream(input.filePath);
  const webBody = Readable.toWeb(fileStream) as unknown as BodyInit;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5 * 60 * 1000);
  try {
    const res = await fetchImpl(input.config.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${input.config.token}`,
        'Content-Type': input.mimeType || 'video/mp4',
        'Content-Length': String(input.totalBytes),
        'X-Bitacorner-Kind': 'video',
        'X-Bitacorner-Filename': safeName,
      },
      body: webBody,
      duplex: 'half',
      signal: controller.signal,
      redirect: 'error',
    } as RequestInit);
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      bytes?: number;
      storedAt?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Spaceship video backup failed (HTTP ${res.status}).`);
    }
    return {
      ok: true,
      fileName: safeName,
      bytes: typeof data.bytes === 'number' ? data.bytes : input.totalBytes,
      storedAt: data.storedAt,
    };
  } finally {
    clearTimeout(timer);
    fileStream.destroy();
  }
}

export async function fetchVideoStreamFromWebhost(input: {
  config: WebhostBackupConfig;
  fileName: string;
  rangeHeader?: string;
  method?: 'GET' | 'HEAD';
  fetchImpl?: typeof fetch;
}): Promise<Response | null> {
  if (!input.config.configured) return null;
  const safeName = sanitizeBackupFileName(input.fileName);
  if (!safeName) return null;
  const target = new URL(input.config.url);
  target.searchParams.set('video', safeName);
  const fetchImpl = input.fetchImpl ?? fetch;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${input.config.token}`,
  };
  if (input.rangeHeader) {
    headers['Range'] = input.rangeHeader;
  }
  const res = await fetchImpl(target.toString(), {
    method: input.method || 'GET',
    headers,
    redirect: 'error',
  });
  if (res.status === 404) return null;
  if (!res.ok && res.status !== 206) return null;
  return res;
}
