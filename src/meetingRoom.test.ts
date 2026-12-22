import test from 'node:test';
import assert from 'node:assert/strict';
import { MeetingRoomManager } from './meetingRoom.ts';

class MockTrack {
  public kind: 'audio' | 'video';
  public enabled = true;
  public readyState = 'live';
  public stopped = false;
  constructor(kind: 'audio' | 'video') {
    this.kind = kind;
  }
  stop() {
    this.stopped = true;
    this.readyState = 'ended';
  }
  addEventListener() {}
}

class MockMediaStream {
  private tracks: MockTrack[];
  constructor(tracks: MockTrack[] = []) {
    this.tracks = [...tracks];
  }
  getTracks() {
    return [...this.tracks];
  }
  getAudioTracks() {
    return this.tracks.filter((t) => t.kind === 'audio');
  }
  getVideoTracks() {
    return this.tracks.filter((t) => t.kind === 'video');
  }
  addTrack(t: MockTrack) {
    this.tracks.push(t);
  }
  removeTrack(t: MockTrack) {
    this.tracks = this.tracks.filter((x) => x !== t);
  }
}

class MockRTCPeerConnection {
  public static instances: MockRTCPeerConnection[] = [];
  public signalingState: 'stable' | 'have-local-offer' | 'have-remote-offer' | 'closed' = 'stable';
  public connectionState: 'new' | 'connecting' | 'connected' | 'disconnected' | 'failed' | 'closed' = 'new';
  public localDescription: { type: string; sdp?: string } | null = null;
  public remoteDescription: { type: string; sdp?: string } | null = null;
  public senders: Array<{ track: MockTrack | null; replaceTrack: (t: MockTrack | null) => Promise<void> }> = [];
  public addedTracks: MockTrack[] = [];
  public offerCalls: Array<{ iceRestart?: boolean } | undefined> = [];
  public setLocalCalls: Array<{ type: string; sdp?: string }> = [];
  public closed = false;
  private listeners = new Map<string, Array<(ev: unknown) => void>>();

  constructor(_cfg?: unknown) {
    MockRTCPeerConnection.instances.push(this);
  }

  addEventListener(name: string, fn: (ev: unknown) => void) {
    const arr = this.listeners.get(name) || [];
    arr.push(fn);
    this.listeners.set(name, arr);
  }

  emit(name: string, ev: unknown = {}) {
    for (const fn of this.listeners.get(name) || []) fn(ev);
  }

  addTrack(track: MockTrack, _stream?: unknown) {
    this.addedTracks.push(track);
    const sender: { track: MockTrack | null; replaceTrack: (next: MockTrack | null) => Promise<void> } = {
      track,
      replaceTrack: async (next: MockTrack | null) => {
        sender.track = next;
      },
    };
    this.senders.push(sender);
    return sender;
  }

  getSenders() {
    return [...this.senders];
  }

  async createOffer(options?: { iceRestart?: boolean }) {
    this.offerCalls.push(options);
    return { type: 'offer', sdp: options?.iceRestart ? 'sdp-ice-restart' : 'sdp-offer' };
  }

  async createAnswer() {
    return { type: 'answer', sdp: 'sdp-answer' };
  }

  async setLocalDescription(desc: { type: string; sdp?: string }) {
    this.setLocalCalls.push(desc);
    if (desc.type === 'rollback') {
      this.localDescription = null;
      this.signalingState = 'stable';
      return;
    }
    this.localDescription = desc;
    this.signalingState = desc.type === 'offer' ? 'have-local-offer' : 'stable';
  }

  async setRemoteDescription(desc: { type: string; sdp?: string }) {
    this.remoteDescription = desc;
    this.signalingState = desc.type === 'offer' ? 'have-remote-offer' : 'stable';
  }

  async addIceCandidate(_c: unknown) {}

  close() {
    this.closed = true;
    this.signalingState = 'closed';
    this.connectionState = 'closed';
  }
}

class MockEventSource {
  public static instances: MockEventSource[] = [];
  public url: string;
  public readyState = 1; // OPEN
  public closed = false;
  public onopen: (() => void) | null = null;
  public onerror: (() => void) | null = null;
  private listeners = new Map<string, Array<(ev: { data: string }) => void>>();

  constructor(url: string) {
    this.url = url;
    MockEventSource.instances.push(this);
  }

  addEventListener(name: string, fn: (ev: { data: string }) => void) {
    const arr = this.listeners.get(name) || [];
    arr.push(fn);
    this.listeners.set(name, arr);
  }

  dispatch(name: string, data: unknown) {
    for (const fn of this.listeners.get(name) || []) {
      fn({ data: JSON.stringify(data) });
    }
  }

  close() {
    this.closed = true;
    this.readyState = 2; // CLOSED
  }
}

class FakeElement {
  public id = '';
  public className = '';
  public innerHTML = '';
  public textContent = '';
  public value = '';
  public hidden = false;
  public disabled = false;
  public srcObject: unknown = null;
  public scrollTop = 0;
  public scrollHeight = 0;
  public style: Record<string, string> = {};
  public dataset: Record<string, string> = {};
  public classList = {
    toggle: () => {},
  };
  setAttribute() {}
  addEventListener() {}
  appendChild() {}
  focus() {}
  remove() {}
  play() {
    return Promise.resolve();
  }
}

interface EnvHandle {
  toasts: string[];
  fetchCalls: Array<{ url: string; method: string; body: Record<string, unknown> | null }>;
  restore: () => void;
  setFetchHandler: (fn: (url: string, init?: RequestInit) => Promise<Response>) => void;
  setMediaHandler: (fn: (constraints: unknown) => Promise<MockMediaStream>) => void;
}

function installMockBrowser(): EnvHandle {
  MockRTCPeerConnection.instances = [];
  MockEventSource.instances = [];

  const prev = {
    fetch: globalThis.fetch,
    EventSource: (globalThis as Record<string, unknown>).EventSource,
    RTCPeerConnection: (globalThis as Record<string, unknown>).RTCPeerConnection,
    RTCSessionDescription: (globalThis as Record<string, unknown>).RTCSessionDescription,
    RTCIceCandidate: (globalThis as Record<string, unknown>).RTCIceCandidate,
    MediaStream: (globalThis as Record<string, unknown>).MediaStream,
    window: (globalThis as Record<string, unknown>).window,
    document: (globalThis as Record<string, unknown>).document,
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'),
  };

  const toasts: string[] = [];
  const fetchCalls: Array<{ url: string; method: string; body: Record<string, unknown> | null }> = [];
  let fetchHandler: (url: string, init?: RequestInit) => Promise<Response> = async () =>
    new Response(JSON.stringify({ ok: true }), { status: 200 });
  let mediaHandler: (constraints: unknown) => Promise<MockMediaStream> = async () =>
    new MockMediaStream();

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method || 'GET';
    let body: Record<string, unknown> | null = null;
    if (typeof init?.body === 'string') {
      try {
        body = JSON.parse(init.body) as Record<string, unknown>;
      } catch {
        body = null;
      }
    }
    fetchCalls.push({ url, method, body });
    return fetchHandler(url, init);
  }) as typeof fetch;

  const g = globalThis as Record<string, unknown>;
  g.EventSource = MockEventSource;
  g.RTCPeerConnection = MockRTCPeerConnection;
  g.RTCSessionDescription = class {
    type: string;
    sdp?: string;
    constructor(init: { type: string; sdp?: string }) {
      this.type = init.type;
      this.sdp = init.sdp;
    }
  };
  g.RTCIceCandidate = class {
    constructor(public init: unknown) {}
  };
  g.MediaStream = MockMediaStream;

  const bodyEl = new FakeElement();
  const overlayEl = new FakeElement();
  g.document = {
    body: bodyEl,
    createElement: () => overlayEl,
    getElementById: () => null,
  };
  g.window = {
    location: { origin: 'https://bitacorn.cfd' },
    localStorage: { getItem: () => null, setItem: () => {} },
    addEventListener: () => {},
    removeEventListener: () => {},
    setInterval: globalThis.setInterval.bind(globalThis),
    clearInterval: globalThis.clearInterval.bind(globalThis),
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      mediaDevices: {
        getUserMedia: (c: unknown) => mediaHandler(c),
      },
    },
  });

  return {
    toasts,
    fetchCalls,
    setFetchHandler: (fn) => {
      fetchHandler = fn;
    },
    setMediaHandler: (fn) => {
      mediaHandler = fn;
    },
    restore: () => {
      globalThis.fetch = prev.fetch;
      g.EventSource = prev.EventSource;
      g.RTCPeerConnection = prev.RTCPeerConnection;
      g.RTCSessionDescription = prev.RTCSessionDescription;
      g.RTCIceCandidate = prev.RTCIceCandidate;
      g.MediaStream = prev.MediaStream;
      g.window = prev.window;
      g.document = prev.document;
      if (prev.navigator) {
        Object.defineProperty(globalThis, 'navigator', prev.navigator);
      }
    },
  };
}

function makeManager(toasts: string[]) {
  const manager = new MeetingRoomManager({
    getDefaultName: () => 'Alice',
    getDefaultUid: () => 'uid_alice',
    copyText: async () => true,
    onToast: (m) => toasts.push(m),
  });
  const internals = manager as unknown as {
    signalRetryDelayMs: number;
    disconnectGraceMs: number;
    localAudioEnabled: boolean;
    localVideoEnabled: boolean;
    toggleMic: () => Promise<void>;
    reconcileFromServer: (sym: symbol, reconnectStream: boolean) => Promise<void>;
    activeEsSymbol: symbol;
    peers: Map<string, { pc: MockRTCPeerConnection | null; needsOfferRecovery: boolean; name: string }>;
    messages: Array<{ id: string; text: string }>;
    peerId: string;
    peerToken: string;
    roomId: string;
  };
  internals.signalRetryDelayMs = 0;
  internals.disconnectGraceMs = 30;
  return { manager, internals };
}

async function flushMicrotasks(ticks = 6) {
  for (let i = 0; i < ticks; i++) {
    await new Promise((r) => setTimeout(r, 5));
  }
}

test('undelivered signal surfaces failure toast, rolls back offer, and marks recovery', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  try {
    env.setFetchHandler(async (url) => {
      if (url.endsWith('/info')) {
        return new Response(JSON.stringify({ title: 'Demo', participantCount: 1 }), { status: 200 });
      }
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_aaaa1111',
            peerToken: 'tok_alice',
            snapshot: {
              roomId: 'room-signal-test',
              title: 'Demo',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/signal')) {
        return new Response(JSON.stringify({ ok: true, delivered: false }), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    await manager.open('room-signal-test', { autoJoin: true });
    const es = MockEventSource.instances[0];
    assert.ok(es);

    // Emit init so Alice (lexicographically smaller) initiates offer to Bob
    es.dispatch('init', {
      roomId: 'room-signal-test',
      title: 'Demo',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    const pc = MockRTCPeerConnection.instances[0];
    assert.ok(pc);
    // Offer signal was retried twice and rolled back cleanly on undelivered
    assert.equal(env.fetchCalls.filter((c) => c.url.endsWith('/signal')).length, 2);
    assert.equal(pc.signalingState, 'stable');
    assert.equal(pc.setLocalCalls.some((c) => c.type === 'rollback'), true);
    assert.equal(internals.peers.get('p_zzzz9999')?.needsOfferRecovery, true);
    assert.equal(env.toasts.some((t) => /signal \(offer\) failed/i.test(t)), true);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('SSE reconciliation syncs snapshot additions/removals/chat and guards stale replaced EventSource', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  try {
    env.setFetchHandler(async (url) => {
      if (url.endsWith('/info')) {
        return new Response(JSON.stringify({ title: 'Sync Room', participantCount: 1 }), { status: 200 });
      }
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_aaaa1111',
            peerToken: 'tok_alice',
            snapshot: {
              roomId: 'room-sync-test',
              title: 'Sync Room',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_bbbb2222', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes('/snapshot?')) {
        return new Response(
          JSON.stringify({
            ok: true,
            snapshot: {
              roomId: 'room-sync-test',
              title: 'Sync Room',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
                // Bob left while SSE was down, Carol joined and sent a chat message
                { peerId: 'p_cccc3333', name: 'Carol', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 3 },
              ],
              messages: [{ id: 'msg_reconciled', peerId: 'p_cccc3333', name: 'Carol', text: 'Missed hello!', createdAtMs: 100 }],
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
    });

    await manager.open('room-sync-test', { autoJoin: true });
    const oldEs = MockEventSource.instances[0];
    const oldSym = internals.activeEsSymbol;
    assert.ok(oldEs);

    oldEs.dispatch('init', {
      roomId: 'room-sync-test',
      title: 'Sync Room',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_bbbb2222', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();
    const bobPc = internals.peers.get('p_bbbb2222')?.pc;
    assert.ok(bobPc);

    // Simulate closed EventSource triggering reconciliation + replacement stream
    oldEs.readyState = 2;
    await internals.reconcileFromServer(oldSym, true);
    await flushMicrotasks();

    assert.equal(bobPc.closed, true);
    assert.equal(internals.peers.has('p_bbbb2222'), false);
    assert.equal(internals.peers.has('p_cccc3333'), true);
    assert.equal(internals.messages.some((m) => m.id === 'msg_reconciled'), true);
    assert.equal(MockEventSource.instances.length, 2);
    const newEs = MockEventSource.instances[1];
    assert.notEqual(newEs, oldEs);

    // Old EventSource trying to emit peer:joined or peer:left MUST be ignored
    oldEs.dispatch('peer:left', { peerId: 'p_cccc3333' });
    oldEs.dispatch('peer:joined', {
      peer: { peerId: 'p_ghost999', name: 'Ghost', media: { audioEnabled: true, videoEnabled: true, screenSharing: false } },
    });
    await flushMicrotasks();
    assert.equal(internals.peers.has('p_cccc3333'), true);
    assert.equal(internals.peers.has('p_ghost999'), false);
    assert.equal(newEs.closed, false);

    // Explicit leave sends authenticated token and closes active resources
    await manager.leave();
    const leaveCall = env.fetchCalls.find((c) => c.url.endsWith('/leave'));
    assert.ok(leaveCall);
    assert.equal(leaveCall.body?.peerId, 'p_aaaa1111');
    assert.equal(leaveCall.body?.peerToken, 'tok_alice');
    assert.equal(newEs.closed, true);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('ICE failed and sustained disconnected trigger ICE-restart offer; glare is collision-safe', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  try {
    env.setFetchHandler(async (url) => {
      if (url.endsWith('/info')) return new Response(JSON.stringify({ participantCount: 1 }), { status: 200 });
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_aaaa1111',
            peerToken: 'tok_a',
            snapshot: {
              roomId: 'room-ice-restart',
              title: 'ICE',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
    });

    await manager.open('room-ice-restart', { autoJoin: true });
    const es = MockEventSource.instances[0];
    es.dispatch('init', {
      roomId: 'room-ice-restart',
      title: 'ICE',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    const pc = internals.peers.get('p_zzzz9999')?.pc!;
    assert.ok(pc);
    assert.equal(pc.signalingState, 'have-local-offer');

    // Alice is impolite (smaller peerId), so colliding incoming offer is ignored
    es.dispatch('signal', {
      fromPeerId: 'p_zzzz9999',
      kind: 'offer',
      payload: { type: 'offer', sdp: 'colliding-bob-offer' },
    });
    await flushMicrotasks();
    assert.equal(pc.signalingState, 'have-local-offer');

    // Accept answer -> stable
    es.dispatch('signal', {
      fromPeerId: 'p_zzzz9999',
      kind: 'answer',
      payload: { type: 'answer', sdp: 'bob-answer' },
    });
    await flushMicrotasks();
    assert.equal(pc.signalingState, 'stable');

    // Immediate ICE restart on 'failed'
    const beforeOffers = pc.offerCalls.length;
    pc.connectionState = 'failed';
    pc.emit('connectionstatechange');
    await flushMicrotasks();
    assert.equal(pc.offerCalls.length, beforeOffers + 1);
    assert.equal(pc.offerCalls[pc.offerCalls.length - 1]?.iceRestart, true);

    // Return to stable, then test sustained 'disconnected' grace timer
    es.dispatch('signal', {
      fromPeerId: 'p_zzzz9999',
      kind: 'answer',
      payload: { type: 'answer', sdp: 'bob-answer-2' },
    });
    await flushMicrotasks();
    const beforeDisc = pc.offerCalls.length;
    pc.connectionState = 'disconnected';
    pc.emit('connectionstatechange');
    await new Promise((r) => setTimeout(r, 60));
    await flushMicrotasks();
    assert.equal(pc.offerCalls.length, beforeDisc + 1);
    assert.equal(pc.offerCalls[pc.offerCalls.length - 1]?.iceRestart, true);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('late microphone enablement adds track and renegotiates even on polite answerer role', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  try {
    let mediaCall = 0;
    env.setMediaHandler(async () => {
      mediaCall++;
      if (mediaCall <= 2) {
        // Initial audio+video join AND audio-only fallback fail -> joins without audio sender
        throw new Error('denied');
      }
      return new MockMediaStream([new MockTrack('audio')]);
    });

    env.setFetchHandler(async (url) => {
      if (url.endsWith('/info')) return new Response(JSON.stringify({ participantCount: 1 }), { status: 200 });
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_zzzz9999', // Greater than p_aaaa1111 -> polite answerer role
            peerToken: 'tok_polite',
            snapshot: {
              roomId: 'room-late-mic',
              title: 'Mic',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Host', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_zzzz9999', name: 'Guest', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
    });

    await manager.open('room-late-mic', { autoJoin: true });
    const es = MockEventSource.instances[0];
    es.dispatch('init', {
      roomId: 'room-late-mic',
      title: 'Mic',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Host', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_zzzz9999', name: 'Guest', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    const pc = internals.peers.get('p_aaaa1111')?.pc!;
    assert.ok(pc);
    assert.equal(pc.addedTracks.length, 0);

    // Enable mic after joining with no audio sender
    await internals.toggleMic();
    await flushMicrotasks();

    assert.equal(pc.addedTracks.length, 1);
    assert.equal(pc.addedTracks[0].kind, 'audio');
    assert.equal(pc.offerCalls.length, 1);
    assert.equal(
      env.fetchCalls.some((c) => c.url.endsWith('/signal') && c.body?.kind === 'offer'),
      true
    );

    await manager.leave();
    assert.equal(pc.addedTracks[0].stopped, true);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('permission helper detects blocked mic/camera, retries cleanly in room, and cleans up onchange listeners on leave', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  const permExtras = manager as unknown as {
    micPermState: string;
    camPermState: string;
    getBlockedMediaSummary: () => string;
    retryPermissionsInRoom: () => Promise<void>;
  };
  const statusMic = { state: 'denied', onchange: null as (() => void) | null };
  const statusCam = { state: 'denied', onchange: null as (() => void) | null };

  try {
    let mediaCall = 0;
    env.setMediaHandler(async () => {
      mediaCall++;
      if (mediaCall <= 2) {
        const err = new Error('Permission denied');
        err.name = 'NotAllowedError';
        throw err;
      }
      return new MockMediaStream([new MockTrack('audio'), new MockTrack('video')]);
    });

    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () => {
            mediaCall++;
            if (mediaCall <= 2) {
              const err = new Error('Permission denied');
              err.name = 'NotAllowedError';
              throw err;
            }
            return new MockMediaStream([new MockTrack('audio'), new MockTrack('video')]);
          },
        },
        permissions: {
          query: async ({ name }: { name: string }) => (name === 'microphone' ? statusMic : statusCam),
        },
      },
    });

    env.setFetchHandler(async (url) => {
      if (url.endsWith('/info')) return new Response(JSON.stringify({ participantCount: 1 }), { status: 200 });
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_aaaa1111',
            peerToken: 'tok_perm',
            snapshot: {
              roomId: 'room-perm-helper',
              title: 'Perm',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
    });

    await manager.open('room-perm-helper', { autoJoin: true });
    await flushMicrotasks();

    assert.equal(permExtras.micPermState, 'denied');
    assert.equal(permExtras.camPermState, 'denied');
    assert.equal(permExtras.getBlockedMediaSummary(), 'Microphone and camera are blocked');
    assert.equal(typeof statusMic.onchange, 'function');
    assert.equal(typeof statusCam.onchange, 'function');

    const es = MockEventSource.instances[0];
    es.dispatch('init', {
      roomId: 'room-perm-helper',
      title: 'Perm',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    // User enables permissions in browser settings and clicks Retry
    await permExtras.retryPermissionsInRoom();
    await flushMicrotasks();

    assert.equal(permExtras.micPermState, 'granted');
    assert.equal(permExtras.camPermState, 'granted');
    assert.equal(permExtras.getBlockedMediaSummary(), '');
    const pc = internals.peers.get('p_zzzz9999')?.pc!;
    assert.ok(pc);
    assert.equal(pc.addedTracks.some((t) => t.kind === 'audio'), true);
    assert.equal(pc.addedTracks.some((t) => t.kind === 'video'), true);
    assert.equal(env.toasts.some((t) => /enabled/i.test(t)), true);

    await manager.leave();
    assert.equal(statusMic.onchange, null);
    assert.equal(statusCam.onchange, null);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('screen share surfaces clear iframe permissions-policy error and negotiates when allowed', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  const screenExtras = manager as unknown as {
    toggleScreenShare: () => Promise<void>;
    localScreenSharing: boolean;
  };
  try {
    let displayCall = 0;
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () => new MockMediaStream(),
          getDisplayMedia: async () => {
            displayCall++;
            if (displayCall === 1) {
              const err = new Error('Access to the feature "display-capture" is disallowed by permissions policy.');
              err.name = 'NotAllowedError';
              throw err;
            }
            return new MockMediaStream([new MockTrack('video')]);
          },
        },
      },
    });

    env.setFetchHandler(async (url) => {
      if (url.endsWith('/info')) return new Response(JSON.stringify({ participantCount: 1 }), { status: 200 });
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_zzzz9999',
            peerToken: 'tok_scr',
            snapshot: {
              roomId: 'room-screen-test',
              title: 'Screen',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Host', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_zzzz9999', name: 'Guest', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
    });

    await manager.open('room-screen-test', { autoJoin: true });
    MockEventSource.instances[0].dispatch('init', {
      roomId: 'room-screen-test',
      title: 'Screen',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Host', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_zzzz9999', name: 'Guest', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    // First attempt blocked by iframe permissions policy -> opens fallback Share Sheet
    await screenExtras.toggleScreenShare();
    assert.equal(screenExtras.localScreenSharing, false);
    assert.equal(env.toasts.some((t) => /preview frame|own browser tab/i.test(t)), true);

    // Second dock tap closes Share Sheet; third attempt retries and succeeds in standalone tab
    await screenExtras.toggleScreenShare();
    await screenExtras.toggleScreenShare();
    await flushMicrotasks();
    assert.equal(screenExtras.localScreenSharing, true);
    const pc = internals.peers.get('p_aaaa1111')?.pc!;
    assert.ok(pc);
    assert.equal(pc.addedTracks.some((t) => t.kind === 'video'), true);
    assert.equal(pc.offerCalls.length, 1);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('mobile browsers without getDisplayMedia open the in-app Share Sheet fallback instead of failing silently', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  const mobileExtras = manager as unknown as {
    toggleScreenShare: () => Promise<void>;
    shareSheetOpen: boolean;
    shareSheetNote: string;
    activateSharedStream: (stream: MockMediaStream, mode: 'screen' | 'photo' | 'board') => Promise<boolean>;
    stopScreenShare: () => void;
    localScreenSharing: boolean;
  };
  try {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () => new MockMediaStream(),
          // Mobile browsers omit getDisplayMedia
        },
      },
    });

    env.setFetchHandler(async (url) => {
      if (url.endsWith('/info')) return new Response(JSON.stringify({ participantCount: 1 }), { status: 200 });
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_zzzz9999',
            peerToken: 'tok_mob',
            snapshot: {
              roomId: 'room-mobile-share',
              title: 'Mobile',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Host', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_zzzz9999', name: 'Phone', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
    });

    await manager.open('room-mobile-share', { autoJoin: true });
    MockEventSource.instances[0].dispatch('init', {
      roomId: 'room-mobile-share',
      title: 'Mobile',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Host', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_zzzz9999', name: 'Phone', media: { audioEnabled: false, videoEnabled: false, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    await mobileExtras.toggleScreenShare();
    assert.equal(mobileExtras.shareSheetOpen, true);
    assert.equal(/photo|whiteboard/i.test(mobileExtras.shareSheetNote), true);

    const boardTrack = new MockTrack('video');
    const ok = await mobileExtras.activateSharedStream(new MockMediaStream([boardTrack]), 'board');
    await flushMicrotasks();
    assert.equal(ok, true);
    assert.equal(mobileExtras.localScreenSharing, true);
    assert.equal(mobileExtras.shareSheetOpen, false);
    const pc = internals.peers.get('p_aaaa1111')?.pc!;
    assert.ok(pc);
    assert.equal(pc.addedTracks.some((t) => t === boardTrack), true);

    mobileExtras.stopScreenShare();
    assert.equal(mobileExtras.localScreenSharing, false);
    assert.equal(boardTrack.stopped, true);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('applySnapshot defaults to authoritative reconciliation, clears queued ICE/timers, and blocks stale callbacks', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  const extras = manager as unknown as {
    applySnapshot: (snap: Record<string, unknown>, opts?: { reconcileRemovals?: boolean }) => {
      addedPeerIds: string[];
      removedPeerIds: string[];
    };
    peers: Map<
      string,
      {
        pc: MockRTCPeerConnection | null;
        pendingIce: unknown[];
        disposed: boolean;
        stream: unknown;
        disconnectTimer: ReturnType<typeof setTimeout> | null;
        iceRestartRetryTimer: ReturnType<typeof setTimeout> | null;
      }
    >;
  };

  try {
    env.setFetchHandler(async (url) => {
      if (url.endsWith('/info')) return new Response(JSON.stringify({ participantCount: 1 }), { status: 200 });
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_aaaa1111',
            peerToken: 'tok_snap',
            snapshot: {
              roomId: 'room-auth-snap',
              title: 'AuthSnap',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_bbbb2222', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
    });

    await manager.open('room-auth-snap', { autoJoin: true });
    const es = MockEventSource.instances[0];
    es.dispatch('init', {
      roomId: 'room-auth-snap',
      title: 'AuthSnap',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_bbbb2222', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    const bob = extras.peers.get('p_bbbb2222')!;
    const bobPc = bob.pc!;
    assert.ok(bobPc);

    // Queue pending ICE before Bob leaves offline
    es.dispatch('signal', {
      fromPeerId: 'p_bbbb2222',
      kind: 'ice',
      payload: { candidate: 'candidate:1 1 udp 2122260223 127.0.0.1 9999 typ host' },
    });
    await flushMicrotasks();
    assert.equal(bob.pendingIce.length, 1);

    // Call applySnapshot WITHOUT options -> must reconcile removals authoritatively
    const diff = extras.applySnapshot({
      roomId: 'room-auth-snap',
      title: 'AuthSnap',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_cccc3333', name: 'Carol', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 3 },
      ],
      messages: [],
    });

    assert.deepEqual(diff.removedPeerIds, ['p_bbbb2222']);
    assert.deepEqual(diff.addedPeerIds, ['p_cccc3333']);
    assert.equal(bob.disposed, true);
    assert.equal(bob.pc, null);
    assert.equal(bob.pendingIce.length, 0);
    assert.equal(bob.stream, null);
    assert.equal(bobPc.closed, true);
    assert.equal(internals.peers.has('p_bbbb2222'), false);
    assert.equal(internals.peers.has('p_cccc3333'), true);

    // Stale callbacks from removed Bob PC must NOT send signals or resurrect Bob
    const sigCountBefore = env.fetchCalls.filter((c) => c.url.endsWith('/signal')).length;
    bobPc.emit('icecandidate', { candidate: { toJSON: () => ({ candidate: 'stale' }) } });
    bobPc.emit('track', { streams: [], track: new MockTrack('audio') });
    bobPc.connectionState = 'failed';
    bobPc.emit('connectionstatechange');
    await flushMicrotasks();

    assert.equal(env.fetchCalls.filter((c) => c.url.endsWith('/signal')).length, sigCountBefore);
    assert.equal(internals.peers.has('p_bbbb2222'), false);
    const diag = manager.getConnectionDiagnostics();
    assert.equal(diag.peersRemovedBySnapshot, 1);
    assert.ok(diag.staleCallbacksIgnored >= 3);
    assert.equal(diag.remoteIceQueued, 1);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('failed ICE restart rolls back cleanly, coalesces bounded retries, and cancels on peer leave', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  const cfg = manager as unknown as {
    iceRestartRetryBaseMs: number;
    iceRestartRetryMaxMs: number;
    maxIceRestartRetries: number;
    peers: Map<string, { pc: MockRTCPeerConnection | null; iceRestartRetryTimer: ReturnType<typeof setTimeout> | null }>;
  };
  cfg.iceRestartRetryBaseMs = 20;
  cfg.iceRestartRetryMaxMs = 40;
  cfg.maxIceRestartRetries = 2;

  try {
    let deliverOffers = true;
    env.setFetchHandler(async (url, init) => {
      if (url.endsWith('/info')) return new Response(JSON.stringify({ participantCount: 1 }), { status: 200 });
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_aaaa1111',
            peerToken: 'tok_retry',
            snapshot: {
              roomId: 'room-retry-test',
              title: 'Retry',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/signal')) {
        const body = init?.body ? (JSON.parse(String(init.body)) as { kind?: string }) : {};
        if (body.kind === 'offer' && !deliverOffers) {
          return new Response(JSON.stringify({ ok: true, delivered: false }), { status: 200 });
        }
        return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    await manager.open('room-retry-test', { autoJoin: true });
    const es = MockEventSource.instances[0];
    es.dispatch('init', {
      roomId: 'room-retry-test',
      title: 'Retry',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    const pc = internals.peers.get('p_zzzz9999')?.pc!;
    assert.ok(pc);
    es.dispatch('signal', {
      fromPeerId: 'p_zzzz9999',
      kind: 'answer',
      payload: { type: 'answer', sdp: 'ans-1' },
    });
    await flushMicrotasks();
    assert.equal(pc.signalingState, 'stable');

    // Now fail all subsequent ICE restart offers
    deliverOffers = false;
    pc.connectionState = 'failed';
    pc.emit('connectionstatechange');
    // Fire a second immediate failed event to confirm retry scheduling coalesces
    pc.emit('connectionstatechange');
    await new Promise((r) => setTimeout(r, 150));
    await flushMicrotasks();

    assert.equal(pc.signalingState, 'stable');
    assert.equal(pc.setLocalCalls.some((c) => c.type === 'rollback'), true);
    const diag = manager.getConnectionDiagnostics();
    assert.equal(diag.offerFailed, 3); // initial restart + 2 bounded retries
    assert.equal(diag.offerRollbacks, 3);
    assert.equal(diag.iceRestartScheduled, 2);
    assert.equal(diag.iceRestartAttempted, 2);
    assert.equal(diag.iceRestartExhausted, 1);

    // Ensure retry timer is cancelled cleanly when leaving
    await manager.leave();
    assert.equal(internals.peers.size, 0);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('late failed-send does not roll back an answer accepted during flight (answer/glare race)', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  try {
    let releaseOfferFetch: ((res: Response) => void) | null = null;
    let offerFetchCount = 0;

    env.setFetchHandler(async (url, init) => {
      if (url.endsWith('/info')) return new Response(JSON.stringify({ participantCount: 1 }), { status: 200 });
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_aaaa1111',
            peerToken: 'tok_race',
            snapshot: {
              roomId: 'room-race-test',
              title: 'Race',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/signal')) {
        const body = init?.body ? (JSON.parse(String(init.body)) as { kind?: string }) : {};
        if (body.kind === 'offer') {
          offerFetchCount += 1;
          if (offerFetchCount === 1) {
            return await new Promise<Response>((resolve) => {
              releaseOfferFetch = resolve;
            });
          }
          return new Response(JSON.stringify({ ok: true, delivered: false }), { status: 200 });
        }
        return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    await manager.open('room-race-test', { autoJoin: true });
    const es = MockEventSource.instances[0];
    es.dispatch('init', {
      roomId: 'room-race-test',
      title: 'Race',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    const pc = internals.peers.get('p_zzzz9999')?.pc!;
    assert.ok(pc);
    assert.equal(pc.signalingState, 'have-local-offer');
    assert.ok(releaseOfferFetch);

    // Bob's answer arrives while Alice's offer HTTP POST is still in flight
    es.dispatch('signal', {
      fromPeerId: 'p_zzzz9999',
      kind: 'answer',
      payload: { type: 'answer', sdp: 'bob-fast-answer' },
    });
    await flushMicrotasks();
    assert.equal(pc.signalingState, 'stable');

    // Now the stale offer POST resolves as undelivered -> must NOT rollback or retry!
    (releaseOfferFetch as (res: Response) => void)(
      new Response(JSON.stringify({ ok: true, delivered: false }), { status: 200 })
    );
    await flushMicrotasks();

    assert.equal(pc.signalingState, 'stable');
    assert.equal(pc.setLocalCalls.some((c) => c.type === 'rollback'), false);
    const diag = manager.getConnectionDiagnostics();
    assert.equal(diag.offerRollbacks, 0);
    assert.ok(diag.offerDroppedStale >= 1);
  } finally {
    await manager.leave();
    env.restore();
  }
});

test('peer replacement and failed local ICE candidate deliveries trigger safe bounded restart without leaking secrets', async () => {
  const env = installMockBrowser();
  const { manager, internals } = makeManager(env.toasts);
  const cfg = manager as unknown as {
    iceRestartRetryBaseMs: number;
    iceRestartRetryMaxMs: number;
    maxIceRestartRetries: number;
    applySnapshot: (snap: Record<string, unknown>, opts?: { reconcileRemovals?: boolean }) => unknown;
  };
  cfg.iceRestartRetryBaseMs = 15;
  cfg.iceRestartRetryMaxMs = 30;
  cfg.maxIceRestartRetries = 1;

  try {
    env.setFetchHandler(async (url, init) => {
      if (url.endsWith('/info')) return new Response(JSON.stringify({ participantCount: 1 }), { status: 200 });
      if (url.endsWith('/join')) {
        return new Response(
          JSON.stringify({
            peerId: 'p_aaaa1111',
            peerToken: 'tok_secret_never_in_diag',
            snapshot: {
              roomId: 'room-ice-fail',
              title: 'IceFail',
              participantCount: 2,
              maxParticipants: 8,
              participants: [
                { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
                { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
              ],
              messages: [],
            },
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/signal')) {
        const body = init?.body ? (JSON.parse(String(init.body)) as { kind?: string }) : {};
        if (body.kind === 'ice') {
          return new Response(JSON.stringify({ ok: true, delivered: false }), { status: 200 });
        }
        return new Response(JSON.stringify({ ok: true, delivered: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    await manager.open('room-ice-fail', { autoJoin: true });
    const es = MockEventSource.instances[0];
    es.dispatch('init', {
      roomId: 'room-ice-fail',
      title: 'IceFail',
      participantCount: 2,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
        { peerId: 'p_zzzz9999', name: 'Bob', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 2 },
      ],
      messages: [],
    });
    await flushMicrotasks();

    const firstBobPc = internals.peers.get('p_zzzz9999')?.pc!;
    assert.ok(firstBobPc);
    es.dispatch('signal', {
      fromPeerId: 'p_zzzz9999',
      kind: 'answer',
      payload: { type: 'answer', sdp: 'secret-sdp-never-in-diag' },
    });
    await flushMicrotasks();

    // Emit two failing local ICE candidates -> schedules bounded ICE restart
    firstBobPc.emit('icecandidate', { candidate: { toJSON: () => ({ candidate: 'cand-1' }) } });
    firstBobPc.emit('icecandidate', { candidate: { toJSON: () => ({ candidate: 'cand-2' }) } });
    await new Promise((r) => setTimeout(r, 80));
    await flushMicrotasks();

    const diagBeforeReplace = manager.getConnectionDiagnostics();
    assert.equal(diagBeforeReplace.localIceFailed, 2);
    assert.equal(diagBeforeReplace.iceRestartScheduled, 1);
    assert.equal(diagBeforeReplace.iceRestartAttempted, 1);
    assert.equal(diagBeforeReplace.iceRestartSucceeded, 1);

    // Ensure diagnostics contain strictly non-sensitive counts/outcomes
    const serialized = JSON.stringify(diagBeforeReplace);
    assert.equal(serialized.includes('tok_secret_never_in_diag'), false);
    assert.equal(serialized.includes('secret-sdp-never-in-diag'), false);
    assert.equal(serialized.includes('cand-1'), false);
    assert.equal(serialized.includes('p_zzzz9999'), false);

    // Replace Bob via remove + rejoin snapshot; old PC must close cleanly
    cfg.applySnapshot({
      roomId: 'room-ice-fail',
      title: 'IceFail',
      participantCount: 1,
      maxParticipants: 8,
      participants: [
        { peerId: 'p_aaaa1111', name: 'Alice', media: { audioEnabled: true, videoEnabled: true, screenSharing: false }, joinedAtMs: 1 },
      ],
      messages: [],
    });
    es.dispatch('peer:joined', {
      peer: { peerId: 'p_zzzz9999', name: 'Bob Rejoined', media: { audioEnabled: true, videoEnabled: true, screenSharing: false } },
    });
    await flushMicrotasks();

    const secondBobPc = internals.peers.get('p_zzzz9999')?.pc!;
    assert.ok(secondBobPc);
    assert.notEqual(secondBobPc, firstBobPc);
    assert.equal(firstBobPc.closed, true);
    assert.equal(secondBobPc.closed, false);
  } finally {
    await manager.leave();
    env.restore();
  }
});
