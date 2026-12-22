import type { Unsubscribe } from 'firebase/firestore';
import { apiUrl } from './apiBase';
import { auth } from './firebase';
import {
  CALL_RING_TIMEOUT_MS,
  extractTimestampMs,
  fetchTurnIceServers,
  getCallStatusLabel,
  isCallStale,
  type CallMode,
  type CallRole,
  type CallSignalPayload,
} from './callUtils';
import {
  addCallIceCandidate,
  answerCallSignal,
  createCallSignal,
  declineCallSignal,
  dispatchIncomingCallPush,
  dispatchMissedCallPush,
  endCallSignal,
  markCallMissed,
  subscribeCallById,
  subscribeCallCandidates,
  type PublicProfile,
} from './services';

export interface CallManagerCallbacks {
  getCurrentProfile: () => PublicProfile | null;
  getAvatarUrl: (uid: string) => string;
  onToast: (message: string) => void;
}

interface ActiveCallSession {
  call: CallSignalPayload;
  role: CallRole;
  pc: RTCPeerConnection | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  callUnsub: Unsubscribe | null;
  candUnsub: Unsubscribe | null;
  addedCandidateIds: Set<string>;
  pendingRemoteIce: RTCIceCandidateInit[];
  ringTimeoutTimer: number | null;
  durationTimer: number | null;
  startedConnectedAtMs: number;
  durationSec: number;
  muted: boolean;
  videoEnabled: boolean;
  facingMode: 'user' | 'environment';
  isConnectingMedia: boolean;
  terminalStatusShown: boolean;
}

function escapeCallHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const ICON_PHONE = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
const ICON_HANGUP = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/></svg>`;
const ICON_MIC_ON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`;
const ICON_MIC_OFF = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`;
const ICON_CAM_ON = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`;
const ICON_CAM_OFF = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
const ICON_FLIP = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`;

export class CallManager {
  private callbacks: CallManagerCallbacks;
  private session: ActiveCallSession | null = null;
  private ignoredCallIds = new Set<string>();
  private overlayEl: HTMLDivElement | null = null;
  private audioCtx: AudioContext | null = null;
  private ringInterval: number | null = null;
  private vibrateInterval: number | null = null;

  constructor(callbacks: CallManagerCallbacks) {
    this.callbacks = callbacks;
  }

  public isBusy(): boolean {
    return this.session !== null;
  }

  public getActiveCallId(): string | null {
    return this.session?.call.id ?? null;
  }

  public handleIncomingCallSnapshot(calls: CallSignalPayload[]): void {
    const freshRinging = calls
      .filter((c) => c.status === 'ringing' && !this.ignoredCallIds.has(c.id))
      .filter((c) => !isCallStale(extractTimestampMs(c.createdAt)))
      .sort((a, b) => extractTimestampMs(b.createdAt) - extractTimestampMs(a.createdAt));

    if (this.session) {
      // Keep current session undisturbed; ignore duplicate snapshots of the same call
      return;
    }

    const nextCall = freshRinging[0];
    if (!nextCall) return;

    this.presentIncomingCall(nextCall);
  }

  public presentIncomingCall(call: CallSignalPayload): void {
    if (this.session && this.session.call.id === call.id) return;
    if (this.session) {
      this.callbacks.onToast(`${call.callerName} is calling while you're in another call`);
      return;
    }

    this.session = {
      call,
      role: 'callee',
      pc: null,
      localStream: null,
      remoteStream: null,
      callUnsub: null,
      candUnsub: null,
      addedCandidateIds: new Set(),
      pendingRemoteIce: [],
      ringTimeoutTimer: null,
      durationTimer: null,
      startedConnectedAtMs: 0,
      durationSec: 0,
      muted: false,
      videoEnabled: call.mode === 'video',
      facingMode: 'user',
      isConnectingMedia: false,
      terminalStatusShown: false,
    };

    this.startRingtone('incoming');
    this.renderOverlay();

    // Auto-dismiss if caller cancels or times out
    this.session.callUnsub = subscribeCallById(call.id, (updated) => {
      if (!this.session || this.session.call.id !== call.id) return;
      if (!updated) {
        this.finishWithStatus('ended', false);
        return;
      }
      this.session.call = updated;
      if (updated.status === 'ended' || updated.status === 'declined' || updated.status === 'missed') {
        this.finishWithStatus(updated.status, false);
        return;
      }
      this.updateOverlayText();
    });

    this.session.ringTimeoutTimer = window.setTimeout(() => {
      if (this.session && this.session.call.id === call.id && this.session.call.status === 'ringing') {
        this.ignoredCallIds.add(call.id);
        this.finishWithStatus('missed', false);
      }
    }, CALL_RING_TIMEOUT_MS + 5_000);
  }

  public async startOutgoingCall(
    callee: Pick<PublicProfile, 'uid' | 'name' | 'username'>,
    mode: CallMode,
    chatId?: string
  ): Promise<void> {
    const me = this.callbacks.getCurrentProfile();
    if (!me) {
      this.callbacks.onToast('Sign in with Google to place calls');
      return;
    }
    if (callee.uid === me.uid) return;
    if (this.session) {
      this.callbacks.onToast('You are already in a call');
      return;
    }

    const tempCall: CallSignalPayload = {
      id: 'pending',
      callerUid: me.uid,
      callerName: me.name,
      callerUsername: me.username,
      calleeUid: callee.uid,
      calleeName: callee.name,
      calleeUsername: callee.username,
      ...(chatId ? { chatId } : {}),
      mode,
      status: 'ringing',
      offerSdp: '',
      createdAt: Date.now(),
    };

    this.session = {
      call: tempCall,
      role: 'caller',
      pc: null,
      localStream: null,
      remoteStream: null,
      callUnsub: null,
      candUnsub: null,
      addedCandidateIds: new Set(),
      pendingRemoteIce: [],
      ringTimeoutTimer: null,
      durationTimer: null,
      startedConnectedAtMs: 0,
      durationSec: 0,
      muted: false,
      videoEnabled: mode === 'video',
      facingMode: 'user',
      isConnectingMedia: true,
      terminalStatusShown: false,
    };
    this.renderOverlay();

    try {
      const localStream = await this.acquireMedia(mode, 'user');
      if (!this.session) {
        localStream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.session.localStream = localStream;
      this.session.videoEnabled = localStream.getVideoTracks().length > 0 && mode === 'video';
      this.attachLocalVideo();

      const pc = await this.createPeerConnection(me.uid, 'caller');
      if (!this.session) {
        pc.close();
        localStream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.session.pc = pc;
      for (const track of localStream.getTracks()) {
        pc.addTrack(track, localStream);
      }

      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);
      const offerJson = JSON.stringify({ type: offer.type, sdp: offer.sdp || '' });

      const created = await createCallSignal({
        caller: me,
        callee,
        mode: this.session.videoEnabled ? 'video' : 'audio',
        offerSdp: offerJson,
        chatId,
      });

      if (!this.session) {
        await endCallSignal(created.id);
        return;
      }

      this.session.call = created;
      this.session.isConnectingMedia = false;
      this.startRingtone('outgoing');
      this.renderOverlay();

      // Send immediate background push so closed/locked phones ring/buzz too
      void dispatchIncomingCallPush({
        recipientUid: callee.uid,
        callerName: me.name,
        callId: created.id,
        mode: created.mode,
      });

      // Flush any ICE candidates gathered before Firestore doc id existed
      this.subscribeToRemoteCandidates(created.id, 'callee');

      this.session.callUnsub = subscribeCallById(created.id, (updated) => {
        if (!this.session || this.session.call.id !== created.id) return;
        if (!updated) {
          this.finishWithStatus('ended', false);
          return;
        }
        this.session.call = updated;

        if (updated.status === 'declined' || updated.status === 'ended' || updated.status === 'missed') {
          this.finishWithStatus(updated.status, false);
          return;
        }

        if (updated.status === 'accepted' && updated.answerSdp && this.session.pc && !this.session.pc.currentRemoteDescription) {
          this.stopRingtone();
          this.session.isConnectingMedia = true;
          this.updateOverlayText();
          void this.applyRemoteDescription(updated.answerSdp).then(() => {
            if (!this.session) return;
            this.startConnectedTimer();
            this.updateOverlayText();
          });
        }
      });

      this.session.ringTimeoutTimer = window.setTimeout(() => {
        if (this.session && this.session.call.id === created.id && this.session.call.status === 'ringing') {
          void markCallMissed(created.id);
          void dispatchMissedCallPush({
            recipientUid: callee.uid,
            callerName: me.name,
            callId: created.id,
            mode: created.mode,
          });
          this.finishWithStatus('missed', false);
        }
      }, CALL_RING_TIMEOUT_MS);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not start call';
      this.callbacks.onToast(msg);
      this.teardown();
    }
  }

  public async acceptIncomingCall(): Promise<void> {
    const sess = this.session;
    const me = this.callbacks.getCurrentProfile();
    if (!sess || sess.role !== 'callee' || !me) return;

    this.stopRingtone();
    sess.isConnectingMedia = true;
    sess.call = { ...sess.call, status: 'accepted' };
    this.renderOverlay();

    try {
      const localStream = await this.acquireMedia(sess.call.mode, sess.facingMode);
      if (!this.session || this.session.call.id !== sess.call.id) {
        localStream.getTracks().forEach((t) => t.stop());
        return;
      }
      sess.localStream = localStream;
      sess.videoEnabled = localStream.getVideoTracks().length > 0 && sess.call.mode === 'video';
      this.attachLocalVideo();

      const pc = await this.createPeerConnection(me.uid, 'callee');
      if (!this.session || this.session.call.id !== sess.call.id) {
        pc.close();
        localStream.getTracks().forEach((t) => t.stop());
        return;
      }
      sess.pc = pc;
      for (const track of localStream.getTracks()) {
        pc.addTrack(track, localStream);
      }

      await this.applyRemoteDescription(sess.call.offerSdp);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      const answerJson = JSON.stringify({ type: answer.type, sdp: answer.sdp || '' });

      await answerCallSignal(sess.call.id, answerJson);
      this.subscribeToRemoteCandidates(sess.call.id, 'caller');
      this.startConnectedTimer();
      this.renderOverlay();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not answer call';
      this.callbacks.onToast(msg);
      await declineCallSignal(sess.call.id);
      this.teardown();
    }
  }

  public async declineIncomingCall(): Promise<void> {
    const sess = this.session;
    if (!sess) return;
    this.ignoredCallIds.add(sess.call.id);
    const id = sess.call.id;
    this.finishWithStatus('declined', false);
    if (id !== 'pending') {
      await declineCallSignal(id);
    }
  }

  public async hangup(): Promise<void> {
    const sess = this.session;
    if (!sess) return;
    const id = sess.call.id;
    const shouldSendMissedPush =
      sess.role === 'caller' && sess.call.status === 'ringing' && id !== 'pending';
    const recipientUid = sess.call.calleeUid;
    const callerName = sess.call.callerName;
    const mode = sess.call.mode;
    this.ignoredCallIds.add(id);
    this.finishWithStatus('ended', false);
    if (id !== 'pending') {
      await endCallSignal(id);
      if (shouldSendMissedPush) {
        void dispatchMissedCallPush({
          recipientUid,
          callerName,
          callId: id,
          mode,
        });
      }
    }
  }

  public toggleMute(): void {
    const sess = this.session;
    if (!sess || !sess.localStream) return;
    sess.muted = !sess.muted;
    for (const track of sess.localStream.getAudioTracks()) {
      track.enabled = !sess.muted;
    }
    this.renderOverlay();
  }

  public async toggleCamera(): Promise<void> {
    const sess = this.session;
    if (!sess || !sess.localStream) return;
    const videoTracks = sess.localStream.getVideoTracks();
    if (videoTracks.length > 0) {
      sess.videoEnabled = !sess.videoEnabled;
      for (const track of videoTracks) {
        track.enabled = sess.videoEnabled;
      }
      this.renderOverlay();
      return;
    }
    // Voice call upgrading to video: grab camera track cleanly
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: sess.facingMode },
        });
        const newTrack = camStream.getVideoTracks()[0];
        if (newTrack && this.session) {
          sess.localStream.addTrack(newTrack);
          sess.videoEnabled = true;
          if (sess.pc) {
            sess.pc.addTrack(newTrack, sess.localStream);
          }
          this.attachLocalVideo();
          this.renderOverlay();
        }
      } catch {
        this.callbacks.onToast('Camera permission denied or unavailable');
      }
    }
  }

  public async flipCamera(): Promise<void> {
    const sess = this.session;
    if (!sess || !sess.localStream || !navigator.mediaDevices?.getUserMedia) return;
    const nextFacing = sess.facingMode === 'user' ? 'environment' : 'user';
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: nextFacing } },
      }).catch(() =>
        navigator.mediaDevices.getUserMedia({ video: { facingMode: nextFacing } })
      );
      const nextTrack = nextStream.getVideoTracks()[0];
      if (!nextTrack || !this.session) return;

      const oldTrack = sess.localStream.getVideoTracks()[0];
      if (oldTrack) {
        sess.localStream.removeTrack(oldTrack);
        oldTrack.stop();
      }
      sess.localStream.addTrack(nextTrack);
      sess.facingMode = nextFacing;
      sess.videoEnabled = true;

      const sender = sess.pc?.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) {
        await sender.replaceTrack(nextTrack);
      }
      this.attachLocalVideo();
    } catch {
      this.callbacks.onToast('Could not switch camera');
    }
  }

  public cleanupOnSignOut(): void {
    this.ignoredCallIds.clear();
    this.teardown();
  }

  private async acquireMedia(mode: CallMode, facingMode: 'user' | 'environment'): Promise<MediaStream> {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      throw new Error('Calling requires a browser with microphone/camera access.');
    }
    if (mode === 'video') {
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
          video: { facingMode, width: { ideal: 640 }, height: { ideal: 480 } },
        });
      } catch {
        this.callbacks.onToast('Camera unavailable — continuing with voice only');
      }
    }
    return navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
      video: false,
    });
  }

  private async createPeerConnection(myUid: string, role: CallRole): Promise<RTCPeerConnection> {
    let authToken: string | undefined;
    try {
      authToken = await auth.currentUser?.getIdToken();
    } catch {
      authToken = undefined;
    }
    const iceServers = await fetchTurnIceServers({
      endpointUrl: apiUrl('/api/turn/credentials'),
      flow: 'call',
      authToken,
    });
    const pc = new RTCPeerConnection({ iceServers });
    const remoteStream = new MediaStream();
    if (this.session) {
      this.session.remoteStream = remoteStream;
    }

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        for (const t of event.streams[0].getTracks()) {
          if (!remoteStream.getTracks().some((existing) => existing.id === t.id)) {
            remoteStream.addTrack(t);
          }
        }
      } else {
        remoteStream.addTrack(event.track);
      }
      this.attachRemoteStream();
    };

    pc.onicecandidate = (event) => {
      if (!event.candidate || !this.session) return;
      const callId = this.session.call.id;
      if (!callId || callId === 'pending') return;
      const json = JSON.stringify(event.candidate.toJSON());
      void addCallIceCandidate(callId, myUid, role, json);
    };

    pc.onconnectionstatechange = () => {
      if (!this.session) return;
      if (pc.connectionState === 'connected') {
        this.session.isConnectingMedia = false;
        this.startConnectedTimer();
        this.updateOverlayText();
      } else if (pc.connectionState === 'failed') {
        this.callbacks.onToast('Call connection lost');
        void this.hangup();
      }
    };

    return pc;
  }

  private subscribeToRemoteCandidates(callId: string, remoteRole: CallRole): void {
    if (!this.session) return;
    if (this.session.candUnsub) {
      this.session.candUnsub();
    }
    this.session.candUnsub = subscribeCallCandidates(callId, remoteRole, (id, candidateJson) => {
      const sess = this.session;
      if (!sess || sess.call.id !== callId || sess.addedCandidateIds.has(id)) return;
      sess.addedCandidateIds.add(id);
      try {
        const parsed = JSON.parse(candidateJson) as RTCIceCandidateInit;
        if (sess.pc && sess.pc.remoteDescription) {
          void sess.pc.addIceCandidate(new RTCIceCandidate(parsed)).catch(() => {});
        } else {
          sess.pendingRemoteIce.push(parsed);
        }
      } catch {
        // Ignore malformed ICE candidate
      }
    });
  }

  private async applyRemoteDescription(rawJson: string): Promise<void> {
    const sess = this.session;
    if (!sess || !sess.pc) return;
    const desc = JSON.parse(rawJson) as RTCSessionDescriptionInit;
    await sess.pc.setRemoteDescription(new RTCSessionDescription(desc));
    while (sess.pendingRemoteIce.length > 0) {
      const cand = sess.pendingRemoteIce.shift()!;
      await sess.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
    }
  }

  private startConnectedTimer(): void {
    const sess = this.session;
    if (!sess || sess.durationTimer !== null) return;
    sess.isConnectingMedia = false;
    sess.startedConnectedAtMs = Date.now();
    sess.durationSec = 0;
    sess.durationTimer = window.setInterval(() => {
      if (!this.session) return;
      this.session.durationSec = Math.floor((Date.now() - this.session.startedConnectedAtMs) / 1000);
      this.updateOverlayText();
    }, 1000);
  }

  private finishWithStatus(status: CallSignalPayload['status'], immediate: boolean): void {
    const sess = this.session;
    if (!sess || sess.terminalStatusShown) return;
    sess.terminalStatusShown = true;
    this.stopRingtone();
    sess.call = { ...sess.call, status };
    if (immediate) {
      this.teardown();
      return;
    }
    this.updateOverlayText();
    window.setTimeout(() => {
      this.teardown();
    }, 1100);
  }

  private teardown(): void {
    this.stopRingtone();
    const sess = this.session;
    this.session = null;
    if (sess) {
      if (sess.ringTimeoutTimer !== null) window.clearTimeout(sess.ringTimeoutTimer);
      if (sess.durationTimer !== null) window.clearInterval(sess.durationTimer);
      if (sess.callUnsub) sess.callUnsub();
      if (sess.candUnsub) sess.candUnsub();
      if (sess.localStream) sess.localStream.getTracks().forEach((t) => t.stop());
      if (sess.pc) {
        try {
          sess.pc.close();
        } catch {
          // Ignore close error
        }
      }
    }
    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
  }

  private startRingtone(kind: 'incoming' | 'outgoing'): void {
    this.stopRingtone();
    const playPulse = () => {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.audioCtx) this.audioCtx = new AudioCtx();
        const ctx = this.audioCtx;
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = kind === 'incoming' ? 520 : 425;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(kind === 'incoming' ? 0.08 : 0.04, ctx.currentTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (kind === 'incoming' ? 0.55 : 0.7));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + (kind === 'incoming' ? 0.6 : 0.75));
      } catch {
        // AudioContext may be blocked until first user gesture
      }
    };

    playPulse();
    this.ringInterval = window.setInterval(playPulse, kind === 'incoming' ? 1600 : 2600);

    if (kind === 'incoming' && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([260, 140, 260]);
        this.vibrateInterval = window.setInterval(() => {
          try {
            navigator.vibrate([260, 140, 260]);
          } catch {
            // Ignore vibration restrictions
          }
        }, 2000);
      } catch {
        // Ignore
      }
    }
  }

  private stopRingtone(): void {
    if (this.ringInterval !== null) {
      window.clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
    if (this.vibrateInterval !== null) {
      window.clearInterval(this.vibrateInterval);
      this.vibrateInterval = null;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(0);
      } catch {
        // Ignore
      }
    }
  }

  private attachLocalVideo(): void {
    const localVideo = this.overlayEl?.querySelector('#bc-call-local-video') as HTMLVideoElement | null;
    if (localVideo && this.session?.localStream) {
      localVideo.srcObject = this.session.localStream;
      void localVideo.play().catch(() => {});
    }
  }

  private attachRemoteStream(): void {
    const remoteVideo = this.overlayEl?.querySelector('#bc-call-remote-video') as HTMLVideoElement | null;
    const remoteAudio = this.overlayEl?.querySelector('#bc-call-remote-audio') as HTMLAudioElement | null;
    const stream = this.session?.remoteStream;
    if (!stream) return;
    if (remoteVideo) {
      remoteVideo.srcObject = stream;
      void remoteVideo.play().catch(() => {});
    }
    if (remoteAudio) {
      remoteAudio.srcObject = stream;
      void remoteAudio.play().catch(() => {});
    }
    const hasVideo = stream.getVideoTracks().some((t) => t.readyState === 'live');
    if (this.overlayEl) {
      this.overlayEl.dataset.hasRemoteVideo = hasVideo ? 'true' : 'false';
    }
  }

  private updateOverlayText(): void {
    const sess = this.session;
    if (!sess || !this.overlayEl) return;
    const statusEl = this.overlayEl.querySelector('#bc-call-status');
    if (statusEl) {
      statusEl.textContent = getCallStatusLabel(
        sess.call.status,
        sess.role === 'caller',
        sess.call.mode,
        sess.durationSec,
        sess.isConnectingMedia
      );
    }
    this.overlayEl.dataset.callStatus = sess.call.status;
  }

  private renderOverlay(): void {
    const sess = this.session;
    if (!sess) return;
    if (!this.overlayEl) {
      this.overlayEl = document.createElement('div');
      this.overlayEl.id = 'bc-call-overlay';
      this.overlayEl.className = 'bc-call-overlay';
      this.overlayEl.setAttribute('role', 'dialog');
      this.overlayEl.setAttribute('aria-modal', 'true');
      this.overlayEl.setAttribute('aria-label', 'Bitacorner Call');
      document.body.appendChild(this.overlayEl);
    }

    const isCaller = sess.role === 'caller';
    const peerUid = isCaller ? sess.call.calleeUid : sess.call.callerUid;
    const peerName = isCaller ? sess.call.calleeName : sess.call.callerName;
    const peerHandle = isCaller ? sess.call.calleeUsername : sess.call.callerUsername;
    const avatarUrl = this.callbacks.getAvatarUrl(peerUid);
    const statusText = getCallStatusLabel(
      sess.call.status,
      isCaller,
      sess.call.mode,
      sess.durationSec,
      sess.isConnectingMedia
    );
    const isIncomingRinging = sess.role === 'callee' && sess.call.status === 'ringing';
    const showVideoLayout = sess.call.mode === 'video' || sess.videoEnabled;

    this.overlayEl.dataset.callStatus = sess.call.status;
    this.overlayEl.dataset.callMode = showVideoLayout ? 'video' : 'audio';

    this.overlayEl.innerHTML = `
      <video id="bc-call-remote-video" class="bc-call-remote-video" autoplay playsinline></video>
      <audio id="bc-call-remote-audio" autoplay playsinline></audio>
      <div class="bc-call-scrim" aria-hidden="true"></div>
      ${
        !isIncomingRinging && sess.videoEnabled
          ? `<video id="bc-call-local-video" class="bc-call-local-pip ${sess.facingMode === 'user' ? 'is-mirrored' : ''}" autoplay muted playsinline></video>`
          : ''
      }
      <div class="bc-call-header">
        <div class="bc-call-mode-label">${sess.call.mode === 'video' ? 'Bitacorner Video Call' : 'Bitacorner Voice Call'}</div>
        <div id="bc-call-status" class="bc-call-status tabular-nums">${escapeCallHtml(statusText)}</div>
      </div>
      <div class="bc-call-center">
        <div class="bc-call-avatar ${sess.call.status === 'ringing' ? 'is-ringing' : ''}">
          ${
            avatarUrl
              ? `<img src="${escapeCallHtml(avatarUrl)}" alt="${escapeCallHtml(peerName)}" referrerpolicy="no-referrer">`
              : `<span>${escapeCallHtml(getInitials(peerName))}</span>`
          }
        </div>
        <h2 class="bc-call-peer-name">${escapeCallHtml(peerName)}</h2>
        <div class="bc-call-peer-handle">@${escapeCallHtml(peerHandle)}</div>
      </div>
      <div class="bc-call-controls">
        ${
          isIncomingRinging
            ? `
              <button type="button" class="bc-call-btn is-decline" id="bc-call-decline-btn" aria-label="Decline call">
                ${ICON_HANGUP}
                <span>Decline</span>
              </button>
              <button type="button" class="bc-call-btn is-accept" id="bc-call-accept-btn" aria-label="Accept call">
                ${ICON_PHONE}
                <span>Accept</span>
              </button>
            `
            : `
              <button type="button" class="bc-call-btn ${sess.muted ? 'is-toggled' : ''}" id="bc-call-mute-btn" aria-label="${sess.muted ? 'Unmute microphone' : 'Mute microphone'}">
                ${sess.muted ? ICON_MIC_OFF : ICON_MIC_ON}
                <span>${sess.muted ? 'Unmute' : 'Mute'}</span>
              </button>
              <button type="button" class="bc-call-btn ${!sess.videoEnabled ? 'is-toggled' : ''}" id="bc-call-cam-btn" aria-label="${sess.videoEnabled ? 'Turn camera off' : 'Turn camera on'}">
                ${sess.videoEnabled ? ICON_CAM_ON : ICON_CAM_OFF}
                <span>${sess.videoEnabled ? 'Camera' : 'Video off'}</span>
              </button>
              ${
                sess.videoEnabled
                  ? `<button type="button" class="bc-call-btn" id="bc-call-flip-btn" aria-label="Switch camera">
                      ${ICON_FLIP}
                      <span>Flip</span>
                    </button>`
                  : ''
              }
              <button type="button" class="bc-call-btn is-decline" id="bc-call-end-btn" aria-label="End call">
                ${ICON_HANGUP}
                <span>End</span>
              </button>
            `
        }
      </div>
    `;

    this.attachLocalVideo();
    this.attachRemoteStream();

    this.overlayEl.querySelector('#bc-call-accept-btn')?.addEventListener('click', () => {
      void this.acceptIncomingCall();
    });
    this.overlayEl.querySelector('#bc-call-decline-btn')?.addEventListener('click', () => {
      void this.declineIncomingCall();
    });
    this.overlayEl.querySelector('#bc-call-end-btn')?.addEventListener('click', () => {
      void this.hangup();
    });
    this.overlayEl.querySelector('#bc-call-mute-btn')?.addEventListener('click', () => {
      this.toggleMute();
    });
    this.overlayEl.querySelector('#bc-call-cam-btn')?.addEventListener('click', () => {
      void this.toggleCamera();
    });
    this.overlayEl.querySelector('#bc-call-flip-btn')?.addEventListener('click', () => {
      void this.flipCamera();
    });
  }
}
