import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { MeetingRoomStore, normalizeMeetingRoomId } from './meetingRoomStore.ts';

export const DEFAULT_STUN_ICE_SERVERS: ReadonlyArray<RTCIceServer> = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
];

const ICE_URL_SCHEME_RE = /^(?:turns?|stuns?):[^\s]+$/i;
const MAX_ICE_SERVERS = 16;
const TURN_TTL_SECONDS = 3600;
const TURN_FETCH_TIMEOUT_MS = 5000;
const TURN_RATE_LIMIT_WINDOW_MS = 60_000;
const TURN_RATE_LIMIT_MAX_REQUESTS = 15;
const TURN_RATE_LIMIT_MAX_KEYS = 2000;
const EPHEMERAL_HASH_SALT = crypto.randomBytes(32);

export interface TurnServerConfig {
  keyId?: string;
  apiToken?: string;
}

export interface TurnRouterOptions {
  meetingRoomStore: MeetingRoomStore;
  verifyFirebaseBearer: (req: Request) => Promise<{ uid: string } | null>;
  isAllowedOrigin: (req: Request) => boolean;
  getConfig?: () => TurnServerConfig;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  nowMs?: () => number;
}

export function getTurnServerConfig(): TurnServerConfig {
  const keyId = (process.env['CF_TURN_KEY_ID'] || '').trim();
  const apiToken = (process.env['CF_TURN_API_TOKEN'] || '').trim();
  return {
    keyId: keyId || undefined,
    apiToken: apiToken || undefined,
  };
}

export function sanitizeIceServerArray(raw: unknown): RTCIceServer[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_ICE_SERVERS) {
    return null;
  }
  const cleaned: RTCIceServer[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const rec = item as Record<string, unknown>;
    const rawUrls = rec['urls'];
    let urls: string | string[] | null = null;
    if (typeof rawUrls === 'string') {
      const trimmed = rawUrls.trim();
      if (!ICE_URL_SCHEME_RE.test(trimmed)) return null;
      urls = trimmed;
    } else if (Array.isArray(rawUrls) && rawUrls.length > 0 && rawUrls.length <= 8) {
      const validList: string[] = [];
      for (const entry of rawUrls) {
        if (typeof entry !== 'string') return null;
        const trimmed = entry.trim();
        if (!ICE_URL_SCHEME_RE.test(trimmed)) return null;
        validList.push(trimmed);
      }
      urls = validList;
    } else {
      return null;
    }

    const entry: RTCIceServer = { urls };
    if (rec['username'] !== undefined) {
      if (typeof rec['username'] !== 'string' || rec['username'].length > 512) return null;
      entry.username = rec['username'];
    }
    if (rec['credential'] !== undefined) {
      if (typeof rec['credential'] !== 'string' || rec['credential'].length > 512) return null;
      entry.credential = rec['credential'];
    }
    cleaned.push(entry);
  }
  return cleaned.length > 0 ? cleaned : null;
}

export function isValidIceServerArray(raw: unknown): boolean {
  return sanitizeIceServerArray(raw) !== null;
}

function hashPseudonymousId(identifier: string): string {
  return crypto.createHmac('sha256', EPHEMERAL_HASH_SALT).update(identifier).digest('hex').slice(0, 32);
}

function sendStunFallback(res: Response, reason: 'unconfigured' | 'upstream_error'): void {
  res.status(200).json({
    iceServers: DEFAULT_STUN_ICE_SERVERS.map((s) => ({ ...s })),
    turnAvailable: false,
    fallback: 'stun_only',
    reason,
  });
}

export function createTurnCredentialsRouter(options: TurnRouterOptions) {
  const rateLimits = new Map<string, { count: number; resetAt: number }>();
  const getConfig = options.getConfig ?? getTurnServerConfig;
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? TURN_FETCH_TIMEOUT_MS;
  const nowFn = options.nowMs ?? (() => Date.now());

  const pruneRateLimits = (nowMs: number) => {
    if (rateLimits.size <= TURN_RATE_LIMIT_MAX_KEYS) return;
    for (const [k, v] of rateLimits.entries()) {
      if (nowMs > v.resetAt) rateLimits.delete(k);
    }
    while (rateLimits.size > TURN_RATE_LIMIT_MAX_KEYS) {
      const oldestKey = rateLimits.keys().next().value;
      if (oldestKey === undefined) break;
      rateLimits.delete(oldestKey);
    }
  };

  const allowRate = (key: string): boolean => {
    const nowMs = nowFn();
    const existing = rateLimits.get(key);
    if (!existing || nowMs > existing.resetAt) {
      pruneRateLimits(nowMs);
      rateLimits.set(key, { count: 1, resetAt: nowMs + TURN_RATE_LIMIT_WINDOW_MS });
      return true;
    }
    if (existing.count >= TURN_RATE_LIMIT_MAX_REQUESTS) {
      return false;
    }
    existing.count += 1;
    return true;
  };

  return async (req: Request, res: Response): Promise<void> => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');

    if (!options.isAllowedOrigin(req)) {
      res.status(403).json({ error: 'Forbidden origin.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const flow = typeof body['flow'] === 'string' ? body['flow'].trim() : '';

    let rateKey = '';
    let customSubject = '';

    if (flow === 'call') {
      const user = await options.verifyFirebaseBearer(req);
      if (!user?.uid) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      rateKey = `call:${user.uid}`;
      customSubject = `call:${user.uid}`;
    } else if (flow === 'meeting') {
      const rawRoomId = typeof body['roomId'] === 'string' ? body['roomId'] : '';
      const roomId = normalizeMeetingRoomId(rawRoomId);
      const peerId = typeof body['peerId'] === 'string' ? body['peerId'].trim() : '';
      const peerToken = typeof body['peerToken'] === 'string' ? body['peerToken'].trim() : '';
      if (!roomId || !peerId || !peerToken) {
        res.status(400).json({ error: 'Missing meeting room verification parameters.' });
        return;
      }
      const verifiedPeer = options.meetingRoomStore.verifyPeer(roomId, peerId, peerToken);
      if (!verifiedPeer) {
        res.status(403).json({ error: 'Unauthorized meeting participant.' });
        return;
      }
      rateKey = `meet:${roomId}:${peerId}`;
      customSubject = `meet:${roomId}:${peerId}`;
    } else {
      res.status(400).json({ error: 'Invalid TURN credential flow.' });
      return;
    }

    if (!allowRate(rateKey)) {
      res.status(429).json({ error: 'Too many TURN credential requests. Please wait and retry.' });
      return;
    }

    const cfg = getConfig();
    if (!cfg.keyId || !cfg.apiToken) {
      sendStunFallback(res, 'unconfigured');
      return;
    }

    const cfUrl = `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(cfg.keyId)}/credentials/generate-ice-servers`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    timer.unref?.();

    try {
      const cfRes = await fetchImpl(cfUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ttl: TURN_TTL_SECONDS,
          customIdentifier: hashPseudonymousId(customSubject),
        }),
        signal: controller.signal,
      });

      if (!cfRes.ok) {
        sendStunFallback(res, 'upstream_error');
        return;
      }

      const data = (await cfRes.json()) as Record<string, unknown>;
      const validServers = sanitizeIceServerArray(data['iceServers']);
      if (!validServers) {
        sendStunFallback(res, 'upstream_error');
        return;
      }

      res.status(200).json({
        iceServers: validServers,
        turnAvailable: true,
      });
    } catch {
      sendStunFallback(res, 'upstream_error');
    } finally {
      clearTimeout(timer);
    }
  };
}
