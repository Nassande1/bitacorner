export const LIVE_STREAM_CATEGORIES = [
  'Students & Study',
  'Lecture / Class',
  'Workshop / Tutorial',
  'Tech & Coding',
  'Community Q&A',
  'Creator Live',
  'Business & Pitch',
  'Health & Wellness',
  'General',
] as const;

export type LiveStreamCategory = (typeof LIVE_STREAM_CATEGORIES)[number];
export type LiveStreamStatus = 'live' | 'scheduled' | 'ended';
export type LiveStreamVisibility = 'public' | 'followers';
export type LiveStreamMessageKind = 'chat' | 'question';

export const LIVE_STREAM_TITLE_MAX = 80;
export const LIVE_STREAM_DESC_MAX = 300;
export const LIVE_STREAM_MSG_MAX = 300;
export const LIVE_STREAM_URL_MAX = 512;

export type ParsedStreamSource =
  | { kind: 'youtube'; embedUrl: string; openUrl: string; label: string }
  | { kind: 'meet'; openUrl: string; label: string }
  | { kind: 'zoom'; openUrl: string; label: string }
  | { kind: 'twitch'; openUrl: string; label: string }
  | { kind: 'video'; mediaUrl: string; openUrl: string; label: string }
  | { kind: 'external'; openUrl: string; label: string }
  | { kind: 'none'; label: string };

const SAFE_YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

export function isValidLiveStreamHttpsUrl(raw: string): boolean {
  const clean = raw.trim();
  if (!clean) return true;
  if (clean.length > LIVE_STREAM_URL_MAX) return false;
  try {
    const u = new URL(clean);
    return u.protocol === 'https:' && Boolean(u.hostname);
  } catch {
    return false;
  }
}

export function extractYouTubeVideoId(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^www\./i, '').toLowerCase();
  let id = '';
  if (host === 'youtu.be') {
    id = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
  } else if (host === 'youtube.com' || host === 'm.youtube.com') {
    if (u.pathname === '/watch') {
      id = u.searchParams.get('v') || '';
    } else if (u.pathname.startsWith('/live/')) {
      id = u.pathname.slice('/live/'.length).split('/')[0] || '';
    } else if (u.pathname.startsWith('/embed/')) {
      id = u.pathname.slice('/embed/'.length).split('/')[0] || '';
    } else if (u.pathname.startsWith('/shorts/')) {
      id = u.pathname.slice('/shorts/'.length).split('/')[0] || '';
    }
  }
  return SAFE_YOUTUBE_ID_RE.test(id) ? id : null;
}

export function parseLiveStreamSource(rawUrl?: string): ParsedStreamSource {
  const clean = (rawUrl ?? '').trim();
  if (!clean || !isValidLiveStreamHttpsUrl(clean)) {
    return { kind: 'none', label: 'Live room chat & studio' };
  }

  const ytId = extractYouTubeVideoId(clean);
  if (ytId) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=0&rel=0`,
      openUrl: clean,
      label: 'YouTube Live',
    };
  }

  const u = new URL(clean);
  const host = u.hostname.replace(/^www\./i, '').toLowerCase();

  if (host === 'meet.google.com') {
    return { kind: 'meet', openUrl: clean, label: 'Google Meet' };
  }
  if (host === 'zoom.us' || host.endsWith('.zoom.us')) {
    return { kind: 'zoom', openUrl: clean, label: 'Zoom' };
  }
  if (host === 'twitch.tv' || host === 'm.twitch.tv') {
    return { kind: 'twitch', openUrl: clean, label: 'Twitch' };
  }
  if (/\.(mp4|webm|m4v)(\?|$)/i.test(u.pathname + u.search)) {
    return { kind: 'video', mediaUrl: clean, openUrl: clean, label: 'Direct stream' };
  }
  return { kind: 'external', openUrl: clean, label: host };
}

export function formatLiveElapsed(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function getLiveStreamStatusLabel(status: LiveStreamStatus): string {
  if (status === 'live') return 'LIVE';
  if (status === 'scheduled') return 'Scheduled';
  return 'Ended';
}

export function sortLiveStreams<
  T extends { status: LiveStreamStatus; startsAtIso?: string; createdAt?: { seconds?: number } }
>(items: T[]): T[] {
  const rank: Record<LiveStreamStatus, number> = { live: 0, scheduled: 1, ended: 2 };
  return [...items].sort((a, b) => {
    const r = rank[a.status] - rank[b.status];
    if (r !== 0) return r;
    if (a.status === 'scheduled') {
      return (a.startsAtIso || '').localeCompare(b.startsAtIso || '');
    }
    return (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0);
  });
}

export function buildLiveStreamJoinUrl(origin: string, streamId: string): string {
  const safeOrigin =
    typeof origin === 'string' && /^https?:\/\/[^/\s]+$/i.test(origin.trim())
      ? origin.trim().replace(/\/+$/, '')
      : 'https://bitacorn.cfd';
  const cleanId = streamId.trim();
  if (!cleanId) return `${safeOrigin}/?tab=Timeline`;
  return `${safeOrigin}/?live=${encodeURIComponent(cleanId)}`;
}

