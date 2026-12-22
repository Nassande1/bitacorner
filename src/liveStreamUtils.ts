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
  | { kind: 'bitacorner'; roomId: string; openUrl: string; label: string }
  | { kind: 'none'; label: string };

export interface StreamSourceDetails {
  heading: string;
  helperText: string;
  ctaLabel: string;
  isMeeting: boolean;
}

const SAFE_MEET_ROOM_RE = /^[a-z0-9][a-z0-9-]{7,47}$/;

const BLOCKED_EXTERNAL_HOSTS = [
  'zoom.us',
  'meet.google.com',
  'meet.jit.si',
  'jitsi.org',
  'teams.microsoft.com',
  'teams.live.com',
  'webex.com',
  'whereby.com',
  'twitch.tv',
  'youtube.com',
  'youtu.be',
];

export function isExternalMeetingOrStreamHost(hostname: string): boolean {
  const host = hostname.replace(/^www\./i, '').toLowerCase();
  return BLOCKED_EXTERNAL_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
}

export function isValidLiveStreamHttpsUrl(raw: string): boolean {
  const clean = raw.trim();
  if (!clean) return true;
  if (clean.length > LIVE_STREAM_URL_MAX) return false;
  try {
    const u = new URL(clean);
    const isAllowedOrigin =
      (u.protocol === 'https:' && Boolean(u.hostname)) ||
      (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1'));
    if (!isAllowedOrigin) return false;
    if (isExternalMeetingOrStreamHost(u.hostname)) return false;
    const meetParam = (u.searchParams.get('meet') || '').trim().toLowerCase();
    return SAFE_MEET_ROOM_RE.test(meetParam);
  } catch {
    return false;
  }
}

export function parseLiveStreamSource(rawUrl?: string): ParsedStreamSource {
  const clean = (rawUrl ?? '').trim();
  if (!clean || !isValidLiveStreamHttpsUrl(clean)) {
    return { kind: 'none', label: 'Live room chat & studio' };
  }

  const u = new URL(clean);
  const meetParam = (u.searchParams.get('meet') || '').trim().toLowerCase();
  if (SAFE_MEET_ROOM_RE.test(meetParam)) {
    return {
      kind: 'bitacorner',
      roomId: meetParam,
      openUrl: clean,
      label: 'Bitacorner Video Room',
    };
  }
  return { kind: 'none', label: 'Live room chat & studio' };
}

export function getStreamSourceDetails(parsed: ParsedStreamSource): StreamSourceDetails {
  if (parsed.kind === 'bitacorner') {
    return {
      heading: 'Bitacorner Video Room',
      helperText:
        'Built-in group video, audio, screen sharing, and chat right inside Bitacorner — no outside apps or sign-in needed.',
      ctaLabel: 'Join Video Room',
      isMeeting: true,
    };
  }
  return {
    heading: 'Live Q&A Room',
    helperText: 'Start a built-in Bitacorner video room directly inside this app.',
    ctaLabel: 'Create Video Room',
    isMeeting: true,
  };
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

