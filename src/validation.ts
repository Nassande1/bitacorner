// Constants synchronized verbatim with firebase-blueprint.json and firestore.rules
export const NAME_MIN = 2;
export const NAME_MAX = 50;
export const USERNAME_MIN = 2;
export const USERNAME_MAX = 15;
export const USERNAME_REGEX = /^[a-z0-9]{2,15}$/;
export const BIO_MAX = 500;
export const CATEGORY_MAX = 60;
export const PRICE_LABEL_MAX = 20;
export const POST_MAX = 280;
export const REQUEST_MESSAGE_MAX = 300;
export const CHAT_MESSAGE_MAX = 500;
export const INVITE_MESSAGE_MAX = 200;
export const PHOTO_URL_MAX = 2048;
export const PHOTO_URL_REGEX = /^https:\/\/.+$/;
export const AVATAR_DATA_URL_MAX = 32000;
export const AVATAR_DATA_URL_REGEX = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
export const MEDIA_IMAGE_DATA_URL_MAX = 260000;
export const MEDIA_IMAGE_DATA_URL_REGEX = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;
export const MEDIA_AUDIO_DATA_URL_MAX = 480000;
export const MEDIA_AUDIO_DATA_URL_REGEX = /^data:audio\/(webm|mp4|mpeg|ogg|wav);base64,[A-Za-z0-9+/=]+$/;
export const AUDIO_MAX_DURATION_SEC = 120;
export const COMMENT_MAX = 300;
export const MEETUP_TITLE_MAX = 80;
export const MEETUP_DESC_MAX = 300;
export const MEETUP_LOC_NAME_MAX = 120;
export const MEETUP_LOC_ADDR_MAX = 200;
export const MEETUP_TIME_MAX = 40;
export const MEETUP_URL_MAX = 256;
export const MEETUP_URL_REGEX = /^https:\/\/meet\.google\.com\/.+$/;
export const VIDEO_MAX_BYTES = 4 * 1024 * 1024 * 1024; // 4 GB TikTok max
export const VIDEO_MAX_DURATION_SEC = 60 * 60; // 60 minutes TikTok max
export const VIDEO_URL_MAX = 2048;
export const VIDEO_URL_REGEX = /^(\/api\/videos\/[a-zA-Z0-9_\-]+\/stream|https:\/\/.+)$/;
export const VIDEO_MIME_REGEX = /^video\/[a-zA-Z0-9.+_-]+$/;
export const VIDEO_DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_\-]{10,128}$/;

export function sanitizeName(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim().slice(0, NAME_MAX);
  return trimmed.length >= NAME_MIN ? trimmed : 'Bitacorner User';
}

export function sanitizeUsername(raw: string | null | undefined, uid: string): string {
  const cleaned = (raw ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, USERNAME_MAX);
  if (USERNAME_REGEX.test(cleaned)) {
    return cleaned;
  }
  const uidPart = uid.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || '00';
  return `u${uidPart}`.slice(0, USERNAME_MAX);
}

export function validateName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX) {
    return `Name must be ${NAME_MIN}–${NAME_MAX} characters`;
  }
  return null;
}

export function validateUsername(value: string): string | null {
  const trimmed = value.trim();
  if (!USERNAME_REGEX.test(trimmed)) {
    return `Use ${USERNAME_MIN}–${USERNAME_MAX} lowercase letters or numbers only`;
  }
  return null;
}

export function validateBio(value: string): string | null {
  if (value.trim().length > BIO_MAX) {
    return `Bio must be at most ${BIO_MAX} characters`;
  }
  return null;
}

export function validatePhotoUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > PHOTO_URL_MAX || !PHOTO_URL_REGEX.test(trimmed)) {
    return 'Photo URL must be a valid https:// link under 2048 characters';
  }
  return null;
}

export function isValidDisplayPhotoUrl(value: string | null | undefined): boolean {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return false;
  if (trimmed.length <= PHOTO_URL_MAX && PHOTO_URL_REGEX.test(trimmed)) return true;
  if (trimmed.length <= AVATAR_DATA_URL_MAX && AVATAR_DATA_URL_REGEX.test(trimmed)) return true;
  return false;
}

export function isValidMediaImageUrl(value: string | null | undefined): boolean {
  const trimmed = (value ?? '').trim();
  if (!trimmed || trimmed.length < 20 || trimmed.length > MEDIA_IMAGE_DATA_URL_MAX) return false;
  return MEDIA_IMAGE_DATA_URL_REGEX.test(trimmed);
}

export function isValidMediaAudioUrl(value: string | null | undefined): boolean {
  const trimmed = (value ?? '').trim();
  if (!trimmed || trimmed.length < 20 || trimmed.length > MEDIA_AUDIO_DATA_URL_MAX) return false;
  return MEDIA_AUDIO_DATA_URL_REGEX.test(trimmed);
}

export function isValidVideoStreamUrl(value: string | null | undefined): boolean {
  const trimmed = (value ?? '').trim();
  if (!trimmed || trimmed.length > VIDEO_URL_MAX) return false;
  return VIDEO_URL_REGEX.test(trimmed);
}

export function formatBytesHuman(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${Math.round(bytes)} B`;
}

export function formatVideoDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '';
  const total = Math.round(sec);
  const mins = Math.floor(total / 60);
  const remSec = total % 60;
  return `${mins}:${String(remSec).padStart(2, '0')}`;
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[ch] ?? ch;
  });
}
