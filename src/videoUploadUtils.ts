export const MIN_ADAPTIVE_CHUNK_BYTES = 256 * 1024;
export const DEFAULT_ADAPTIVE_CHUNK_BYTES = 768 * 1024;
export const MAX_ADAPTIVE_CHUNK_BYTES = 1024 * 1024;

export function computeAdaptiveChunkSize(
  currentChunkBytes: number,
  bytesSent: number,
  elapsedMs: number
): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0 || !Number.isFinite(bytesSent) || bytesSent <= 0) {
    return Math.min(MAX_ADAPTIVE_CHUNK_BYTES, Math.max(MIN_ADAPTIVE_CHUNK_BYTES, currentChunkBytes));
  }
  const bytesPerSec = bytesSent / (elapsedMs / 1000);
  if (bytesPerSec >= 1_200_000 && currentChunkBytes < MAX_ADAPTIVE_CHUNK_BYTES) {
    return MAX_ADAPTIVE_CHUNK_BYTES;
  }
  if (bytesPerSec < 220_000 && currentChunkBytes > MIN_ADAPTIVE_CHUNK_BYTES) {
    return Math.max(MIN_ADAPTIVE_CHUNK_BYTES, Math.floor(currentChunkBytes / 2));
  }
  return Math.min(MAX_ADAPTIVE_CHUNK_BYTES, Math.max(MIN_ADAPTIVE_CHUNK_BYTES, currentChunkBytes));
}

export function formatUploadSpeed(bytesPerSec: number): string {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '';
  if (bytesPerSec >= 1024 * 1024) {
    return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
  }
  if (bytesPerSec >= 1024) {
    return `${Math.round(bytesPerSec / 1024)} KB/s`;
  }
  return `${Math.round(bytesPerSec)} B/s`;
}

export function formatEtaShort(remainingBytes: number, bytesPerSec: number): string {
  if (!Number.isFinite(remainingBytes) || remainingBytes <= 0) return '';
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return '';
  const seconds = Math.max(1, Math.round(remainingBytes / bytesPerSec));
  if (seconds < 60) return `${seconds}s left`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s left` : `${mins}m left`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m left` : `${hrs}h left`;
}

export function getCodecCompatibilityHint(fileName: string, mimeType: string): string {
  const lowerName = (fileName || '').toLowerCase();
  const lowerMime = (mimeType || '').toLowerCase();
  if (
    lowerName.endsWith('.mkv') ||
    lowerName.endsWith('.avi') ||
    lowerMime.includes('matroska') ||
    lowerMime.includes('msvideo')
  ) {
    return 'Tip: MP4 (H.264) videos load faster and play smoothly on more phones.';
  }
  if (lowerName.endsWith('.mov') || lowerMime.includes('quicktime')) {
    return 'Tip: If this MOV video uses HEVC, older Android browsers may play MP4 faster.';
  }
  return '';
}

const AUTOPLAY_PREF_KEY = 'bitacorner_video_autoplay';

export type VideoFeedPlaybackMode = 'autoplay' | 'saver';

export function getVideoFeedPlaybackMode(): VideoFeedPlaybackMode {
  try {
    return localStorage.getItem(AUTOPLAY_PREF_KEY) === 'saver' ? 'saver' : 'autoplay';
  } catch {
    return 'autoplay';
  }
}

export function setVideoFeedPlaybackMode(mode: VideoFeedPlaybackMode): void {
  try {
    localStorage.setItem(AUTOPLAY_PREF_KEY, mode);
  } catch {
    // Ignore storage quota errors
  }
}
