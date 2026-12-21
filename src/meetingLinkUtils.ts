const ROOM_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const DEFAULT_ROOM_CODE_LEN = 10;
const JITSI_HOST = 'meet.jit.si';
const ROOM_PREFIX = 'Bitacorner-';
const MAX_TITLE_LEN = 60;
const MAX_SLUG_LEN = 24;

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
  const slug = cleaned
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LEN)
    .replace(/-+$/g, '');
  return slug;
}

function isSafeRoomId(roomId: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(roomId) && roomId.length >= 8 && roomId.length <= 48;
}

export function buildInstantMeetingUrl(roomId: string, title?: string): string {
  const normalizedRoom = roomId.trim().toLowerCase();
  if (!isSafeRoomId(normalizedRoom)) {
    throw new Error('Invalid meeting room code.');
  }
  const slug = slugifyMeetingTitle(title);
  const segment = slug ? `${slug}-${normalizedRoom}` : normalizedRoom;
  return `https://${JITSI_HOST}/${ROOM_PREFIX}${segment}`;
}

export function isValidInstantMeetingUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.hostname !== JITSI_HOST) return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.search || parsed.hash) return false;

  const path = parsed.pathname;
  if (!path.startsWith(`/${ROOM_PREFIX}`)) return false;
  const suffix = path.slice(ROOM_PREFIX.length + 1);
  return isSafeRoomId(suffix);
}

export function buildMeetingShareText(url: string, rawTitle?: string): string {
  const title = cleanMeetingTitle(rawTitle);
  if (title) {
    return `Join "${title}" on Bitacorner (no sign-in needed): ${url}`;
  }
  return `Join my Bitacorner meeting (no sign-in needed): ${url}`;
}

export function createInstantMeeting(rawTitle?: string, providedRoomId?: string): InstantMeetingLink {
  const title = cleanMeetingTitle(rawTitle);
  const roomId = providedRoomId ? providedRoomId.trim().toLowerCase() : generateMeetingRoomId();
  const url = buildInstantMeetingUrl(roomId, title);
  return {
    roomId,
    url,
    title,
    shareText: buildMeetingShareText(url, title),
  };
}
