const ROOM_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const DEFAULT_ROOM_CODE_LEN = 10;
const DEFAULT_APP_ORIGIN = 'https://bitacorn.cfd';
const MAX_TITLE_LEN = 60;
const MAX_SLUG_LEN = 20;

export interface InstantMeetingLink {
  roomId: string;
  url: string;
  title: string;
  shareText: string;
}

export function generateMeetingRoomId(length = DEFAULT_ROOM_CODE_LEN): string {
  const safeLen = Math.max(8, Math.min(20, Math.floor(length)));
  const bytes = new Uint8Array(safeLen);
  const webCrypto = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;

  if (webCrypto && typeof webCrypto.getRandomValues === 'function') {
    webCrypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < safeLen; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let out = '';
  for (let i = 0; i < safeLen; i++) {
    out += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  }
  return out;
}

export function cleanMeetingTitle(rawTitle?: string): string {
  if (!rawTitle) return '';
  return rawTitle.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LEN);
}

export function slugifyMeetingTitle(rawTitle?: string): string {
  const cleaned = cleanMeetingTitle(rawTitle);
  if (!cleaned) return '';
  return cleaned
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LEN)
    .replace(/-+$/g, '');
}

export function isSafeMeetingRoomId(roomId: string): boolean {
  return /^[a-z0-9][a-z0-9-]{7,47}$/.test(roomId);
}

export function resolveSafeMeetingOrigin(origin?: string): string {
  const candidate = (
    origin ||
    (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '') ||
    DEFAULT_APP_ORIGIN
  )
    .trim()
    .replace(/\/+$/, '');
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))) {
      return parsed.origin;
    }
  } catch {
    // Fall back to default app origin
  }
  return DEFAULT_APP_ORIGIN;
}

export function buildMeetingRoomSlug(rawCode: string, title?: string): string {
  const cleanCode = rawCode.trim().toLowerCase();
  if (!isSafeMeetingRoomId(cleanCode)) {
    throw new Error('Invalid meeting room code.');
  }
  const slug = slugifyMeetingTitle(title);
  const full = slug ? `${slug}-${cleanCode}` : cleanCode;
  if (full.length <= 48 && isSafeMeetingRoomId(full)) {
    return full;
  }
  return cleanCode;
}

export function buildInstantMeetingUrl(roomId: string, title?: string, origin?: string): string {
  const normalizedRoom = roomId.trim().toLowerCase();
  if (!isSafeMeetingRoomId(normalizedRoom)) {
    throw new Error('Invalid meeting room code.');
  }
  const safeOrigin = resolveSafeMeetingOrigin(origin);
  const cleanTitle = cleanMeetingTitle(title);
  const roomParam = encodeURIComponent(normalizedRoom);
  if (cleanTitle) {
    return `${safeOrigin}/?meet=${roomParam}&title=${encodeURIComponent(cleanTitle)}`;
  }
  return `${safeOrigin}/?meet=${roomParam}`;
}

export function extractMeetingRoomId(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'))) {
    return null;
  }
  const meetParam = (parsed.searchParams.get('meet') || '').trim().toLowerCase();
  return isSafeMeetingRoomId(meetParam) ? meetParam : null;
}

export function extractMeetingTitleFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    return cleanMeetingTitle(parsed.searchParams.get('title') || '');
  } catch {
    return '';
  }
}

export function isValidInstantMeetingUrl(rawUrl: string): boolean {
  return extractMeetingRoomId(rawUrl) !== null;
}

export function buildMeetingShareText(url: string, rawTitle?: string): string {
  const title = cleanMeetingTitle(rawTitle);
  if (title) {
    return `Join "${title}" inside Bitacorner (no sign-in needed): ${url}`;
  }
  return `Join my Bitacorner meeting (no sign-in needed): ${url}`;
}

export function createInstantMeeting(
  rawTitle?: string,
  providedRoomId?: string,
  origin?: string
): InstantMeetingLink {
  const title = cleanMeetingTitle(rawTitle);
  const baseCode = providedRoomId ? providedRoomId.trim().toLowerCase() : generateMeetingRoomId();
  const roomId = providedRoomId ? baseCode : buildMeetingRoomSlug(baseCode, title);
  const url = buildInstantMeetingUrl(roomId, title, origin);
  return {
    roomId,
    url,
    title,
    shareText: buildMeetingShareText(url, title),
  };
}
