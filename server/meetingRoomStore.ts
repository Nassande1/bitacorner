import crypto from 'node:crypto';

export const MEETING_ROOM_ID_RE = /^[a-z0-9][a-z0-9-]{7,47}$/;
export const MEETING_PEER_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
export const MEETING_MAX_PARTICIPANTS = 8;
export const MEETING_MAX_NAME_LEN = 40;
export const MEETING_MAX_TITLE_LEN = 60;
export const MEETING_MAX_CHAT_LEN = 500;
export const MEETING_MAX_CHAT_HISTORY = 80;
export const MEETING_MAX_SIGNAL_BYTES = 130_000;
export const MEETING_STALE_PEER_MS = 90_000;
export const MEETING_EMPTY_ROOM_TTL_MS = 10 * 60 * 1000;

export interface MeetingMediaState {
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
}

export interface MeetingParticipant {
  peerId: string;
  name: string;
  uid?: string;
  media: MeetingMediaState;
  joinedAtMs: number;
  lastSeenMs: number;
}

export interface MeetingChatMessage {
  id: string;
  peerId: string;
  name: string;
  text: string;
  createdAtMs: number;
}

export interface MeetingRoomSnapshot {
  roomId: string;
  title: string;
  participantCount: number;
  maxParticipants: number;
  participants: Array<{
    peerId: string;
    name: string;
    uid?: string;
    media: MeetingMediaState;
    joinedAtMs: number;
  }>;
  messages: MeetingChatMessage[];
}

export interface MeetingSignalEnvelope {
  fromPeerId: string;
  toPeerId: string;
  kind: 'offer' | 'answer' | 'ice';
  payload: unknown;
}

interface InternalParticipant extends MeetingParticipant {
  tokenHash: string;
}

interface InternalRoom {
  roomId: string;
  title: string;
  createdAtMs: number;
  lastActiveMs: number;
  participants: Map<string, InternalParticipant>;
  messages: MeetingChatMessage[];
  messageIds: Set<string>;
}

export function normalizeMeetingRoomId(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().toLowerCase();
  return MEETING_ROOM_ID_RE.test(clean) ? clean : null;
}

export function sanitizeMeetingName(raw: unknown, fallback = 'Guest'): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MEETING_MAX_NAME_LEN);
  return cleaned || fallback;
}

export function sanitizeMeetingTitle(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MEETING_MAX_TITLE_LEN);
}

export function sanitizeMeetingChatText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\r\n/g, '\n').trim().slice(0, MEETING_MAX_CHAT_LEN);
}

export function sanitizeMediaState(raw: unknown, prev?: MeetingMediaState): MeetingMediaState {
  const base: MeetingMediaState = prev ?? {
    audioEnabled: true,
    videoEnabled: true,
    screenSharing: false,
  };
  if (!raw || typeof raw !== 'object') return { ...base };
  const obj = raw as Record<string, unknown>;
  return {
    audioEnabled: typeof obj['audioEnabled'] === 'boolean' ? obj['audioEnabled'] : base.audioEnabled,
    videoEnabled: typeof obj['videoEnabled'] === 'boolean' ? obj['videoEnabled'] : base.videoEnabled,
    screenSharing: typeof obj['screenSharing'] === 'boolean' ? obj['screenSharing'] : base.screenSharing,
  };
}

export function isValidSignalEnvelope(raw: unknown): raw is {
  toPeerId: string;
  kind: 'offer' | 'answer' | 'ice';
  payload: unknown;
} {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  const toPeerId = obj['toPeerId'];
  const kind = obj['kind'];
  const payload = obj['payload'];
  if (typeof toPeerId !== 'string' || !MEETING_PEER_ID_RE.test(toPeerId)) return false;
  if (kind !== 'offer' && kind !== 'answer' && kind !== 'ice') return false;
  if (!payload || typeof payload !== 'object') return false;
  let serialized = '';
  try {
    serialized = JSON.stringify(payload);
  } catch {
    return false;
  }
  if (!serialized || serialized.length > MEETING_MAX_SIGNAL_BYTES) return false;
  if (kind === 'offer' || kind === 'answer') {
    const p = payload as Record<string, unknown>;
    return p['type'] === kind && typeof p['sdp'] === 'string' && p['sdp'].length > 0;
  }
  const ice = payload as Record<string, unknown>;
  return typeof ice['candidate'] === 'string';
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function safeTokenEqual(hashA: string, rawToken: string): boolean {
  if (!rawToken || typeof rawToken !== 'string') return false;
  const a = Buffer.from(hashA, 'hex');
  const b = Buffer.from(hashToken(rawToken), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export class MeetingRoomStore {
  private rooms = new Map<string, InternalRoom>();

  private getOrCreateRoom(roomId: string, nowMs: number, title?: string): InternalRoom {
    let room = this.rooms.get(roomId);
    if (!room) {
      room = {
        roomId,
        title: title || '',
        createdAtMs: nowMs,
        lastActiveMs: nowMs,
        participants: new Map(),
        messages: [],
        messageIds: new Set(),
      };
      this.rooms.set(roomId, room);
    } else {
      room.lastActiveMs = nowMs;
      if (title && !room.title) room.title = title;
    }
    return room;
  }

  public prune(nowMs = Date.now()): Array<{ roomId: string; peerId: string }> {
    const removed: Array<{ roomId: string; peerId: string }> = [];
    for (const [roomId, room] of this.rooms.entries()) {
      for (const [peerId, p] of room.participants.entries()) {
        if (nowMs - p.lastSeenMs > MEETING_STALE_PEER_MS) {
          room.participants.delete(peerId);
          removed.push({ roomId, peerId });
        }
      }
      if (room.participants.size === 0 && nowMs - room.lastActiveMs > MEETING_EMPTY_ROOM_TTL_MS) {
        this.rooms.delete(roomId);
      }
    }
    return removed;
  }

  public getRoomInfo(roomId: string, nowMs = Date.now()): {
    roomId: string;
    exists: boolean;
    title: string;
    participantCount: number;
    maxParticipants: number;
  } {
    this.prune(nowMs);
    const room = this.rooms.get(roomId);
    return {
      roomId,
      exists: Boolean(room),
      title: room?.title || '',
      participantCount: room?.participants.size ?? 0,
      maxParticipants: MEETING_MAX_PARTICIPANTS,
    };
  }

  public getSnapshot(roomId: string, nowMs = Date.now()): MeetingRoomSnapshot {
    this.prune(nowMs);
    const room = this.rooms.get(roomId);
    if (!room) {
      return {
        roomId,
        title: '',
        participantCount: 0,
        maxParticipants: MEETING_MAX_PARTICIPANTS,
        participants: [],
        messages: [],
      };
    }
    const participants = Array.from(room.participants.values()).map((p) => ({
      peerId: p.peerId,
      name: p.name,
      ...(p.uid ? { uid: p.uid } : {}),
      media: { ...p.media },
      joinedAtMs: p.joinedAtMs,
    }));
    return {
      roomId: room.roomId,
      title: room.title,
      participantCount: participants.length,
      maxParticipants: MEETING_MAX_PARTICIPANTS,
      participants,
      messages: room.messages.map((m) => ({ ...m })),
    };
  }

  public joinParticipant(params: {
    roomId: string;
    peerId?: string;
    peerToken?: string;
    name?: unknown;
    title?: unknown;
    uid?: string;
    media?: unknown;
    nowMs?: number;
  }):
    | {
        ok: true;
        peerId: string;
        peerToken: string;
        isNew: boolean;
        participant: MeetingParticipant;
        snapshot: MeetingRoomSnapshot;
      }
    | { ok: false; error: string; status: number } {
    const nowMs = params.nowMs ?? Date.now();
    this.prune(nowMs);
    const cleanTitle = sanitizeMeetingTitle(params.title);
    const room = this.getOrCreateRoom(params.roomId, nowMs, cleanTitle);

    const requestedPeerId =
      typeof params.peerId === 'string' && MEETING_PEER_ID_RE.test(params.peerId)
        ? params.peerId
        : '';

    if (requestedPeerId && room.participants.has(requestedPeerId)) {
      const existing = room.participants.get(requestedPeerId)!;
      if (!params.peerToken || !safeTokenEqual(existing.tokenHash, params.peerToken)) {
        return { ok: false, error: 'Invalid participant token', status: 403 };
      }
      existing.name = sanitizeMeetingName(params.name, existing.name);
      existing.media = sanitizeMediaState(params.media, existing.media);
      existing.lastSeenMs = nowMs;
      return {
        ok: true,
        peerId: existing.peerId,
        peerToken: params.peerToken,
        isNew: false,
        participant: {
          peerId: existing.peerId,
          name: existing.name,
          ...(existing.uid ? { uid: existing.uid } : {}),
          media: { ...existing.media },
          joinedAtMs: existing.joinedAtMs,
          lastSeenMs: existing.lastSeenMs,
        },
        snapshot: this.getSnapshot(params.roomId, nowMs),
      };
    }

    if (room.participants.size >= MEETING_MAX_PARTICIPANTS) {
      return { ok: false, error: `Room is full (max ${MEETING_MAX_PARTICIPANTS} participants)`, status: 409 };
    }

    const peerId = requestedPeerId || `p_${crypto.randomBytes(8).toString('hex')}`;
    const peerToken = crypto.randomBytes(24).toString('hex');
    const cleanName = sanitizeMeetingName(params.name, `Guest ${room.participants.size + 1}`);
    const media = sanitizeMediaState(params.media);

    const record: InternalParticipant = {
      peerId,
      name: cleanName,
      ...(params.uid ? { uid: params.uid } : {}),
      media,
      joinedAtMs: nowMs,
      lastSeenMs: nowMs,
      tokenHash: hashToken(peerToken),
    };
    room.participants.set(peerId, record);

    return {
      ok: true,
      peerId,
      peerToken,
      isNew: true,
      participant: {
        peerId: record.peerId,
        name: record.name,
        ...(record.uid ? { uid: record.uid } : {}),
        media: { ...record.media },
        joinedAtMs: record.joinedAtMs,
        lastSeenMs: record.lastSeenMs,
      },
      snapshot: this.getSnapshot(params.roomId, nowMs),
    };
  }

  public verifyPeer(roomId: string, peerId: string, peerToken: string, nowMs = Date.now()): InternalParticipant | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    const p = room.participants.get(peerId);
    if (!p) return null;
    if (!safeTokenEqual(p.tokenHash, peerToken)) return null;
    p.lastSeenMs = nowMs;
    room.lastActiveMs = nowMs;
    return p;
  }

  public updateMedia(
    roomId: string,
    peerId: string,
    peerToken: string,
    mediaRaw: unknown,
    nowMs = Date.now()
  ): MeetingMediaState | null {
    const p = this.verifyPeer(roomId, peerId, peerToken, nowMs);
    if (!p) return null;
    p.media = sanitizeMediaState(mediaRaw, p.media);
    return { ...p.media };
  }

  public addChatMessage(params: {
    roomId: string;
    peerId: string;
    peerToken: string;
    text: unknown;
    messageId?: string;
    nowMs?: number;
  }): { message: MeetingChatMessage; duplicate: boolean } | null {
    const nowMs = params.nowMs ?? Date.now();
    const p = this.verifyPeer(params.roomId, params.peerId, params.peerToken, nowMs);
    if (!p) return null;
    const cleanText = sanitizeMeetingChatText(params.text);
    if (!cleanText) return null;

    const room = this.rooms.get(params.roomId)!;
    const id =
      typeof params.messageId === 'string' && MEETING_PEER_ID_RE.test(params.messageId)
        ? params.messageId
        : `m_${crypto.randomBytes(6).toString('hex')}`;

    if (room.messageIds.has(id)) {
      const existing = room.messages.find((m) => m.id === id);
      if (existing) return { message: { ...existing }, duplicate: true };
    }

    const msg: MeetingChatMessage = {
      id,
      peerId: p.peerId,
      name: p.name,
      text: cleanText,
      createdAtMs: nowMs,
    };
    room.messages.push(msg);
    room.messageIds.add(id);
    if (room.messages.length > MEETING_MAX_CHAT_HISTORY) {
      const dropped = room.messages.shift();
      if (dropped) room.messageIds.delete(dropped.id);
    }
    return { message: { ...msg }, duplicate: false };
  }

  public leaveParticipant(
    roomId: string,
    peerId: string,
    peerToken?: string,
    nowMs = Date.now()
  ): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    const existing = room.participants.get(peerId);
    if (!existing) return false;
    if (!peerToken || typeof peerToken !== 'string' || !safeTokenEqual(existing.tokenHash, peerToken)) {
      return false;
    }
    room.participants.delete(peerId);
    room.lastActiveMs = nowMs;
    return true;
  }

  public hasPeer(roomId: string, peerId: string): boolean {
    return Boolean(this.rooms.get(roomId)?.participants.has(peerId));
  }
}
