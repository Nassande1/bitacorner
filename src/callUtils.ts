export type CallMode = 'audio' | 'video';
export type CallStatus = 'ringing' | 'accepted' | 'declined' | 'ended' | 'missed';
export type CallRole = 'caller' | 'callee';

export interface CallSignalPayload {
  id: string;
  callerUid: string;
  callerName: string;
  callerUsername: string;
  calleeUid: string;
  calleeName: string;
  calleeUsername: string;
  chatId?: string;
  mode: CallMode;
  status: CallStatus;
  offerSdp: string;
  answerSdp?: string;
  createdAt?: { seconds?: number; toMillis?: () => number } | number | null;
  updatedAt?: { seconds?: number; toMillis?: () => number } | number | null;
  answeredAt?: { seconds?: number; toMillis?: () => number } | number | null;
  endedAt?: { seconds?: number; toMillis?: () => number } | number | null;
}

export const CALL_RING_TIMEOUT_MS = 45_000;
export const CALL_SDP_MAX_BYTES = 120_000;
export const CALL_CANDIDATE_MAX_BYTES = 4_096;

const CLIENT_ICE_URL_RE = /^(?:turns?|stuns?):[^\s]+$/i;

export function getRtcIceServers(): RTCIceServer[] {
  return [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ];
}

export function validateClientIceServers(raw: unknown): RTCIceServer[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 16) return null;
  const cleaned: RTCIceServer[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const rec = item as Record<string, unknown>;
    const rawUrls = rec['urls'];
    let urls: string | string[];
    if (typeof rawUrls === 'string' && CLIENT_ICE_URL_RE.test(rawUrls.trim())) {
      urls = rawUrls.trim();
    } else if (
      Array.isArray(rawUrls) &&
      rawUrls.length > 0 &&
      rawUrls.length <= 8 &&
      rawUrls.every((u) => typeof u === 'string' && CLIENT_ICE_URL_RE.test(u.trim()))
    ) {
      urls = rawUrls.map((u) => (u as string).trim());
    } else {
      return null;
    }
    const entry: RTCIceServer = { urls };
    if (typeof rec['username'] === 'string') entry.username = rec['username'];
    if (typeof rec['credential'] === 'string') entry.credential = rec['credential'];
    cleaned.push(entry);
  }
  return cleaned.length > 0 ? cleaned : null;
}

export async function fetchTurnIceServers(options: {
  endpointUrl: string;
  flow: 'call' | 'meeting';
  authToken?: string;
  roomId?: string;
  peerId?: string;
  peerToken?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<RTCIceServer[]> {
  const fallback = getRtcIceServers();
  const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn || !options.endpointUrl) return fallback;
  if (options.flow === 'call' && !options.authToken) return fallback;
  if (options.flow === 'meeting' && (!options.roomId || !options.peerId || !options.peerToken)) {
    return fallback;
  }

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller
    ? globalThis.setTimeout(() => controller.abort(), options.timeoutMs ?? 5000)
    : null;

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (options.authToken) {
      headers['Authorization'] = `Bearer ${options.authToken}`;
    }
    const body =
      options.flow === 'meeting'
        ? {
            flow: 'meeting',
            roomId: options.roomId,
            peerId: options.peerId,
            peerToken: options.peerToken,
          }
        : { flow: 'call' };

    const res = await fetchFn(options.endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller?.signal,
      cache: 'no-store',
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { iceServers?: unknown };
    const validated = validateClientIceServers(data?.iceServers);
    return validated ?? fallback;
  } catch {
    return fallback;
  } finally {
    if (timer !== null) globalThis.clearTimeout(timer);
  }
}


export function formatCallDuration(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function extractTimestampMs(
  value: { seconds?: number; toMillis?: () => number } | number | null | undefined
): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value && typeof value === 'object') {
    if (typeof value.toMillis === 'function') {
      const ms = value.toMillis();
      if (Number.isFinite(ms)) return ms;
    }
    if (typeof value.seconds === 'number' && Number.isFinite(value.seconds)) {
      return value.seconds * 1000;
    }
  }
  return 0;
}

export function isCallStale(
  createdAtMs: number,
  nowMs = Date.now(),
  maxRingMs = CALL_RING_TIMEOUT_MS + 10_000
): boolean {
  if (!createdAtMs || !Number.isFinite(createdAtMs)) return false;
  return nowMs - createdAtMs > maxRingMs;
}

export function isValidCallSdp(raw: string): boolean {
  if (typeof raw !== 'string') return false;
  if (raw.length < 1 || raw.length > CALL_SDP_MAX_BYTES) return false;
  try {
    const parsed = JSON.parse(raw) as { type?: unknown; sdp?: unknown };
    return (
      (parsed.type === 'offer' || parsed.type === 'answer') &&
      typeof parsed.sdp === 'string' &&
      parsed.sdp.trim().length > 0
    );
  } catch {
    return false;
  }
}

export function isValidIceCandidateJson(raw: string): boolean {
  if (typeof raw !== 'string') return false;
  if (raw.length < 1 || raw.length > CALL_CANDIDATE_MAX_BYTES) return false;
  try {
    const parsed = JSON.parse(raw) as { candidate?: unknown };
    return typeof parsed.candidate === 'string' && parsed.candidate.length > 0;
  } catch {
    return false;
  }
}

export function canTransitionCallStatus(
  from: CallStatus,
  to: CallStatus,
  role: CallRole
): boolean {
  if (from === 'ringing') {
    if (role === 'callee') return to === 'accepted' || to === 'declined';
    if (role === 'caller') return to === 'ended' || to === 'missed';
  }
  if (from === 'accepted') {
    return to === 'ended';
  }
  return false;
}

export function buildCallPushUrl(callId: string, mode: CallMode): string {
  const cleanId = encodeURIComponent(callId.trim());
  const cleanMode: CallMode = mode === 'video' ? 'video' : 'audio';
  return `/?call=${cleanId}&mode=${cleanMode}`;
}

export function getCallStatusLabel(
  status: CallStatus,
  isCaller: boolean,
  mode: CallMode,
  durationSec = 0,
  isConnectingMedia = false
): string {
  if (status === 'ringing') {
    if (isCaller) return 'Ringing…';
    return mode === 'video' ? 'Incoming video call' : 'Incoming voice call';
  }
  if (status === 'accepted') {
    if (isConnectingMedia) return 'Connecting…';
    return formatCallDuration(durationSec);
  }
  if (status === 'declined') return 'Call declined';
  if (status === 'missed') return 'No answer';
  return 'Call ended';
}
