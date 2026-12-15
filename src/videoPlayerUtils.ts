export interface VideoPlaybackSnapshot {
  paused: boolean;
  ended: boolean;
  currentTime: number;
  readyState: number;
  engaged: boolean;
}

export function shouldPreserveVideoPlayback(
  videos: readonly VideoPlaybackSnapshot[]
): boolean {
  return videos.some((v) => {
    if (v.ended) return false;
    if (!v.paused) return true;
    if (v.engaged) return true;
    if (Number.isFinite(v.currentTime) && v.currentTime > 0) return true;
    return false;
  });
}

export function buildVideoRetryUrl(streamUrl: string, attempt: number): string {
  const clean = streamUrl.trim();
  if (!clean) return clean;
  try {
    const isAbs = /^https?:\/\//i.test(clean);
    const parsed = new URL(clean, 'https://bitacorn.cfd');
    parsed.searchParams.set('_retry', String(Math.max(1, Math.floor(attempt))));
    return isAbs ? parsed.toString() : `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    const sep = clean.includes('?') ? '&' : '?';
    return `${clean}${sep}_retry=${Math.max(1, Math.floor(attempt))}`;
  }
}

export interface VideoErrorClassification {
  kind: 'expired' | 'waking' | 'codec' | 'network';
  message: string;
  canRetry: boolean;
}

export function classifyVideoError(input: {
  mediaErrorCode?: number;
  httpStatus?: number;
  exists?: boolean;
}): VideoErrorClassification {
  if (input.httpStatus === 404 || input.exists === false) {
    return {
      kind: 'expired',
      message: 'This video file is no longer on the temporary server (expired after server restart).',
      canRetry: true,
    };
  }
  if (typeof input.httpStatus === 'number' && input.httpStatus >= 500) {
    return {
      kind: 'waking',
      message: 'Video server is waking up. Wait a moment and tap Retry.',
      canRetry: true,
    };
  }
  if (input.mediaErrorCode === 4) {
    return {
      kind: 'codec',
      message: 'This browser cannot decode the video inline. Tap Retry or Open Video.',
      canRetry: true,
    };
  }
  if (input.mediaErrorCode === 2 || input.httpStatus === 0) {
    return {
      kind: 'waking',
      message: 'Connection interrupted or server waking up. Tap Retry.',
      canRetry: true,
    };
  }
  return {
    kind: 'network',
    message: 'Could not play video inline in this browser. Tap Retry or Open Video.',
    canRetry: true,
  };
}
