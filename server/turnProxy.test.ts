import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { MeetingRoomStore } from './meetingRoomStore.ts';
import {
  DEFAULT_STUN_ICE_SERVERS,
  createTurnCredentialsRouter,
  isValidIceServerArray,
  sanitizeIceServerArray,
} from './turnProxy.ts';

test('sanitizeIceServerArray validates URL schemes, credentials, and bounds', () => {
  assert.equal(isValidIceServerArray(null), false);
  assert.equal(isValidIceServerArray([]), false);
  assert.equal(isValidIceServerArray([{ urls: '' }]), false);
  assert.equal(isValidIceServerArray([{ urls: 'https://bad.example.com' }]), false);
  assert.equal(isValidIceServerArray([{ urls: 'javascript:alert(1)' }]), false);
  assert.equal(isValidIceServerArray([{ urls: 'stun:stun.example.com:3478' }]), true);
  assert.equal(
    isValidIceServerArray([
      {
        urls: ['turn:relay.example.com:3478', 'turns:relay.example.com:5349'],
        username: 'tmp-user',
        credential: 'tmp-cred',
      },
    ]),
    true
  );
  const cleaned = sanitizeIceServerArray([
    {
      urls: 'turn:relay.example.com:3478',
      username: 'u',
      credential: 'c',
      extraField: 'strip-me',
    },
  ]);
  assert.deepEqual(cleaned, [
    { urls: 'turn:relay.example.com:3478', username: 'u', credential: 'c' },
  ]);
});

test('turnProxy enforces origin, auth, room verification, fallback, pseudonymous customIdentifier, and rate limits', async () => {
  const store = new MeetingRoomStore();
  const roomId = 'proxy-test-room-1';
  const peer = store.joinParticipant({ roomId, name: 'Guest Name' });
  assert.equal(peer.ok, true);
  if (!peer.ok) return;

  let currentCfg: { keyId?: string; apiToken?: string } = {};
  const captured: {
    body: Record<string, unknown> | null;
    url: string;
    auth: string;
  } = { body: null, url: '', auth: '' };
  let mockFetchMode: 'ok' | 'http_error' | 'bad_payload' | 'timeout' = 'ok';

  const mockFetch: typeof fetch = async (url, init) => {
    captured.url = String(url);
    const headers = (init?.headers ?? {}) as Record<string, string>;
    captured.auth = headers['Authorization'] || '';
    captured.body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null;

    if (mockFetchMode === 'timeout') {
      await new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
      });
    }
    if (mockFetchMode === 'http_error') {
      return new Response(JSON.stringify({ error: 'secret upstream detail' }), { status: 500 });
    }
    if (mockFetchMode === 'bad_payload') {
      return new Response(JSON.stringify({ iceServers: [{ urls: 'https://invalid.example' }] }), {
        status: 200,
      });
    }
    return new Response(
      JSON.stringify({
        iceServers: [
          {
            urls: ['stun:stun.cloudflare.com:3478', 'turn:turn.cloudflare.com:3478?transport=udp'],
            username: 'cf-temp-user',
            credential: 'cf-temp-cred',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const app = express();
  app.use(express.json());
  app.post(
    '/api/turn/credentials',
    createTurnCredentialsRouter({
      meetingRoomStore: store,
      verifyFirebaseBearer: async (req) =>
        req.headers.authorization === 'Bearer valid-call-token' ? { uid: 'uid-alice-synthetic' } : null,
      isAllowedOrigin: (req) => req.headers.origin !== 'https://evil.example',
      getConfig: () => currentCfg,
      fetchImpl: mockFetch,
      timeoutMs: 80,
    })
  );

  const server = await new Promise<http.Server>((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Disallowed origin -> 403
    let r = await fetch(`${baseUrl}/api/turn/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ flow: 'call' }),
    });
    assert.equal(r.status, 403);
    assert.equal(r.headers.get('cache-control'), 'no-store');

    // 2. Unauthenticated call -> 401
    r = await fetch(`${baseUrl}/api/turn/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flow: 'call' }),
    });
    assert.equal(r.status, 401);

    // 3. Invalid meeting params -> 400 and bad token -> 403
    r = await fetch(`${baseUrl}/api/turn/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flow: 'meeting', roomId }),
    });
    assert.equal(r.status, 400);

    r = await fetch(`${baseUrl}/api/turn/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        flow: 'meeting',
        roomId,
        peerId: peer.peerId,
        peerToken: 'wrong-token',
      }),
    });
    assert.equal(r.status, 403);

    // 4. Missing Cloudflare config returns explicit STUN-only fallback (no crash, no fake TURN)
    r = await fetch(`${baseUrl}/api/turn/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-call-token' },
      body: JSON.stringify({ flow: 'call' }),
    });
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    let json = (await r.json()) as {
      iceServers: RTCIceServer[];
      turnAvailable: boolean;
      reason?: string;
    };
    assert.equal(json.turnAvailable, false);
    assert.equal(json.reason, 'unconfigured');
    assert.deepEqual(json.iceServers, DEFAULT_STUN_ICE_SERVERS);

    // 5. Configured mocked Cloudflare success for guest meeting (no Firebase token!)
    currentCfg = { keyId: 'synthetic-key-id', apiToken: 'synthetic-api-token' };
    mockFetchMode = 'ok';
    r = await fetch(`${baseUrl}/api/turn/credentials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        flow: 'meeting',
        roomId,
        peerId: peer.peerId,
        peerToken: peer.peerToken,
      }),
    });
    assert.equal(r.status, 200);
    json = (await r.json()) as { iceServers: RTCIceServer[]; turnAvailable: boolean };
    assert.equal(json.turnAvailable, true);
    assert.equal(
      captured.url,
      'https://rtc.live.cloudflare.com/v1/turn/keys/synthetic-key-id/credentials/generate-ice-servers'
    );
    assert.equal(captured.auth, 'Bearer synthetic-api-token');
    assert.equal(captured.body?.ttl, 3600);
    const customId = String(captured.body?.customIdentifier || '');
    assert.match(customId, /^[0-9a-f]{32}$/);
    assert.equal(customId.includes(peer.peerId), false);
    assert.equal(customId.includes('Guest'), false);
    assert.equal(JSON.stringify(json).includes('synthetic-api-token'), false);

    // 6. Upstream HTTP error, bad payload, and timeout fall back cleanly to STUN-only
    for (const mode of ['http_error', 'bad_payload', 'timeout'] as const) {
      mockFetchMode = mode;
      r = await fetch(`${baseUrl}/api/turn/credentials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-call-token' },
        body: JSON.stringify({ flow: 'call' }),
      });
      assert.equal(r.status, 200);
      json = (await r.json()) as {
        iceServers: RTCIceServer[];
        turnAvailable: boolean;
        reason?: string;
      };
      assert.equal(json.turnAvailable, false);
      assert.equal(json.reason, 'upstream_error');
      assert.deepEqual(json.iceServers, DEFAULT_STUN_ICE_SERVERS);
    }

    // 7. Rate limit trips at >15 requests for the same verified Firebase UID
    mockFetchMode = 'ok';
    let lastStatus = 200;
    for (let i = 0; i < 15; i++) {
      r = await fetch(`${baseUrl}/api/turn/credentials`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-call-token' },
        body: JSON.stringify({ flow: 'call' }),
      });
      lastStatus = r.status;
    }
    assert.equal(lastStatus, 429);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
