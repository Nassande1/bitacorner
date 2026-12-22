import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import {
  MEETING_EMPTY_ROOM_TTL_MS,
  MEETING_MAX_PARTICIPANTS,
  MEETING_STALE_PEER_MS,
  MeetingRoomStore,
  isValidSignalEnvelope,
  normalizeMeetingRoomId,
  sanitizeMediaState,
  sanitizeMeetingChatText,
  sanitizeMeetingName,
  sanitizeMeetingTitle,
} from './meetingRoomStore.ts';

test('meetingRoomStore helpers normalize IDs, sanitize fields, and validate signal envelopes', () => {
  assert.equal(normalizeMeetingRoomId('  Team-Room-123  '), 'team-room-123');
  assert.equal(normalizeMeetingRoomId('bad'), null);
  assert.equal(normalizeMeetingRoomId('has spaces here'), null);

  assert.equal(sanitizeMeetingName('  Alice\n\tSmith  '), 'Alice Smith');
  assert.equal(sanitizeMeetingName('   ', 'Guest 1'), 'Guest 1');
  assert.equal(sanitizeMeetingTitle('  Sprint\tReview  '), 'Sprint Review');
  assert.equal(sanitizeMeetingChatText('  hi\r\nthere  '), 'hi\nthere');

  assert.deepEqual(sanitizeMediaState({ audioEnabled: false }), {
    audioEnabled: false,
    videoEnabled: true,
    screenSharing: false,
  });

  assert.equal(
    isValidSignalEnvelope({
      toPeerId: 'p_12345678',
      kind: 'offer',
      payload: { type: 'offer', sdp: 'v=0...' },
    }),
    true
  );
  assert.equal(
    isValidSignalEnvelope({
      toPeerId: 'p_12345678',
      kind: 'answer',
      payload: { type: 'offer', sdp: 'mismatch' },
    }),
    false
  );
  assert.equal(
    isValidSignalEnvelope({
      toPeerId: 'p_12345678',
      kind: 'ice',
      payload: { candidate: 'candidate:1 1 udp ...' },
    }),
    true
  );
  assert.equal(
    isValidSignalEnvelope({
      toPeerId: 'bad',
      kind: 'ice',
      payload: { candidate: '' },
    }),
    false
  );
});

test('MeetingRoomStore enforces participant cap and idempotent chat history', () => {
  const store = new MeetingRoomStore();
  const roomId = 'cap-chat-room-1';
  let firstPeer: { peerId: string; peerToken: string } | null = null;

  for (let i = 0; i < MEETING_MAX_PARTICIPANTS; i++) {
    const res = store.joinParticipant({ roomId, name: `Member ${i + 1}` });
    assert.equal(res.ok, true);
    if (res.ok && !firstPeer) {
      firstPeer = { peerId: res.peerId, peerToken: res.peerToken };
    }
  }

  const overflow = store.joinParticipant({ roomId, name: 'Overflow User' });
  assert.equal(overflow.ok, false);
  if (!overflow.ok) assert.equal(overflow.status, 409);

  assert.ok(firstPeer);
  const m1 = store.addChatMessage({
    roomId,
    peerId: firstPeer.peerId,
    peerToken: firstPeer.peerToken,
    text: 'Hello room!',
    messageId: 'msg_unique_1',
  });
  const m2 = store.addChatMessage({
    roomId,
    peerId: firstPeer.peerId,
    peerToken: firstPeer.peerToken,
    text: 'Hello room!',
    messageId: 'msg_unique_1',
  });
  assert.equal(m1?.duplicate, false);
  assert.equal(m2?.duplicate, true);
  assert.equal(store.getSnapshot(roomId).messages.length, 1);
});

test('MeetingRoomStore leaveParticipant strictly rejects undefined, empty, and wrong tokens', () => {
  const store = new MeetingRoomStore();
  const roomId = 'secure-leave-room';

  const j1 = store.joinParticipant({ roomId, name: 'Alice' });
  assert.equal(j1.ok, true);
  if (!j1.ok) return;

  assert.equal(store.leaveParticipant(roomId, j1.peerId, undefined), false);
  assert.equal(store.hasPeer(roomId, j1.peerId), true);

  assert.equal(store.leaveParticipant(roomId, j1.peerId, ''), false);
  assert.equal(store.hasPeer(roomId, j1.peerId), true);

  assert.equal(store.leaveParticipant(roomId, j1.peerId, 'wrong-token-value'), false);
  assert.equal(store.hasPeer(roomId, j1.peerId), true);

  assert.equal(store.leaveParticipant(roomId, j1.peerId, j1.peerToken), true);
  assert.equal(store.hasPeer(roomId, j1.peerId), false);
});

test('MeetingRoomStore stale peer pruning and empty room expiry respect timestamps', () => {
  const store = new MeetingRoomStore();
  const roomId = 'testroom-stale-2';

  const j1 = store.joinParticipant({ roomId, name: 'Bob', nowMs: 1000 });
  assert.equal(j1.ok, true);
  if (!j1.ok) return;

  // Before MEETING_STALE_PEER_MS (90s), peer remains
  assert.equal(store.prune(1000 + MEETING_STALE_PEER_MS - 1000).length, 0);
  assert.equal(store.hasPeer(roomId, j1.peerId), true);

  // After MEETING_STALE_PEER_MS, peer is removed
  const removed = store.prune(1000 + MEETING_STALE_PEER_MS + 1);
  assert.equal(removed.length, 1);
  assert.equal(removed[0].peerId, j1.peerId);
  assert.equal(store.hasPeer(roomId, j1.peerId), false);

  // After empty room TTL, room record is pruned completely
  store.prune(1000 + MEETING_EMPTY_ROOM_TTL_MS + 10);
  assert.equal(store.getRoomInfo(roomId, 1000 + MEETING_EMPTY_ROOM_TTL_MS + 10).exists, false);
});

test('HTTP meeting route semantics: unauthorized leave has no side effects, SSE close preserves peer, replacement stream is race-safe', async () => {
  const store = new MeetingRoomStore();
  const streams = new Map<string, Map<string, express.Response>>();
  const broadcasts: Array<{ roomId: string; event: string; payload: unknown }> = [];

  const broadcast = (roomId: string, event: string, payload: unknown) => {
    broadcasts.push({ roomId, event, payload });
    const roomStreams = streams.get(roomId);
    if (!roomStreams) return;
    for (const res of roomStreams.values()) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
    }
  };

  const app = express();
  app.use(express.json());

  app.get('/api/meetings/:roomId/snapshot', (req, res) => {
    const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''));
    const peerId = String(req.query.peerId || '');
    const token = String(req.query.token || '');
    if (!roomId || !peerId || !token) {
      res.status(400).json({ error: 'Missing params' });
      return;
    }
    if (!store.verifyPeer(roomId, peerId, token)) {
      res.status(403).json({ error: 'Unauthorized meeting snapshot' });
      return;
    }
    res.json({ ok: true, snapshot: store.getSnapshot(roomId) });
  });

  app.get('/api/meetings/:roomId/events', (req, res) => {
    const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''))!;
    const peerId = String(req.query.peerId || '');
    const token = String(req.query.token || '');
    if (!store.verifyPeer(roomId, peerId, token)) {
      res.status(403).json({ error: 'Unauthorized meeting stream' });
      return;
    }
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.flushHeaders?.();
    let roomMap = streams.get(roomId);
    if (!roomMap) {
      roomMap = new Map();
      streams.set(roomId, roomMap);
    }
    const prev = roomMap.get(peerId);
    if (prev && prev !== res) prev.end();
    roomMap.set(peerId, res);
    res.write(`event: init\ndata: ${JSON.stringify(store.getSnapshot(roomId))}\n\n`);
    req.on('close', () => {
      const cur = streams.get(roomId);
      if (cur && cur.get(peerId) === res) {
        cur.delete(peerId);
        if (cur.size === 0) streams.delete(roomId);
      }
    });
  });

  app.post('/api/meetings/:roomId/leave', (req, res) => {
    const roomId = normalizeMeetingRoomId(String(req.params.roomId || ''))!;
    const peerId = typeof req.body?.peerId === 'string' ? req.body.peerId : '';
    const peerToken = typeof req.body?.peerToken === 'string' ? req.body.peerToken : undefined;
    if (!store.leaveParticipant(roomId, peerId, peerToken)) {
      res.status(403).json({ error: 'Unauthorized leave request' });
      return;
    }
    const cur = streams.get(roomId);
    if (cur?.has(peerId)) {
      cur.get(peerId)?.end();
      cur.delete(peerId);
      if (cur.size === 0) streams.delete(roomId);
    }
    broadcast(roomId, 'peer:left', { peerId });
    res.json({ ok: true });
  });

  const server = await new Promise<http.Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  const roomId = 'route-sidefx-room';

  try {
    const peer = store.joinParticipant({ roomId, name: 'Host' });
    assert.equal(peer.ok, true);
    if (!peer.ok) return;

    // Open first SSE stream
    const req1 = http.get(`${baseUrl}/api/meetings/${roomId}/events?peerId=${peer.peerId}&token=${peer.peerToken}`);
    await new Promise<void>((resolve) => req1.on('response', () => resolve()));

    // Unauthorized leave: missing, empty, wrong token
    for (const badBody of [{ peerId: peer.peerId }, { peerId: peer.peerId, peerToken: '' }, { peerId: peer.peerId, peerToken: 'wrong' }]) {
      const r = await fetch(`${baseUrl}/api/meetings/${roomId}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(badBody),
      });
      assert.equal(r.status, 403);
      assert.equal(store.hasPeer(roomId, peer.peerId), true);
      assert.equal(streams.get(roomId)?.has(peer.peerId), true);
      assert.equal(broadcasts.filter((b) => b.event === 'peer:left').length, 0);
    }

    // Open replacement SSE stream; closing req1 must NOT remove peer or delete replacement stream
    const req2 = http.get(`${baseUrl}/api/meetings/${roomId}/events?peerId=${peer.peerId}&token=${peer.peerToken}`);
    await new Promise<void>((resolve) => req2.on('response', () => resolve()));
    req1.destroy();
    await new Promise((r) => setTimeout(r, 40));

    assert.equal(store.hasPeer(roomId, peer.peerId), true);
    assert.equal(streams.get(roomId)?.has(peer.peerId), true);

    // Authenticated snapshot returns 200; wrong token returns 403
    const badSnap = await fetch(`${baseUrl}/api/meetings/${roomId}/snapshot?peerId=${peer.peerId}&token=bad`);
    assert.equal(badSnap.status, 403);
    const okSnap = await fetch(`${baseUrl}/api/meetings/${roomId}/snapshot?peerId=${peer.peerId}&token=${peer.peerToken}`);
    assert.equal(okSnap.status, 200);
    const snapJson = (await okSnap.json()) as { snapshot: { participantCount: number } };
    assert.equal(snapJson.snapshot.participantCount, 1);

    // Closing replacement stream temporarily preserves peer for reconnect
    req2.destroy();
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(store.hasPeer(roomId, peer.peerId), true);
    assert.equal(streams.get(roomId)?.has(peer.peerId) ?? false, false);

    // Authorized leave removes peer and broadcasts peer:left
    const goodLeave = await fetch(`${baseUrl}/api/meetings/${roomId}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ peerId: peer.peerId, peerToken: peer.peerToken }),
    });
    assert.equal(goodLeave.status, 200);
    assert.equal(store.hasPeer(roomId, peer.peerId), false);
    assert.equal(broadcasts.filter((b) => b.event === 'peer:left').length, 1);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
