import { apiUrl } from './apiBase';
import { fetchTurnIceServers, formatCallDuration } from './callUtils';
import {
  buildInstantMeetingUrl,
  buildMeetingShareText,
  cleanMeetingTitle,
} from './meetingLinkUtils';

export interface MeetingRoomCallbacks {
  getDefaultName: () => string;
  getDefaultUid: () => string | undefined;
  copyText: (text: string) => Promise<boolean>;
  onToast: (message: string) => void;
}

interface PeerMediaState {
  audioEnabled: boolean;
  videoEnabled: boolean;
  screenSharing: boolean;
}

export interface MeetingConnectionDiagnostics {
  offerSent: number;
  offerFailed: number;
  offerRollbacks: number;
  offerDroppedStale: number;
  answerSent: number;
  answerFailed: number;
  iceRestartScheduled: number;
  iceRestartAttempted: number;
  iceRestartSucceeded: number;
  iceRestartExhausted: number;
  iceRestartCancelled: number;
  localIceSent: number;
  localIceFailed: number;
  remoteIceAdded: number;
  remoteIceQueued: number;
  remoteIceFailed: number;
  remoteIceDroppedStale: number;
  peersRemovedBySnapshot: number;
  peersRemovedByLeave: number;
  staleCallbacksIgnored: number;
  lastReconnectOutcome: 'none' | 'reconciled' | 'session_expired' | 'http_error' | 'network_error';
}

interface RemotePeerState {
  peerId: string;
  name: string;
  uid?: string;
  media: PeerMediaState;
  stream: MediaStream | null;
  pc: RTCPeerConnection | null;
  pendingIce: RTCIceCandidateInit[];
  connectionState: string;
  negotiating: boolean;
  pendingNegotiation: boolean;
  pendingIceRestart: boolean;
  pendingForceNegotiate: boolean;
  needsOfferRecovery: boolean;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
  iceRestartRetryTimer: ReturnType<typeof setTimeout> | null;
  iceRestartAttempts: number;
  consecutiveIceFailures: number;
  activeOfferSeq: number;
  pendingIceRestartOfferSeq: number | null;
  disposed: boolean;
}

interface MeetingChatEntry {
  id: string;
  peerId: string;
  name: string;
  text: string;
  createdAtMs: number;
}

interface MeetingSnapshotPayload {
  roomId: string;
  title: string;
  participantCount: number;
  maxParticipants: number;
  participants: Array<{
    peerId: string;
    name: string;
    uid?: string;
    media: PeerMediaState;
    joinedAtMs: number;
  }>;
  messages: MeetingChatEntry[];
}

const GUEST_NAME_KEY = 'bc_meeting_display_name';

function esc(raw: string): string {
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

function formatMsgTime(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

const ICON_MIC_ON = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`;
const ICON_MIC_OFF = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`;
const ICON_CAM_ON = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`;
const ICON_CAM_OFF = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
const ICON_SCREEN = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`;
const ICON_FLIP = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`;
const ICON_CHAT = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
const ICON_LEAVE = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/></svg>`;
const ICON_COPY = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

export class MeetingRoomManager {
  private callbacks: MeetingRoomCallbacks;
  private overlayEl: HTMLDivElement | null = null;
  private roomId = '';
  private roomTitle = '';
  private displayName = '';
  private peerId = '';
  private peerToken = '';
  private phase: 'idle' | 'lobby' | 'active' = 'idle';
  private eventSource: EventSource | null = null;
  private localCameraStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private localAudioEnabled = true;
  private localVideoEnabled = true;
  private localScreenSharing = false;
  private facingMode: 'user' | 'environment' = 'user';
  private peers = new Map<string, RemotePeerState>();
  private messages: MeetingChatEntry[] = [];
  private messageIds = new Set<string>();
  private chatOpen = false;
  private unreadCount = 0;
  private startedAtMs = 0;
  private durationTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempt = 0;
  private isReconciling = false;
  private activeEsSymbol: symbol | null = null;
  private lastSignalErrorMs = 0;
  private pageHideHandler: (() => void) | null = null;
  private mediaNotice = '';
  private disconnectGraceMs = 2500;
  private signalRetryDelayMs = 400;
  private iceRestartRetryBaseMs = 1000;
  private iceRestartRetryMaxMs = 8000;
  private maxIceRestartRetries = 3;
  private maxPendingIceCandidates = 100;
  private diagnostics: MeetingConnectionDiagnostics = {
    offerSent: 0,
    offerFailed: 0,
    offerRollbacks: 0,
    offerDroppedStale: 0,
    answerSent: 0,
    answerFailed: 0,
    iceRestartScheduled: 0,
    iceRestartAttempted: 0,
    iceRestartSucceeded: 0,
    iceRestartExhausted: 0,
    iceRestartCancelled: 0,
    localIceSent: 0,
    localIceFailed: 0,
    remoteIceAdded: 0,
    remoteIceQueued: 0,
    remoteIceFailed: 0,
    remoteIceDroppedStale: 0,
    peersRemovedBySnapshot: 0,
    peersRemovedByLeave: 0,
    staleCallbacksIgnored: 0,
    lastReconnectOutcome: 'none',
  };
  private micPermState: 'granted' | 'prompt' | 'denied' | 'unknown' = 'unknown';
  private camPermState: 'granted' | 'prompt' | 'denied' | 'unknown' = 'unknown';
  private permBannerDismissed = false;
  private lastLobbyState: { participantCount: number; loading: boolean; error?: string } = {
    participantCount: 0,
    loading: false,
  };
  private permStatuses: PermissionStatus[] = [];
  private shareSheetOpen = false;
  private shareMode: 'none' | 'screen' | 'photo' | 'board' = 'none';
  private shareSheetNote = '';
  private shareCanvasTimer: ReturnType<typeof setInterval> | null = null;
  private shareCanvas: HTMLCanvasElement | null = null;
  private boardColor = '#10b981';
  private boardOpen = false;
  private shareObjectUrl: string | null = null;

  constructor(callbacks: MeetingRoomCallbacks) {
    this.callbacks = callbacks;
  }

  public isOpen(): boolean {
    return this.phase !== 'idle';
  }

  public async open(roomId: string, options?: { title?: string; autoJoin?: boolean }): Promise<void> {
    if (this.phase !== 'idle') {
      await this.leave();
    }
    this.roomId = roomId.trim().toLowerCase();
    this.roomTitle = cleanMeetingTitle(options?.title || '');
    this.localAudioEnabled = true;
    this.localVideoEnabled = true;
    this.localScreenSharing = false;
    this.chatOpen = false;
    this.unreadCount = 0;
    this.messages = [];
    this.messageIds.clear();
    this.peers.clear();
    this.mediaNotice = '';
    this.permBannerDismissed = false;
    this.displayName = this.resolveInitialName();
    this.phase = 'lobby';
    this.ensureOverlay();
    this.renderLobby({ participantCount: 0, loading: true });
    void this.refreshPermissionStates();

    try {
      const infoRes = await fetch(apiUrl(`/api/meetings/${encodeURIComponent(this.roomId)}/info`), {
        cache: 'no-store',
      });
      if (infoRes.ok) {
        const info = (await infoRes.json()) as { title?: string; participantCount?: number };
        if (info.title && !this.roomTitle) this.roomTitle = cleanMeetingTitle(info.title);
        if (this.phase === 'lobby') {
          this.renderLobby({ participantCount: info.participantCount ?? 0, loading: false });
        }
      } else if (this.phase === 'lobby') {
        this.renderLobby({ participantCount: 0, loading: false });
      }
    } catch {
      if (this.phase === 'lobby') {
        this.renderLobby({ participantCount: 0, loading: false });
      }
    }

    if (options?.autoJoin && this.phase === 'lobby') {
      await this.enterActiveMeeting();
    }
  }

  private resolveInitialName(): string {
    const profileName = (this.callbacks.getDefaultName() || '').trim();
    if (profileName) return profileName.slice(0, 40);
    try {
      const saved = (window.localStorage.getItem(GUEST_NAME_KEY) || '').trim();
      if (saved) return saved.slice(0, 40);
    } catch {
      // Ignore storage access errors
    }
    return '';
  }

  private ensureOverlay(): HTMLDivElement {
    if (!this.overlayEl) {
      const el = document.createElement('div');
      el.id = 'bc-meeting-overlay';
      el.className = 'bc-meet-overlay';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Bitacorner Meeting Room');
      document.body.appendChild(el);
      this.overlayEl = el;
    }
    document.body.style.overflow = 'hidden';
    return this.overlayEl;
  }

  private getMeetingShareUrl(): string {
    return buildInstantMeetingUrl(this.roomId, this.roomTitle);
  }

  private isPermissionDeniedError(err: unknown): boolean {
    if (!err || typeof err !== 'object') return false;
    const name = String((err as { name?: unknown }).name || '');
    return name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError';
  }

  private getBlockedMediaSummary(): string {
    const micDenied = this.micPermState === 'denied';
    const camDenied = this.camPermState === 'denied';
    if (micDenied && camDenied) return 'Microphone and camera are blocked';
    if (micDenied) return 'Microphone is blocked';
    if (camDenied) return 'Camera is blocked';
    return '';
  }

  private cleanupPermissionListeners(): void {
    for (const status of this.permStatuses) {
      try {
        status.onchange = null;
      } catch {
        // Ignore
      }
    }
    this.permStatuses = [];
  }

  private async refreshPermissionStates(): Promise<void> {
    if (typeof navigator === 'undefined' || typeof navigator.permissions?.query !== 'function') {
      return;
    }
    this.cleanupPermissionListeners();
    const bindKind = async (kind: 'microphone' | 'camera') => {
      try {
        const status = await navigator.permissions.query({
          name: kind as PermissionName,
        });
        if (this.phase === 'idle') return;
        this.permStatuses.push(status);
        const applyState = () => {
          if (this.phase === 'idle') return;
          const next = status.state as 'granted' | 'prompt' | 'denied';
          if (kind === 'microphone') this.micPermState = next;
          else this.camPermState = next;
          if (next === 'denied') this.permBannerDismissed = false;
          if (this.phase === 'lobby') {
            this.renderLobby(this.lastLobbyState);
          } else if (this.phase === 'active') {
            this.updatePermissionBannerUi();
          }
        };
        applyState();
        status.onchange = applyState;
      } catch {
        // Browser does not support querying camera/microphone permissions (e.g. Safari/iOS)
      }
    };
    await Promise.all([bindKind('microphone'), bindKind('camera')]);
  }

  private buildPermissionBannerHtml(inline: boolean): string {
    const summary = this.getBlockedMediaSummary();
    if (!summary) return '';
    return `
      <div class="bc-meet-perm-banner ${inline ? 'is-inline' : ''}" id="bc-meet-perm-banner" role="alert">
        <div class="bc-meet-perm-copy">
          <b>${esc(summary)}</b>
          <span>Tap the lock or settings icon in your browser's address bar, switch to Allow, then tap Retry.</span>
        </div>
        <div class="bc-meet-perm-actions">
          <button type="button" class="bc-meet-perm-retry" id="bc-meet-perm-retry">Retry</button>
          ${
            inline
              ? `<button type="button" class="bc-meet-icon-close bc-meet-perm-dismiss" id="bc-meet-perm-dismiss" aria-label="Dismiss permission guide">✕</button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  private updatePermissionBannerUi(): void {
    const banner = document.getElementById('bc-meet-perm-banner');
    if (!banner) return;
    const summary = this.getBlockedMediaSummary();
    const shouldShow = Boolean(summary) && !this.permBannerDismissed;
    banner.hidden = !shouldShow;
    const titleEl = document.getElementById('bc-meet-perm-title');
    if (titleEl && summary) {
      titleEl.textContent = summary;
    }
  }

  private async retryPermissionsFromLobby(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.callbacks.onToast('Camera and microphone are not supported in this browser.');
      return;
    }
    const wantAudio = this.micPermState === 'denied' || this.localAudioEnabled;
    const wantVideo = this.camPermState === 'denied' || this.localVideoEnabled;
    try {
      const probe = await navigator.mediaDevices.getUserMedia({
        audio: wantAudio,
        video: wantVideo,
      });
      probe.getTracks().forEach((t) => t.stop());
      if (wantAudio) this.micPermState = 'granted';
      if (wantVideo) this.camPermState = 'granted';
      this.permBannerDismissed = true;
      this.callbacks.onToast('Permission allowed — ready to join with mic and camera.');
      if (this.phase === 'lobby') this.renderLobby(this.lastLobbyState);
    } catch (err) {
      if (this.isPermissionDeniedError(err)) {
        if (wantAudio) this.micPermState = 'denied';
        if (wantVideo) this.camPermState = 'denied';
      }
      await this.refreshPermissionStates();
      this.callbacks.onToast('Still blocked — allow access in your browser address bar settings.');
      if (this.phase === 'lobby') this.renderLobby(this.lastLobbyState);
    }
  }

  private async retryPermissionsInRoom(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.callbacks.onToast('Camera and microphone are not supported in this browser.');
      return;
    }
    const needAudio = !this.localCameraStream?.getAudioTracks().length;
    const needVideo = !this.localCameraStream?.getVideoTracks().length;
    if (!needAudio && !needVideo) {
      this.micPermState = 'granted';
      this.camPermState = 'granted';
      this.permBannerDismissed = true;
      this.updatePermissionBannerUi();
      return;
    }
    const applyAcquiredStream = async (stream: MediaStream) => {
      if (!this.localCameraStream) this.localCameraStream = new MediaStream();
      const audioTrack = stream.getAudioTracks()[0] || null;
      const videoTrack = stream.getVideoTracks()[0] || null;
      if (audioTrack) {
        this.localCameraStream.addTrack(audioTrack);
        this.localAudioEnabled = true;
        this.micPermState = 'granted';
        for (const peer of this.peers.values()) {
          if (!peer.pc) continue;
          const audioSender = peer.pc.getSenders().find((s) => s.track?.kind === 'audio');
          if (audioSender) {
            try {
              await audioSender.replaceTrack(audioTrack);
            } catch {
              // Ignore
            }
          } else {
            try {
              peer.pc.addTrack(audioTrack, this.localCameraStream);
              await this.requestNegotiation(peer.peerId, { forceEvenIfPolite: true });
            } catch {
              // Ignore
            }
          }
        }
      }
      if (videoTrack) {
        this.localCameraStream.addTrack(videoTrack);
        this.localVideoEnabled = true;
        this.camPermState = 'granted';
        await this.replaceOutgoingVideoTrack(videoTrack);
      }
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: needAudio ? { echoCancellation: true, noiseSuppression: true } : false,
        video: needVideo
          ? { facingMode: this.facingMode, width: { ideal: 640 }, height: { ideal: 480 } }
          : false,
      });
      await applyAcquiredStream(stream);
      this.permBannerDismissed = true;
      this.updateActiveRoomUi();
      void this.broadcastMediaState();
      this.callbacks.onToast('Mic and camera enabled.');
    } catch (err) {
      if (needAudio && needVideo) {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          await applyAcquiredStream(audioOnly);
          this.camPermState = 'denied';
          this.permBannerDismissed = false;
          this.updateActiveRoomUi();
          void this.broadcastMediaState();
          this.callbacks.onToast('Microphone enabled — camera is still blocked in browser settings.');
          return;
        } catch {
          // Fall through to blocked guidance
        }
      }
      if (this.isPermissionDeniedError(err)) {
        if (needAudio) this.micPermState = 'denied';
        if (needVideo) this.camPermState = 'denied';
      }
      this.permBannerDismissed = false;
      this.updatePermissionBannerUi();
      this.callbacks.onToast('Still blocked — allow access in your browser address bar settings.');
    }
  }

  private renderLobby(state: { participantCount: number; loading: boolean; error?: string }): void {
    this.lastLobbyState = state;
    const el = this.ensureOverlay();
    const titleLabel = this.roomTitle || 'Bitacorner Meeting';
    const countText = state.loading
      ? 'Checking room…'
      : state.participantCount === 0
      ? 'Ready to start — you will be first in the room'
      : state.participantCount === 1
      ? '1 person is already in this room'
      : `${state.participantCount} people are already in this room`;

    el.innerHTML = `
      <div class="bc-meet-lobby">
        <div class="bc-meet-lobby-card">
          <div class="bc-meet-lobby-top">
            <span class="bc-meet-pill">In-App Video Room</span>
            <button type="button" class="bc-meet-icon-close" id="bc-meet-lobby-close" aria-label="Close meeting">✕</button>
          </div>
          <h2 class="bc-meet-lobby-title">${esc(titleLabel)}</h2>
          <p class="bc-meet-lobby-sub">${esc(countText)}</p>
          ${state.error ? `<div class="bc-meet-error">${esc(state.error)}</div>` : ''}
          ${this.buildPermissionBannerHtml(false)}

          <div class="bc-meet-field">
            <label for="bc-meet-name-input">Your name</label>
            <input
              id="bc-meet-name-input"
              type="text"
              maxlength="40"
              placeholder="Enter your name"
              value="${esc(this.displayName)}"
              autocomplete="name"
            >
          </div>

          <div class="bc-meet-lobby-toggles">
            <button type="button" class="bc-meet-toggle-btn ${this.localAudioEnabled ? 'is-on' : 'is-off'}" id="bc-meet-lobby-mic">
              ${this.localAudioEnabled ? ICON_MIC_ON : ICON_MIC_OFF}
              <span>${this.localAudioEnabled ? 'Mic On' : 'Mic Off'}</span>
            </button>
            <button type="button" class="bc-meet-toggle-btn ${this.localVideoEnabled ? 'is-on' : 'is-off'}" id="bc-meet-lobby-cam">
              ${this.localVideoEnabled ? ICON_CAM_ON : ICON_CAM_OFF}
              <span>${this.localVideoEnabled ? 'Camera On' : 'Camera Off'}</span>
            </button>
          </div>

          <button type="button" class="btn primary bc-meet-join-btn" id="bc-meet-join-btn">Join Meeting</button>
          <button type="button" class="btn bc-meet-copy-lobby-btn" id="bc-meet-lobby-copy">
            ${ICON_COPY}<span>Copy Invite Link</span>
          </button>
          <p class="bc-meet-lobby-note">Runs directly inside Bitacorner — no outside meeting apps or sign-in needed.</p>
        </div>
      </div>
    `;

    document.getElementById('bc-meet-lobby-close')?.addEventListener('click', () => {
      void this.leave();
    });
    document.getElementById('bc-meet-perm-retry')?.addEventListener('click', () => {
      void this.retryPermissionsFromLobby();
    });
    document.getElementById('bc-meet-lobby-mic')?.addEventListener('click', () => {
      this.localAudioEnabled = !this.localAudioEnabled;
      const nameInput = document.getElementById('bc-meet-name-input') as HTMLInputElement | null;
      if (nameInput) this.displayName = nameInput.value.trim();
      this.renderLobby(state);
    });
    document.getElementById('bc-meet-lobby-cam')?.addEventListener('click', () => {
      this.localVideoEnabled = !this.localVideoEnabled;
      const nameInput = document.getElementById('bc-meet-name-input') as HTMLInputElement | null;
      if (nameInput) this.displayName = nameInput.value.trim();
      this.renderLobby(state);
    });
    document.getElementById('bc-meet-lobby-copy')?.addEventListener('click', async () => {
      const shareUrl = this.getMeetingShareUrl();
      const ok = await this.callbacks.copyText(shareUrl);
      this.callbacks.onToast(ok ? 'Meeting link copied' : shareUrl);
    });
    document.getElementById('bc-meet-join-btn')?.addEventListener('click', async () => {
      const nameInput = document.getElementById('bc-meet-name-input') as HTMLInputElement | null;
      const entered = (nameInput?.value || '').trim().slice(0, 40);
      this.displayName = entered || 'Guest';
      try {
        window.localStorage.setItem(GUEST_NAME_KEY, this.displayName);
      } catch {
        // Ignore storage restrictions
      }
      const btn = document.getElementById('bc-meet-join-btn') as HTMLButtonElement | null;
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Joining…';
      }
      await this.enterActiveMeeting();
    });
  }

  private async acquireLocalMedia(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.localAudioEnabled = false;
      this.localVideoEnabled = false;
      this.mediaNotice = 'Camera/mic unavailable in this browser — joined in listen & chat mode.';
      return;
    }

    if (!this.localAudioEnabled && !this.localVideoEnabled) {
      return;
    }

    try {
      this.localCameraStream = await navigator.mediaDevices.getUserMedia({
        audio: this.localAudioEnabled ? { echoCancellation: true, noiseSuppression: true } : false,
        video: this.localVideoEnabled
          ? { facingMode: this.facingMode, width: { ideal: 640 }, height: { ideal: 480 } }
          : false,
      });
      if (this.localAudioEnabled) this.micPermState = 'granted';
      if (this.localVideoEnabled) this.camPermState = 'granted';
    } catch (err) {
      if (this.localVideoEnabled && this.localAudioEnabled) {
        try {
          this.localCameraStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          this.localVideoEnabled = false;
          this.micPermState = 'granted';
          if (this.isPermissionDeniedError(err)) {
            this.camPermState = 'denied';
            this.permBannerDismissed = false;
          }
          this.mediaNotice = 'Camera unavailable — joined with audio only.';
          return;
        } catch (audioErr) {
          if (this.isPermissionDeniedError(audioErr)) {
            this.micPermState = 'denied';
          }
        }
      }
      if (this.isPermissionDeniedError(err)) {
        if (this.localAudioEnabled) this.micPermState = 'denied';
        if (this.localVideoEnabled) this.camPermState = 'denied';
        this.permBannerDismissed = false;
      }
      this.localAudioEnabled = false;
      this.localVideoEnabled = false;
      this.mediaNotice = 'Mic/camera permission denied — joined in view & chat mode.';
    }
  }

  private getActiveOutgoingVideoTrack(): MediaStreamTrack | null {
    if (this.localScreenSharing && this.screenStream) {
      return this.screenStream.getVideoTracks()[0] || null;
    }
    if (this.localVideoEnabled && this.localCameraStream) {
      return this.localCameraStream.getVideoTracks()[0] || null;
    }
    return null;
  }

  private getActiveOutgoingAudioTrack(): MediaStreamTrack | null {
    if (this.localCameraStream) {
      return this.localCameraStream.getAudioTracks()[0] || null;
    }
    return null;
  }

  private async enterActiveMeeting(): Promise<void> {
    await this.acquireLocalMedia();
    if (this.phase === 'idle') return;

    try {
      const joinRes = await fetch(apiUrl(`/api/meetings/${encodeURIComponent(this.roomId)}/join`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: this.displayName || 'Guest',
          title: this.roomTitle,
          uid: this.callbacks.getDefaultUid(),
          media: {
            audioEnabled: this.localAudioEnabled,
            videoEnabled: this.localVideoEnabled,
            screenSharing: this.localScreenSharing,
          },
        }),
      });
      const data = (await joinRes.json()) as {
        peerId?: string;
        peerToken?: string;
        snapshot?: MeetingSnapshotPayload;
        error?: string;
      };
      if (!joinRes.ok || !data.peerId || !data.peerToken || !data.snapshot) {
        this.stopLocalMedia();
        this.renderLobby({
          participantCount: 0,
          loading: false,
          error: data.error || 'Could not join meeting room.',
        });
        return;
      }

      this.peerId = data.peerId;
      this.peerToken = data.peerToken;
      this.roomTitle = data.snapshot.title || this.roomTitle;
      this.phase = 'active';
      this.startedAtMs = Date.now();
      this.resetDiagnostics();
      this.applySnapshot(data.snapshot, { reconcileRemovals: true });
      this.renderActiveRoom();
      this.startDurationTimer();
      this.connectEventStream();
      this.bindPageHideLeave();
      if (this.mediaNotice) {
        this.callbacks.onToast(this.mediaNotice);
      }
    } catch {
      this.stopLocalMedia();
      this.renderLobby({
        participantCount: 0,
        loading: false,
        error: 'Network error while joining the meeting. Please try again.',
      });
    }
  }

  private bindPageHideLeave(): void {
    this.unbindPageHideLeave();
    this.pageHideHandler = () => {
      if (!this.roomId || !this.peerId || !this.peerToken) return;
      try {
        void fetch(apiUrl(`/api/meetings/${encodeURIComponent(this.roomId)}/leave`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ peerId: this.peerId, peerToken: this.peerToken }),
          keepalive: true,
        });
      } catch {
        // Best-effort beacon
      }
    };
    window.addEventListener('pagehide', this.pageHideHandler);
  }

  private unbindPageHideLeave(): void {
    if (this.pageHideHandler) {
      window.removeEventListener('pagehide', this.pageHideHandler);
      this.pageHideHandler = null;
    }
  }

  private startDurationTimer(): void {
    if (this.durationTimer !== null) globalThis.clearInterval(this.durationTimer);
    this.durationTimer = globalThis.setInterval(() => {
      const timerEl = document.getElementById('bc-meet-timer');
      if (timerEl) {
        timerEl.textContent = formatCallDuration((Date.now() - this.startedAtMs) / 1000);
      }
    }, 1000);
  }

  private resetDiagnostics(): void {
    this.diagnostics = {
      offerSent: 0,
      offerFailed: 0,
      offerRollbacks: 0,
      offerDroppedStale: 0,
      answerSent: 0,
      answerFailed: 0,
      iceRestartScheduled: 0,
      iceRestartAttempted: 0,
      iceRestartSucceeded: 0,
      iceRestartExhausted: 0,
      iceRestartCancelled: 0,
      localIceSent: 0,
      localIceFailed: 0,
      remoteIceAdded: 0,
      remoteIceQueued: 0,
      remoteIceFailed: 0,
      remoteIceDroppedStale: 0,
      peersRemovedBySnapshot: 0,
      peersRemovedByLeave: 0,
      staleCallbacksIgnored: 0,
      lastReconnectOutcome: 'none',
    };
  }

  public getConnectionDiagnostics(): MeetingConnectionDiagnostics {
    return { ...this.diagnostics };
  }

  private clearPeerDisconnectTimer(peer: RemotePeerState): void {
    if (peer.disconnectTimer !== null) {
      globalThis.clearTimeout(peer.disconnectTimer);
      peer.disconnectTimer = null;
    }
  }

  private clearPeerRestartTimer(peer: RemotePeerState, countCancel = false): void {
    if (peer.iceRestartRetryTimer !== null) {
      globalThis.clearTimeout(peer.iceRestartRetryTimer);
      peer.iceRestartRetryTimer = null;
      if (countCancel) {
        this.diagnostics.iceRestartCancelled += 1;
      }
    }
  }

  private isCurrentPeerPc(peerId: string, peer: RemotePeerState, pc: RTCPeerConnection | null): boolean {
    return (
      this.phase === 'active' &&
      !peer.disposed &&
      this.peers.get(peerId) === peer &&
      pc !== null &&
      peer.pc === pc
    );
  }

  private disposePeer(peerId: string, peer: RemotePeerState): void {
    peer.disposed = true;
    this.clearPeerDisconnectTimer(peer);
    this.clearPeerRestartTimer(peer, true);
    peer.pendingIce.length = 0;
    peer.negotiating = false;
    peer.pendingNegotiation = false;
    peer.pendingIceRestart = false;
    peer.pendingForceNegotiate = false;
    peer.needsOfferRecovery = false;
    peer.pendingIceRestartOfferSeq = null;
    peer.activeOfferSeq += 1;
    peer.connectionState = 'closed';
    const pc = peer.pc;
    peer.pc = null;
    if (pc) {
      try {
        pc.close();
      } catch {
        // Ignore close error on already-closed peer
      }
    }
    peer.stream = null;
    if (this.peers.get(peerId) === peer) {
      this.peers.delete(peerId);
    }
  }

  private createRemotePeerState(p: {
    peerId: string;
    name: string;
    uid?: string;
    media: PeerMediaState;
  }): RemotePeerState {
    return {
      peerId: p.peerId,
      name: p.name,
      uid: p.uid,
      media: { ...p.media },
      stream: null,
      pc: null,
      pendingIce: [],
      connectionState: 'connecting',
      negotiating: false,
      pendingNegotiation: false,
      pendingIceRestart: false,
      pendingForceNegotiate: false,
      needsOfferRecovery: false,
      disconnectTimer: null,
      iceRestartRetryTimer: null,
      iceRestartAttempts: 0,
      consecutiveIceFailures: 0,
      activeOfferSeq: 0,
      pendingIceRestartOfferSeq: null,
      disposed: false,
    };
  }

  private applySnapshot(
    snapshot: MeetingSnapshotPayload,
    options?: { reconcileRemovals?: boolean }
  ): { addedPeerIds: string[]; removedPeerIds: string[]; messagesAdded: boolean } {
    const addedPeerIds: string[] = [];
    const removedPeerIds: string[] = [];
    const activeIds = new Set<string>();
    const reconcileRemovals = options?.reconcileRemovals ?? true;
    let messagesAdded = false;

    for (const p of snapshot.participants) {
      if (p.peerId === this.peerId) continue;
      activeIds.add(p.peerId);
      const existing = this.peers.get(p.peerId);
      if (!existing || existing.disposed) {
        if (existing) {
          this.disposePeer(p.peerId, existing);
        }
        this.peers.set(p.peerId, this.createRemotePeerState(p));
        addedPeerIds.push(p.peerId);
      } else {
        existing.name = p.name;
        existing.media = { ...p.media };
      }
    }

    if (reconcileRemovals) {
      for (const [peerId, peer] of Array.from(this.peers.entries())) {
        if (!activeIds.has(peerId)) {
          this.disposePeer(peerId, peer);
          removedPeerIds.push(peerId);
          this.diagnostics.peersRemovedBySnapshot += 1;
        }
      }
    }

    for (const msg of snapshot.messages) {
      if (!this.messageIds.has(msg.id)) {
        this.messageIds.add(msg.id);
        this.messages.push(msg);
        messagesAdded = true;
      }
    }

    return { addedPeerIds, removedPeerIds, messagesAdded };
  }

  private async reconcileFromServer(
    sourceSymbol: symbol,
    reconnectStream: boolean
  ): Promise<void> {
    if (this.phase !== 'active' || this.activeEsSymbol !== sourceSymbol || this.isReconciling) {
      return;
    }
    this.isReconciling = true;
    try {
      const qs = new URLSearchParams({
        peerId: this.peerId,
        token: this.peerToken,
      });
      const res = await fetch(
        apiUrl(`/api/meetings/${encodeURIComponent(this.roomId)}/snapshot?${qs.toString()}`),
        { cache: 'no-store' }
      );
      if (this.phase !== 'active' || this.activeEsSymbol !== sourceSymbol) return;

      if (res.status === 403) {
        this.diagnostics.lastReconnectOutcome = 'session_expired';
        this.callbacks.onToast('Meeting session expired — please rejoin.');
        await this.leave();
        return;
      }
      if (!res.ok) {
        this.diagnostics.lastReconnectOutcome = 'http_error';
        this.callbacks.onToast('Connection interrupted — retrying room sync…');
        return;
      }

      const data = (await res.json()) as { snapshot?: MeetingSnapshotPayload };
      if (!data.snapshot || this.phase !== 'active' || this.activeEsSymbol !== sourceSymbol) {
        return;
      }

      const diff = this.applySnapshot(data.snapshot, { reconcileRemovals: true });
      this.reconnectAttempt = 0;
      this.diagnostics.lastReconnectOutcome = 'reconciled';
      this.updateActiveRoomUi();
      if (diff.messagesAdded) {
        this.renderChatMessages();
      }

      const currentPeerIds = Array.from(this.peers.keys());
      for (const remotePeerId of currentPeerIds) {
        const peer = this.peers.get(remotePeerId);
        if (!peer || peer.disposed || this.phase !== 'active' || this.activeEsSymbol !== sourceSymbol) {
          continue;
        }
        const isOfferer = this.shouldInitiateOffer(remotePeerId);
        if (!peer.pc) {
          await this.ensurePeerConnection(remotePeerId, isOfferer);
        } else if (
          peer.needsOfferRecovery ||
          (isOfferer && (peer.connectionState === 'failed' || peer.connectionState === 'disconnected'))
        ) {
          await this.requestNegotiation(remotePeerId, {
            iceRestart: isOfferer && (peer.connectionState === 'failed' || peer.connectionState === 'disconnected'),
            forceEvenIfPolite: peer.needsOfferRecovery && !isOfferer,
          });
        }
      }

      if (reconnectStream && this.phase === 'active' && this.activeEsSymbol === sourceSymbol) {
        this.connectEventStream();
      }
    } catch {
      if (this.phase === 'active' && this.activeEsSymbol === sourceSymbol) {
        this.diagnostics.lastReconnectOutcome = 'network_error';
        this.callbacks.onToast('Could not sync meeting room — retrying…');
      }
    } finally {
      this.isReconciling = false;
    }
  }

  private connectEventStream(): void {
    if (this.reconnectTimer !== null) {
      globalThis.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }
    const currentEventSourceId = Symbol();
    this.activeEsSymbol = currentEventSourceId;

    const qs = new URLSearchParams({
      peerId: this.peerId,
      token: this.peerToken,
    });
    const es = new EventSource(
      apiUrl(`/api/meetings/${encodeURIComponent(this.roomId)}/events?${qs.toString()}`)
    );
    this.eventSource = es;

    es.onopen = () => {
      if (this.activeEsSymbol !== currentEventSourceId || this.phase !== 'active') return;
      this.reconnectAttempt = 0;
    };

    es.onerror = () => {
      if (this.activeEsSymbol !== currentEventSourceId || this.phase !== 'active') return;
      const shouldReplaceStream = es.readyState === 2;
      const delayMs = Math.min(1000 * 2 ** this.reconnectAttempt, 8000);
      this.reconnectAttempt = Math.min(this.reconnectAttempt + 1, 5);
      if (this.reconnectTimer !== null) {
        globalThis.clearTimeout(this.reconnectTimer);
      }
      this.reconnectTimer = globalThis.setTimeout(() => {
        this.reconnectTimer = null;
        void this.reconcileFromServer(currentEventSourceId, shouldReplaceStream);
      }, delayMs);
    };

    es.addEventListener('init', (ev) => {
      if (this.activeEsSymbol !== currentEventSourceId || this.phase !== 'active') return;
      try {
        const snapshot = JSON.parse((ev as MessageEvent<string>).data) as MeetingSnapshotPayload;
        this.reconnectAttempt = 0;
        const diff = this.applySnapshot(snapshot, { reconcileRemovals: true });
        this.updateActiveRoomUi();
        if (diff.messagesAdded) {
          this.renderChatMessages();
        }
        const currentPeerIds = Array.from(this.peers.keys());
        for (const remotePeerId of currentPeerIds) {
          const peer = this.peers.get(remotePeerId);
          if (!peer || peer.disposed) continue;
          const isOfferer = this.shouldInitiateOffer(remotePeerId);
          if (!peer.pc) {
            void this.ensurePeerConnection(remotePeerId, isOfferer);
          } else if (
            peer.needsOfferRecovery ||
            (isOfferer && (peer.connectionState === 'failed' || peer.connectionState === 'disconnected'))
          ) {
            void this.requestNegotiation(remotePeerId, {
              iceRestart: isOfferer && (peer.connectionState === 'failed' || peer.connectionState === 'disconnected'),
              forceEvenIfPolite: peer.needsOfferRecovery && !isOfferer,
            });
          }
        }
      } catch {
        // Ignore malformed event
      }
    });

    es.addEventListener('peer:joined', (ev) => {
      if (this.activeEsSymbol !== currentEventSourceId || this.phase !== 'active') return;
      try {
        const data = JSON.parse((ev as MessageEvent<string>).data) as {
          peer: { peerId: string; name: string; uid?: string; media: PeerMediaState };
        };
        if (!data.peer || data.peer.peerId === this.peerId) return;
        const existing = this.peers.get(data.peer.peerId);
        if (!existing || existing.disposed) {
          if (existing) this.disposePeer(data.peer.peerId, existing);
          this.peers.set(data.peer.peerId, this.createRemotePeerState(data.peer));
          this.callbacks.onToast(`${data.peer.name} joined`);
        }
        this.updateActiveRoomUi();
        void this.ensurePeerConnection(data.peer.peerId, this.shouldInitiateOffer(data.peer.peerId));
      } catch {
        // Ignore
      }
    });

    es.addEventListener('peer:left', (ev) => {
      if (this.activeEsSymbol !== currentEventSourceId || this.phase !== 'active') return;
      try {
        const data = JSON.parse((ev as MessageEvent<string>).data) as { peerId: string };
        const peer = this.peers.get(data.peerId);
        if (!peer) return;
        const departedName = peer.name;
        this.disposePeer(data.peerId, peer);
        this.diagnostics.peersRemovedByLeave += 1;
        this.callbacks.onToast(`${departedName} left`);
        this.updateActiveRoomUi();
      } catch {
        // Ignore
      }
    });

    es.addEventListener('peer:media', (ev) => {
      if (this.activeEsSymbol !== currentEventSourceId || this.phase !== 'active') return;
      try {
        const data = JSON.parse((ev as MessageEvent<string>).data) as {
          peerId: string;
          media: PeerMediaState;
        };
        const peer = this.peers.get(data.peerId);
        if (!peer) return;
        peer.media = { ...data.media };
        this.updateActiveRoomUi();
      } catch {
        // Ignore
      }
    });

    es.addEventListener('signal', (ev) => {
      if (this.activeEsSymbol !== currentEventSourceId || this.phase !== 'active') return;
      try {
        const data = JSON.parse((ev as MessageEvent<string>).data) as {
          fromPeerId: string;
          kind: 'offer' | 'answer' | 'ice';
          payload: RTCSessionDescriptionInit | RTCIceCandidateInit;
        };
        void this.handleIncomingSignal(data.fromPeerId, data.kind, data.payload);
      } catch {
        // Ignore
      }
    });

    es.addEventListener('chat:message', (ev) => {
      if (this.activeEsSymbol !== currentEventSourceId || this.phase !== 'active') return;
      try {
        const msg = JSON.parse((ev as MessageEvent<string>).data) as MeetingChatEntry;
        if (!msg?.id || this.messageIds.has(msg.id)) return;
        this.messageIds.add(msg.id);
        this.messages.push(msg);
        if (!this.chatOpen && msg.peerId !== this.peerId) {
          this.unreadCount += 1;
        }
        this.renderChatMessages();
        this.updateControlStates();
      } catch {
        // Ignore
      }
    });
  }

  private shouldInitiateOffer(remotePeerId: string): boolean {
    return this.peerId.localeCompare(remotePeerId) < 0;
  }

  private notifySignalFailure(kind: 'offer' | 'answer' | 'ice', reason: string): void {
    const now = Date.now();
    if (now - this.lastSignalErrorMs < 4000) return;
    this.lastSignalErrorMs = now;
    this.callbacks.onToast(`Connection signal (${kind}) failed: ${reason}`);
  }

  private scheduleIceRestartRetry(
    peerId: string,
    peer: RemotePeerState,
    expectedPc: RTCPeerConnection,
    options?: { iceRestart?: boolean; forceEvenIfPolite?: boolean }
  ): void {
    if (!this.isCurrentPeerPc(peerId, peer, expectedPc)) {
      this.diagnostics.staleCallbacksIgnored += 1;
      return;
    }
    if (peer.iceRestartRetryTimer !== null) {
      return; // Coalesce concurrent retry requests
    }
    if (peer.iceRestartAttempts >= this.maxIceRestartRetries) {
      this.diagnostics.iceRestartExhausted += 1;
      return;
    }
    const attemptIndex = peer.iceRestartAttempts;
    peer.iceRestartAttempts += 1;
    const delayMs = Math.min(
      this.iceRestartRetryBaseMs * 2 ** attemptIndex,
      this.iceRestartRetryMaxMs
    );
    this.diagnostics.iceRestartScheduled += 1;
    const useIceRestart = options?.iceRestart ?? true;
    const forceEvenIfPolite = Boolean(options?.forceEvenIfPolite);

    peer.iceRestartRetryTimer = globalThis.setTimeout(() => {
      peer.iceRestartRetryTimer = null;
      if (!this.isCurrentPeerPc(peerId, peer, expectedPc)) {
        this.diagnostics.staleCallbacksIgnored += 1;
        return;
      }
      if (expectedPc.signalingState === 'closed' || expectedPc.connectionState === 'connected') {
        return;
      }
      this.diagnostics.iceRestartAttempted += 1;
      void this.requestNegotiation(peerId, {
        iceRestart: useIceRestart,
        forceEvenIfPolite,
      });
    }, delayMs);
  }

  private async sendSignal(
    toPeerId: string,
    kind: 'offer' | 'answer' | 'ice',
    payload: unknown,
    shouldContinue?: () => boolean
  ): Promise<boolean> {
    if (!this.roomId || !this.peerId || !this.peerToken || this.phase !== 'active') return false;
    if (shouldContinue && !shouldContinue()) {
      this.diagnostics.staleCallbacksIgnored += 1;
      return false;
    }
    let lastReason = 'network error';
    for (let attempt = 1; attempt <= 2; attempt++) {
      if (this.phase !== 'active' || (shouldContinue && !shouldContinue())) {
        this.diagnostics.staleCallbacksIgnored += 1;
        return false;
      }
      try {
        const res = await fetch(apiUrl(`/api/meetings/${encodeURIComponent(this.roomId)}/signal`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            peerId: this.peerId,
            peerToken: this.peerToken,
            toPeerId,
            kind,
            payload,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { delivered?: boolean };
          if (data.delivered === true || data.delivered === undefined) {
            return true;
          }
          lastReason = 'peer temporarily unreachable';
        } else {
          lastReason = `server status ${res.status}`;
        }
      } catch {
        lastReason = 'network error';
      }
      if (attempt < 2) {
        if (this.signalRetryDelayMs > 0) {
          await new Promise((r) => globalThis.setTimeout(r, this.signalRetryDelayMs));
        }
        if (this.phase !== 'active' || (shouldContinue && !shouldContinue())) {
          this.diagnostics.staleCallbacksIgnored += 1;
          return false;
        }
      }
    }
    if (this.phase === 'active' && (!shouldContinue || shouldContinue())) {
      this.notifySignalFailure(kind, lastReason);
    }
    return false;
  }

  private async ensurePeerConnection(remotePeerId: string, sendOffer: boolean): Promise<RTCPeerConnection | null> {
    const peer = this.peers.get(remotePeerId);
    if (!peer || peer.disposed || this.phase !== 'active') return null;
    if (peer.pc) return peer.pc;

    const iceServers = await fetchTurnIceServers({
      endpointUrl: apiUrl('/api/turn/credentials'),
      flow: 'meeting',
      roomId: this.roomId,
      peerId: this.peerId,
      peerToken: this.peerToken,
    });
    if (this.phase !== 'active' || peer.disposed || this.peers.get(remotePeerId) !== peer) {
      this.diagnostics.staleCallbacksIgnored += 1;
      return null;
    }
    if (peer.pc) return peer.pc;

    const pc = new RTCPeerConnection({ iceServers });
    peer.pc = pc;

    const remoteStream = new MediaStream();
    peer.stream = remoteStream;

    const audioTrack = this.getActiveOutgoingAudioTrack();
    if (audioTrack) {
      pc.addTrack(audioTrack, this.localCameraStream || new MediaStream([audioTrack]));
    }
    const videoTrack = this.getActiveOutgoingVideoTrack();
    if (videoTrack) {
      const ownerStream = this.localScreenSharing ? this.screenStream : this.localCameraStream;
      pc.addTrack(videoTrack, ownerStream || new MediaStream([videoTrack]));
    }

    pc.addEventListener('icecandidate', (ev) => {
      if (!this.isCurrentPeerPc(remotePeerId, peer, pc)) {
        this.diagnostics.staleCallbacksIgnored += 1;
        return;
      }
      if (ev.candidate) {
        const candidateJson = ev.candidate.toJSON();
        void this.sendSignal(
          remotePeerId,
          'ice',
          candidateJson,
          () => this.isCurrentPeerPc(remotePeerId, peer, pc)
        ).then((delivered) => {
          if (!this.isCurrentPeerPc(remotePeerId, peer, pc)) {
            this.diagnostics.staleCallbacksIgnored += 1;
            return;
          }
          if (delivered) {
            this.diagnostics.localIceSent += 1;
            peer.consecutiveIceFailures = 0;
          } else {
            this.diagnostics.localIceFailed += 1;
            peer.consecutiveIceFailures += 1;
            if (
              this.shouldInitiateOffer(remotePeerId) &&
              peer.consecutiveIceFailures >= 2 &&
              pc.connectionState !== 'connected'
            ) {
              this.scheduleIceRestartRetry(remotePeerId, peer, pc, { iceRestart: true });
            }
          }
        });
      }
    });

    pc.addEventListener('track', (ev) => {
      if (!this.isCurrentPeerPc(remotePeerId, peer, pc)) {
        this.diagnostics.staleCallbacksIgnored += 1;
        return;
      }
      const incoming = ev.streams[0];
      if (incoming) {
        peer.stream = incoming;
      } else {
        remoteStream.addTrack(ev.track);
        peer.stream = remoteStream;
      }
      this.syncVideoElement(remotePeerId);
      this.updateActiveRoomUi();
    });

    pc.addEventListener('connectionstatechange', () => {
      if (!this.isCurrentPeerPc(remotePeerId, peer, pc)) {
        this.diagnostics.staleCallbacksIgnored += 1;
        return;
      }
      peer.connectionState = pc.connectionState;
      if (pc.connectionState === 'connected') {
        this.clearPeerDisconnectTimer(peer);
        this.clearPeerRestartTimer(peer, true);
        peer.needsOfferRecovery = false;
        peer.iceRestartAttempts = 0;
        peer.consecutiveIceFailures = 0;
      } else if (pc.connectionState === 'failed') {
        this.clearPeerDisconnectTimer(peer);
        this.callbacks.onToast(`Reconnecting connection with ${peer.name}…`);
        if (this.shouldInitiateOffer(remotePeerId)) {
          void this.requestNegotiation(remotePeerId, { iceRestart: true });
        }
      } else if (pc.connectionState === 'disconnected') {
        if (peer.disconnectTimer === null && this.shouldInitiateOffer(remotePeerId)) {
          peer.disconnectTimer = globalThis.setTimeout(() => {
            peer.disconnectTimer = null;
            if (
              this.isCurrentPeerPc(remotePeerId, peer, pc) &&
              (pc.connectionState === 'disconnected' || pc.connectionState === 'failed')
            ) {
              this.callbacks.onToast(`Reconnecting connection with ${peer.name}…`);
              void this.requestNegotiation(remotePeerId, { iceRestart: true });
            }
          }, this.disconnectGraceMs);
        }
      }
      this.updateActiveRoomUi();
    });

    if (sendOffer) {
      await this.requestNegotiation(remotePeerId);
    }

    return pc;
  }

  private async requestNegotiation(
    remotePeerId: string,
    options?: { iceRestart?: boolean; forceEvenIfPolite?: boolean }
  ): Promise<void> {
    const peer = this.peers.get(remotePeerId);
    const pc = peer?.pc;
    if (!peer || !pc || !this.isCurrentPeerPc(remotePeerId, peer, pc) || pc.signalingState === 'closed') {
      return;
    }

    const isOfferer = this.shouldInitiateOffer(remotePeerId);
    const iceRestart = Boolean(options?.iceRestart);
    const forceEvenIfPolite = Boolean(options?.forceEvenIfPolite);

    if (!isOfferer && !forceEvenIfPolite) {
      return;
    }

    if (peer.negotiating || pc.signalingState !== 'stable') {
      peer.pendingNegotiation = true;
      if (iceRestart) peer.pendingIceRestart = true;
      if (forceEvenIfPolite) peer.pendingForceNegotiate = true;
      return;
    }

    peer.negotiating = true;
    try {
      let useIceRestart = iceRestart;
      let useForcePolite = forceEvenIfPolite;
      while (this.isCurrentPeerPc(remotePeerId, peer, pc)) {
        if (pc.signalingState !== 'stable') {
          peer.pendingNegotiation = true;
          if (useIceRestart) peer.pendingIceRestart = true;
          if (useForcePolite) peer.pendingForceNegotiate = true;
          break;
        }
        peer.pendingNegotiation = false;
        peer.pendingIceRestart = false;
        peer.pendingForceNegotiate = false;

        const offerSeq = peer.activeOfferSeq + 1;
        peer.activeOfferSeq = offerSeq;
        peer.pendingIceRestartOfferSeq = useIceRestart ? offerSeq : null;

        const offer = await pc.createOffer({
          ...(useIceRestart ? { iceRestart: true } : {}),
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        if (!this.isCurrentPeerPc(remotePeerId, peer, pc) || peer.activeOfferSeq !== offerSeq) {
          this.diagnostics.offerDroppedStale += 1;
          break;
        }
        await pc.setLocalDescription(offer);
        if (!this.isCurrentPeerPc(remotePeerId, peer, pc) || peer.activeOfferSeq !== offerSeq) {
          this.diagnostics.offerDroppedStale += 1;
          break;
        }
        const delivered = await this.sendSignal(
          remotePeerId,
          'offer',
          {
            type: offer.type,
            sdp: offer.sdp,
          },
          () => this.isCurrentPeerPc(remotePeerId, peer, pc) && peer.activeOfferSeq === offerSeq
        );
        if (!this.isCurrentPeerPc(remotePeerId, peer, pc)) {
          this.diagnostics.offerDroppedStale += 1;
          break;
        }
        if (peer.activeOfferSeq !== offerSeq) {
          // Superseded by glare rollback or accepted remote answer while sendSignal was in flight
          this.diagnostics.offerDroppedStale += 1;
          break;
        }
        if (!delivered) {
          this.diagnostics.offerFailed += 1;
          peer.needsOfferRecovery = true;
          const postFailState = pc.signalingState as RTCSignalingState;
          if (postFailState === 'have-local-offer') {
            try {
              await pc.setLocalDescription({ type: 'rollback' });
              this.diagnostics.offerRollbacks += 1;
            } catch {
              // Ignore rollback failure if state shifted concurrently
            }
          }
          if (peer.activeOfferSeq === offerSeq) {
            peer.activeOfferSeq += 1;
            peer.pendingIceRestartOfferSeq = null;
          }
          if (useIceRestart && (isOfferer || useForcePolite)) {
            this.scheduleIceRestartRetry(remotePeerId, peer, pc, {
              iceRestart: true,
              forceEvenIfPolite: useForcePolite,
            });
          }
          break;
        }
        this.diagnostics.offerSent += 1;
        if (useIceRestart) {
          this.diagnostics.iceRestartSucceeded += 1;
          this.clearPeerRestartTimer(peer, true);
        }
        peer.needsOfferRecovery = false;
        if (!peer.pendingNegotiation || (pc.signalingState as RTCSignalingState) !== 'stable') {
          break;
        }
        useIceRestart = peer.pendingIceRestart;
        useForcePolite = peer.pendingForceNegotiate;
      }
    } catch {
      if (this.isCurrentPeerPc(remotePeerId, peer, pc)) {
        this.diagnostics.offerFailed += 1;
        peer.needsOfferRecovery = true;
        if (iceRestart && (isOfferer || forceEvenIfPolite)) {
          this.scheduleIceRestartRetry(remotePeerId, peer, pc, {
            iceRestart: true,
            forceEvenIfPolite,
          });
        }
      }
    } finally {
      peer.negotiating = false;
    }
  }

  private async handleIncomingSignal(
    fromPeerId: string,
    kind: 'offer' | 'answer' | 'ice',
    payload: RTCSessionDescriptionInit | RTCIceCandidateInit
  ): Promise<void> {
    if (this.phase !== 'active' || fromPeerId === this.peerId) return;
    let peer = this.peers.get(fromPeerId);
    if (!peer || peer.disposed) {
      if (peer) this.disposePeer(fromPeerId, peer);
      peer = this.createRemotePeerState({
        peerId: fromPeerId,
        name: 'Participant',
        media: { audioEnabled: true, videoEnabled: true, screenSharing: false },
      });
      this.peers.set(fromPeerId, peer);
      this.updateActiveRoomUi();
    }
    const targetPeer = peer;
    const pc = await this.ensurePeerConnection(fromPeerId, false);
    if (!pc || !this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
      this.diagnostics.staleCallbacksIgnored += 1;
      return;
    }

    if (kind === 'offer') {
      try {
        const isGlaring = pc.signalingState === 'have-local-offer' || targetPeer.negotiating;
        const polite = !this.shouldInitiateOffer(fromPeerId);
        if (isGlaring && !polite) {
          return; // Impolite peer ignores colliding incoming offer
        }
        if (isGlaring && polite) {
          // Invalidate any pending local offer sequence so an in-flight failed send cannot roll back remote offer
          targetPeer.activeOfferSeq += 1;
          targetPeer.pendingIceRestartOfferSeq = null;
          this.clearPeerRestartTimer(targetPeer, true);
          if (pc.signalingState === 'have-local-offer') {
            await pc.setLocalDescription({ type: 'rollback' });
            this.diagnostics.offerRollbacks += 1;
          }
          if (!this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
            this.diagnostics.staleCallbacksIgnored += 1;
            return;
          }
          targetPeer.pendingNegotiation = true;
          targetPeer.pendingForceNegotiate = true;
        }
        await pc.setRemoteDescription(new RTCSessionDescription(payload as RTCSessionDescriptionInit));
        if (!this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
          this.diagnostics.staleCallbacksIgnored += 1;
          return;
        }
        await this.flushPendingIce(targetPeer, pc);
        if (!this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
          this.diagnostics.staleCallbacksIgnored += 1;
          return;
        }
        const answer = await pc.createAnswer();
        if (!this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
          this.diagnostics.staleCallbacksIgnored += 1;
          return;
        }
        await pc.setLocalDescription(answer);
        if (!this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
          this.diagnostics.staleCallbacksIgnored += 1;
          return;
        }
        const delivered = await this.sendSignal(
          fromPeerId,
          'answer',
          {
            type: answer.type,
            sdp: answer.sdp,
          },
          () => this.isCurrentPeerPc(fromPeerId, targetPeer, pc)
        );
        if (!this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
          this.diagnostics.staleCallbacksIgnored += 1;
          return;
        }
        if (!delivered) {
          this.diagnostics.answerFailed += 1;
          targetPeer.needsOfferRecovery = true;
          this.scheduleIceRestartRetry(fromPeerId, targetPeer, pc, {
            iceRestart: true,
            forceEvenIfPolite: true,
          });
        } else {
          this.diagnostics.answerSent += 1;
          if (targetPeer.pendingNegotiation && pc.signalingState === 'stable') {
            void this.requestNegotiation(fromPeerId, {
              iceRestart: targetPeer.pendingIceRestart,
              forceEvenIfPolite: targetPeer.pendingForceNegotiate,
            });
          }
        }
      } catch {
        // Ignore stale offer race
      }
      return;
    }

    if (kind === 'answer') {
      try {
        if (pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(payload as RTCSessionDescriptionInit));
          if (!this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
            this.diagnostics.staleCallbacksIgnored += 1;
            return;
          }
          // Invalidate pending offer sequence so a late failed-send resolution cannot roll back a completed negotiation
          targetPeer.activeOfferSeq += 1;
          targetPeer.pendingIceRestartOfferSeq = null;
          targetPeer.needsOfferRecovery = false;
          await this.flushPendingIce(targetPeer, pc);
          if (!this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
            this.diagnostics.staleCallbacksIgnored += 1;
            return;
          }
          if (targetPeer.pendingNegotiation && (pc.signalingState as RTCSignalingState) === 'stable') {
            void this.requestNegotiation(fromPeerId, {
              iceRestart: targetPeer.pendingIceRestart,
              forceEvenIfPolite: targetPeer.pendingForceNegotiate,
            });
          }
        }
      } catch {
        // Ignore stale answer
      }
      return;
    }

    if (kind === 'ice') {
      const candidate = payload as RTCIceCandidateInit;
      if (pc.remoteDescription) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
          if (this.isCurrentPeerPc(fromPeerId, targetPeer, pc)) {
            this.diagnostics.remoteIceAdded += 1;
          }
        } catch {
          this.diagnostics.remoteIceFailed += 1;
        }
      } else if (targetPeer.pendingIce.length < this.maxPendingIceCandidates) {
        targetPeer.pendingIce.push(candidate);
        this.diagnostics.remoteIceQueued += 1;
      } else {
        this.diagnostics.remoteIceDroppedStale += 1;
      }
    }
  }

  private async flushPendingIce(peer: RemotePeerState, expectedPc: RTCPeerConnection): Promise<void> {
    if (!this.isCurrentPeerPc(peer.peerId, peer, expectedPc) || !expectedPc.remoteDescription) {
      return;
    }
    while (peer.pendingIce.length > 0) {
      if (!this.isCurrentPeerPc(peer.peerId, peer, expectedPc)) {
        this.diagnostics.remoteIceDroppedStale += peer.pendingIce.length;
        peer.pendingIce.length = 0;
        return;
      }
      const c = peer.pendingIce.shift()!;
      try {
        await expectedPc.addIceCandidate(new RTCIceCandidate(c));
        this.diagnostics.remoteIceAdded += 1;
      } catch {
        this.diagnostics.remoteIceFailed += 1;
      }
    }
  }

  private async broadcastMediaState(): Promise<void> {
    if (!this.roomId || !this.peerId || !this.peerToken) return;
    try {
      await fetch(apiUrl(`/api/meetings/${encodeURIComponent(this.roomId)}/media`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          peerId: this.peerId,
          peerToken: this.peerToken,
          media: {
            audioEnabled: this.localAudioEnabled,
            videoEnabled: this.localVideoEnabled,
            screenSharing: this.localScreenSharing,
          },
        }),
      });
    } catch {
      // Ignore transient failure
    }
  }

  private async replaceOutgoingVideoTrack(newTrack: MediaStreamTrack | null): Promise<void> {
    for (const peer of this.peers.values()) {
      if (!peer.pc) continue;
      const sender = peer.pc.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) {
        try {
          await sender.replaceTrack(newTrack);
        } catch {
          // Ignore
        }
      } else if (newTrack) {
        try {
          const owner = this.localScreenSharing ? this.screenStream : this.localCameraStream;
          peer.pc.addTrack(newTrack, owner || new MediaStream([newTrack]));
          await this.requestNegotiation(peer.peerId, { forceEvenIfPolite: true });
        } catch {
          // Ignore
        }
      }
    }
  }

  private async toggleMic(): Promise<void> {
    if (!this.localCameraStream?.getAudioTracks().length && !this.localAudioEnabled) {
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const track = audioStream.getAudioTracks()[0];
          if (track) {
            this.micPermState = 'granted';
            if (!this.localCameraStream) this.localCameraStream = new MediaStream();
            this.localCameraStream.addTrack(track);
            this.localAudioEnabled = true;
            for (const peer of this.peers.values()) {
              if (!peer.pc) continue;
              const audioSender = peer.pc.getSenders().find((s) => s.track?.kind === 'audio');
              if (audioSender) {
                try {
                  await audioSender.replaceTrack(track);
                } catch {
                  // Ignore
                }
              } else {
                try {
                  peer.pc.addTrack(track, this.localCameraStream);
                  await this.requestNegotiation(peer.peerId, { forceEvenIfPolite: true });
                } catch {
                  // Ignore
                }
              }
            }
          }
        } catch (err) {
          if (this.isPermissionDeniedError(err)) {
            this.micPermState = 'denied';
            this.permBannerDismissed = false;
            this.updatePermissionBannerUi();
            this.callbacks.onToast('Microphone is blocked — allow it in your browser address bar, then tap Retry.');
          } else {
            this.callbacks.onToast('Could not access microphone');
          }
          return;
        }
      }
    } else {
      this.localAudioEnabled = !this.localAudioEnabled;
      this.localCameraStream?.getAudioTracks().forEach((t) => {
        t.enabled = this.localAudioEnabled;
      });
    }
    this.updateActiveRoomUi();
    void this.broadcastMediaState();
  }

  private async toggleCamera(): Promise<void> {
    if (this.localScreenSharing) {
      this.stopScreenShare();
    }
    const existing = this.localCameraStream?.getVideoTracks()[0];
    if (!existing && !this.localVideoEnabled) {
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const camStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: this.facingMode, width: { ideal: 640 }, height: { ideal: 480 } },
          });
          const track = camStream.getVideoTracks()[0];
          if (track) {
            this.camPermState = 'granted';
            if (!this.localCameraStream) this.localCameraStream = new MediaStream();
            this.localCameraStream.addTrack(track);
            this.localVideoEnabled = true;
            await this.replaceOutgoingVideoTrack(track);
          }
        } catch (err) {
          if (this.isPermissionDeniedError(err)) {
            this.camPermState = 'denied';
            this.permBannerDismissed = false;
            this.updatePermissionBannerUi();
            this.callbacks.onToast('Camera is blocked — allow it in your browser address bar, then tap Retry.');
          } else {
            this.callbacks.onToast('Could not access camera');
          }
          return;
        }
      }
    } else {
      this.localVideoEnabled = !this.localVideoEnabled;
      this.localCameraStream?.getVideoTracks().forEach((t) => {
        t.enabled = this.localVideoEnabled;
      });
    }
    this.updateActiveRoomUi();
    void this.broadcastMediaState();
  }

  private async flipCamera(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia || this.localScreenSharing) return;
    const nextFacing: 'user' | 'environment' = this.facingMode === 'user' ? 'environment' : 'user';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing, width: { ideal: 640 }, height: { ideal: 480 } },
      });
      const newTrack = stream.getVideoTracks()[0];
      if (!newTrack) return;
      if (!this.localCameraStream) this.localCameraStream = new MediaStream();
      for (const old of this.localCameraStream.getVideoTracks()) {
        old.stop();
        this.localCameraStream.removeTrack(old);
      }
      this.localCameraStream.addTrack(newTrack);
      this.facingMode = nextFacing;
      this.localVideoEnabled = true;
      await this.replaceOutgoingVideoTrack(newTrack);
      this.updateActiveRoomUi();
      void this.broadcastMediaState();
    } catch {
      this.callbacks.onToast('Could not switch camera');
    }
  }

  private getScreenShareErrorMessage(err: unknown): string {
    const name = err && typeof err === 'object' ? String((err as { name?: unknown }).name || '') : '';
    const msg = err && typeof err === 'object' ? String((err as { message?: unknown }).message || '').toLowerCase() : '';
    if (msg.includes('permissions policy') || msg.includes('feature policy') || msg.includes('disallowed')) {
      return 'Screen sharing is blocked inside this preview frame — open Bitacorner in its own browser tab to share your screen.';
    }
    if (name === 'NotSupportedError' || name === 'TypeError') {
      return 'Screen sharing is not supported on this browser or device — try desktop Chrome, Edge, or Firefox.';
    }
    if (name === 'AbortError') {
      return 'Screen sharing was cancelled.';
    }
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      return 'Screen sharing was blocked — if you did not cancel, allow screen recording in your browser or system settings.';
    }
    return name ? `Could not start screen sharing (${name}).` : 'Could not start screen sharing.';
  }

  private clearShareResources(): void {
    if (this.shareCanvasTimer !== null) {
      globalThis.clearInterval(this.shareCanvasTimer);
      this.shareCanvasTimer = null;
    }
    if (this.shareObjectUrl) {
      try {
        URL.revokeObjectURL(this.shareObjectUrl);
      } catch {
        // Ignore
      }
      this.shareObjectUrl = null;
    }
    this.shareCanvas = null;
    this.boardOpen = false;
    this.shareMode = 'none';
    const boardOverlay = document.getElementById('bc-meet-board-wrap');
    if (boardOverlay) boardOverlay.hidden = true;
  }

  private openShareSheet(note = ''): void {
    this.shareSheetNote = note;
    this.shareSheetOpen = true;
    const sheet = document.getElementById('bc-meet-share-sheet');
    const noteEl = document.getElementById('bc-meet-share-note');
    if (noteEl) {
      noteEl.textContent =
        note ||
        "Mobile browsers don't allow full screen capture from a website — share a photo, screenshot, or live whiteboard on any device.";
    }
    if (sheet) sheet.hidden = false;
  }

  private closeShareSheet(): void {
    this.shareSheetOpen = false;
    const sheet = document.getElementById('bc-meet-share-sheet');
    if (sheet) sheet.hidden = true;
  }

  private canCaptureCanvas(): boolean {
    if (typeof document === 'undefined') return false;
    const probe = document.createElement('canvas') as HTMLCanvasElement & {
      captureStream?: (fps?: number) => MediaStream;
    };
    return typeof probe.captureStream === 'function';
  }

  private async activateSharedStream(
    stream: MediaStream,
    mode: 'screen' | 'photo' | 'board'
  ): Promise<boolean> {
    const track = stream.getVideoTracks()[0];
    if (!track) {
      this.callbacks.onToast('No video track was returned — please try again.');
      return false;
    }
    this.screenStream = stream;
    this.localScreenSharing = true;
    this.shareMode = mode;
    this.closeShareSheet();
    track.addEventListener('ended', () => {
      if (this.localScreenSharing && this.screenStream === stream) {
        this.stopScreenShare();
      }
    });
    await this.replaceOutgoingVideoTrack(track);
    this.updateActiveRoomUi();
    void this.broadcastMediaState();
    return true;
  }

  private async startPhotoShare(file: File): Promise<void> {
    if (!this.canCaptureCanvas()) {
      this.callbacks.onToast('Live photo sharing is not supported in this browser.');
      return;
    }
    this.stopScreenShare({ skipBroadcast: true });
    const objectUrl = URL.createObjectURL(file);
    this.shareObjectUrl = objectUrl;
    try {
      const img = new Image();
      img.decoding = 'async';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Could not load image'));
        img.src = objectUrl;
      });
      if (this.phase !== 'active') return;

      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 540;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const drawPhoto = () => {
        ctx.fillStyle = '#0d1411';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const dx = (canvas.width - drawW) / 2;
        const dy = (canvas.height - drawH) / 2;
        ctx.drawImage(img, dx, dy, drawW, drawH);
      };
      drawPhoto();

      const captureFn = (canvas as HTMLCanvasElement & { captureStream: (fps?: number) => MediaStream })
        .captureStream;
      const stream = captureFn.call(canvas, 5);
      this.shareCanvas = canvas;
      // Keep redrawing gently so remote WebRTC receivers always get refreshed frames
      this.shareCanvasTimer = globalThis.setInterval(() => {
        if (this.shareMode === 'photo' && this.phase === 'active') {
          drawPhoto();
        }
      }, 1000);
      await this.activateSharedStream(stream, 'photo');
      this.callbacks.onToast('Sharing photo with everyone in the room');
    } catch {
      this.clearShareResources();
      this.callbacks.onToast('Could not share that image — try a JPG or PNG photo.');
    }
  }

  private startWhiteboardShare(): void {
    if (!this.canCaptureCanvas()) {
      this.callbacks.onToast('Whiteboard sharing is not supported in this browser.');
      return;
    }
    this.stopScreenShare({ skipBroadcast: true });
    this.closeShareSheet();
    const wrap = document.getElementById('bc-meet-board-wrap');
    const canvas = document.getElementById('bc-meet-board-canvas') as HTMLCanvasElement | null;
    if (!wrap || !canvas) return;

    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f1714';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    this.shareCanvas = canvas;
    this.boardOpen = true;
    wrap.hidden = false;

    const captureFn = (canvas as HTMLCanvasElement & { captureStream: (fps?: number) => MediaStream })
      .captureStream;
    const stream = captureFn.call(canvas, 15);
    void this.activateSharedStream(stream, 'board');
    this.callbacks.onToast('Whiteboard live — draw with your finger or mouse');
  }

  private bindWhiteboardEvents(): void {
    const canvas = document.getElementById('bc-meet-board-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    let drawing = false;
    let lastX = 0;
    let lastY = 0;

    const getCoords = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width ? canvas.width / rect.width : 1;
      const scaleY = rect.height ? canvas.height / rect.height : 1;
      return {
        x: (ev.clientX - rect.left) * scaleX,
        y: (ev.clientY - rect.top) * scaleY,
      };
    };

    canvas.addEventListener('pointerdown', (ev) => {
      if (!this.boardOpen) return;
      drawing = true;
      canvas.setPointerCapture?.(ev.pointerId);
      const pt = getCoords(ev);
      lastX = pt.x;
      lastY = pt.y;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = this.boardColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    canvas.addEventListener('pointermove', (ev) => {
      if (!drawing || !this.boardOpen) return;
      const pt = getCoords(ev);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = this.boardColor;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }
      lastX = pt.x;
      lastY = pt.y;
    });

    const endDraw = () => {
      drawing = false;
    };
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);
    canvas.addEventListener('pointerleave', endDraw);
  }

  private async toggleScreenShare(): Promise<void> {
    if (this.localScreenSharing) {
      this.stopScreenShare();
      return;
    }
    if (this.shareSheetOpen) {
      this.closeShareSheet();
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
      this.openShareSheet(
        "Full screen capture isn't allowed by this mobile browser — share a photo, screenshot, or live whiteboard right here on any device."
      );
      return;
    }
    try {
      const screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      await this.activateSharedStream(screen, 'screen');
    } catch (err) {
      const reason = this.getScreenShareErrorMessage(err);
      this.callbacks.onToast(reason);
      const name = err && typeof err === 'object' ? String((err as { name?: unknown }).name || '') : '';
      if (name !== 'AbortError') {
        this.openShareSheet(`${reason} You can also share a photo or live whiteboard below.`);
      }
    }
  }

  private stopScreenShare(options?: { skipBroadcast?: boolean }): void {
    this.screenStream?.getTracks().forEach((t) => t.stop());
    this.screenStream = null;
    this.localScreenSharing = false;
    this.clearShareResources();
    if (options?.skipBroadcast) return;
    const fallback = this.localVideoEnabled ? this.localCameraStream?.getVideoTracks()[0] || null : null;
    void this.replaceOutgoingVideoTrack(fallback);
    this.updateActiveRoomUi();
    void this.broadcastMediaState();
  }

  private renderActiveRoom(): void {
    const el = this.ensureOverlay();
    const titleLabel = this.roomTitle || 'Bitacorner Meeting';
    const hasNativeScreenShare =
      typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getDisplayMedia === 'function';

    el.innerHTML = `
      <div class="bc-meet-room">
        <header class="bc-meet-header">
          <div class="bc-meet-header-info">
            <span class="bc-meet-live-dot" aria-hidden="true"></span>
            <div class="bc-meet-header-text">
              <div class="bc-meet-room-title">${esc(titleLabel)}</div>
              <div class="bc-meet-room-meta">
                <span id="bc-meet-count">${this.peers.size + 1} in room</span>
                <span aria-hidden="true">·</span>
                <span id="bc-meet-timer">00:00</span>
              </div>
            </div>
          </div>
          <button type="button" class="bc-meet-invite-btn" id="bc-meet-copy-btn">
            ${ICON_COPY}<span>Copy Link</span>
          </button>
        </header>

        <div class="bc-meet-perm-banner is-inline" id="bc-meet-perm-banner" role="alert" ${this.getBlockedMediaSummary() && !this.permBannerDismissed ? '' : 'hidden'}>
          <div class="bc-meet-perm-copy">
            <b id="bc-meet-perm-title">${esc(this.getBlockedMediaSummary() || 'Microphone or camera is blocked')}</b>
            <span>Tap the lock or settings icon in your browser's address bar, switch to Allow, then tap Retry.</span>
          </div>
          <div class="bc-meet-perm-actions">
            <button type="button" class="bc-meet-perm-retry" id="bc-meet-perm-retry">Retry</button>
            <button type="button" class="bc-meet-icon-close bc-meet-perm-dismiss" id="bc-meet-perm-dismiss" aria-label="Dismiss permission guide">✕</button>
          </div>
        </div>

        <div class="bc-meet-stage-wrap">
          <div class="bc-meet-grid" id="bc-meet-grid" data-count="1"></div>

          <div class="bc-meet-share-sheet" id="bc-meet-share-sheet" hidden role="dialog" aria-label="Share with meeting">
            <div class="bc-meet-share-card">
              <div class="bc-meet-share-head">
                <b>Share in This Meeting</b>
                <button type="button" class="bc-meet-icon-close" id="bc-meet-share-close" aria-label="Close share options">✕</button>
              </div>
              <p class="bc-meet-share-note" id="bc-meet-share-note">${esc(this.shareSheetNote || "Mobile browsers don't allow full screen capture from a website — share a photo, screenshot, or live whiteboard on any device.")}</p>
              <div class="bc-meet-share-options">
                <button type="button" class="bc-meet-share-opt" id="bc-meet-share-photo-btn">
                  <b>Share Photo / Slide</b>
                  <span>Pick a screenshot or image from your device</span>
                </button>
                <button type="button" class="bc-meet-share-opt" id="bc-meet-share-board-btn">
                  <b>Share Live Whiteboard</b>
                  <span>Draw live with your finger or mouse</span>
                </button>
                ${
                  hasNativeScreenShare
                    ? `<button type="button" class="bc-meet-share-opt" id="bc-meet-share-native-btn">
                         <b>Retry Screen Capture</b>
                         <span>Share browser tab, window, or screen</span>
                       </button>`
                    : ''
                }
              </div>
              <input type="file" accept="image/*" id="bc-meet-share-photo-input" hidden>
            </div>
          </div>

          <div class="bc-meet-board-wrap" id="bc-meet-board-wrap" hidden>
            <div class="bc-meet-board-bar">
              <span class="bc-meet-board-title">Live Whiteboard</span>
              <div class="bc-meet-board-colors">
                <button type="button" class="bc-meet-color-dot is-selected" data-board-color="#10b981" style="background:#10b981" aria-label="Green pen"></button>
                <button type="button" class="bc-meet-color-dot" data-board-color="#ffffff" style="background:#ffffff" aria-label="White pen"></button>
                <button type="button" class="bc-meet-color-dot" data-board-color="#fbbf24" style="background:#fbbf24" aria-label="Yellow pen"></button>
                <button type="button" class="bc-meet-color-dot" data-board-color="#f87171" style="background:#f87171" aria-label="Red pen"></button>
              </div>
              <div class="bc-meet-board-actions">
                <button type="button" class="bc-meet-board-btn" id="bc-meet-board-clear">Clear</button>
                <button type="button" class="bc-meet-board-btn is-stop" id="bc-meet-board-stop">Stop</button>
              </div>
            </div>
            <canvas class="bc-meet-board-canvas" id="bc-meet-board-canvas"></canvas>
          </div>

          <aside class="bc-meet-chat" id="bc-meet-chat" hidden aria-label="Meeting chat">
            <div class="bc-meet-chat-head">
              <b>Meeting Chat</b>
              <button type="button" class="bc-meet-icon-close" id="bc-meet-chat-close" aria-label="Close chat">✕</button>
            </div>
            <div class="bc-meet-chat-list" id="bc-meet-chat-list"></div>
            <form class="bc-meet-chat-form" id="bc-meet-chat-form">
              <input id="bc-meet-chat-input" type="text" maxlength="500" placeholder="Send a message…" autocomplete="off">
              <button type="submit" class="btn primary">Send</button>
            </form>
          </aside>
        </div>

        <footer class="bc-meet-dock" role="toolbar" aria-label="Meeting controls">
          <button type="button" class="bc-meet-ctrl" id="bc-meet-btn-mic" aria-label="Toggle microphone"></button>
          <button type="button" class="bc-meet-ctrl" id="bc-meet-btn-cam" aria-label="Toggle camera"></button>
          <button type="button" class="bc-meet-ctrl" id="bc-meet-btn-flip" aria-label="Flip camera">${ICON_FLIP}</button>
          <button type="button" class="bc-meet-ctrl" id="bc-meet-btn-screen" aria-label="Share screen, photo, or whiteboard">${ICON_SCREEN}</button>
          <button type="button" class="bc-meet-ctrl" id="bc-meet-btn-chat" aria-label="Toggle meeting chat">
            ${ICON_CHAT}
            <span class="bc-meet-chat-badge" id="bc-meet-chat-badge" hidden>0</span>
          </button>
          <button type="button" class="bc-meet-ctrl is-leave" id="bc-meet-btn-leave" aria-label="Leave meeting">${ICON_LEAVE}</button>
        </footer>
      </div>
    `;

    document.getElementById('bc-meet-copy-btn')?.addEventListener('click', async () => {
      const url = this.getMeetingShareUrl();
      const shareText = buildMeetingShareText(url, this.roomTitle);
      const ok = await this.callbacks.copyText(url);
      this.callbacks.onToast(ok ? 'Meeting link copied — share it to invite others' : shareText);
    });
    document.getElementById('bc-meet-btn-mic')?.addEventListener('click', () => {
      void this.toggleMic();
    });
    document.getElementById('bc-meet-btn-cam')?.addEventListener('click', () => {
      void this.toggleCamera();
    });
    document.getElementById('bc-meet-btn-flip')?.addEventListener('click', () => {
      void this.flipCamera();
    });
    document.getElementById('bc-meet-btn-screen')?.addEventListener('click', () => {
      void this.toggleScreenShare();
    });
    document.getElementById('bc-meet-share-close')?.addEventListener('click', () => {
      this.closeShareSheet();
    });
    document.getElementById('bc-meet-share-photo-btn')?.addEventListener('click', () => {
      (document.getElementById('bc-meet-share-photo-input') as HTMLInputElement | null)?.click();
    });
    document.getElementById('bc-meet-share-photo-input')?.addEventListener('change', (ev) => {
      const input = ev.currentTarget as HTMLInputElement;
      const file = input.files?.[0];
      input.value = '';
      if (file) void this.startPhotoShare(file);
    });
    document.getElementById('bc-meet-share-board-btn')?.addEventListener('click', () => {
      this.startWhiteboardShare();
    });
    document.getElementById('bc-meet-share-native-btn')?.addEventListener('click', async () => {
      this.closeShareSheet();
      try {
        const screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        await this.activateSharedStream(screen, 'screen');
      } catch (err) {
        this.callbacks.onToast(this.getScreenShareErrorMessage(err));
      }
    });
    document.getElementById('bc-meet-board-clear')?.addEventListener('click', () => {
      const canvas = document.getElementById('bc-meet-board-canvas') as HTMLCanvasElement | null;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.fillStyle = '#0f1714';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    });
    document.getElementById('bc-meet-board-stop')?.addEventListener('click', () => {
      this.stopScreenShare();
    });
    document.querySelectorAll?.<HTMLButtonElement>('[data-board-color]')?.forEach((dot) => {
      dot.addEventListener('click', () => {
        const nextColor = dot.dataset.boardColor;
        if (!nextColor) return;
        this.boardColor = nextColor;
        document.querySelectorAll?.('[data-board-color]')?.forEach((d) => {
          d.classList.toggle('is-selected', d === dot);
        });
      });
    });
    this.bindWhiteboardEvents();
    document.getElementById('bc-meet-btn-chat')?.addEventListener('click', () => {
      this.chatOpen = !this.chatOpen;
      if (this.chatOpen) this.unreadCount = 0;
      const drawer = document.getElementById('bc-meet-chat');
      if (drawer) drawer.hidden = !this.chatOpen;
      this.updateControlStates();
      if (this.chatOpen) {
        this.renderChatMessages();
        (document.getElementById('bc-meet-chat-input') as HTMLInputElement | null)?.focus();
      }
    });
    document.getElementById('bc-meet-chat-close')?.addEventListener('click', () => {
      this.chatOpen = false;
      const drawer = document.getElementById('bc-meet-chat');
      if (drawer) drawer.hidden = true;
      this.updateControlStates();
    });
    document.getElementById('bc-meet-chat-form')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const input = document.getElementById('bc-meet-chat-input') as HTMLInputElement | null;
      const text = (input?.value || '').trim();
      if (!text) return;
      if (input) input.value = '';
      await this.sendChatMessage(text);
    });
    document.getElementById('bc-meet-btn-leave')?.addEventListener('click', () => {
      void this.leave();
    });
    document.getElementById('bc-meet-perm-retry')?.addEventListener('click', () => {
      void this.retryPermissionsInRoom();
    });
    document.getElementById('bc-meet-perm-dismiss')?.addEventListener('click', () => {
      this.permBannerDismissed = true;
      this.updatePermissionBannerUi();
    });

    this.updateActiveRoomUi();
    this.renderChatMessages();
  }

  private async sendChatMessage(text: string): Promise<void> {
    const messageId = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      const res = await fetch(apiUrl(`/api/meetings/${encodeURIComponent(this.roomId)}/chat`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          peerId: this.peerId,
          peerToken: this.peerToken,
          text,
          messageId,
        }),
      });
      if (!res.ok) {
        this.callbacks.onToast('Could not send message');
      }
    } catch {
      this.callbacks.onToast('Network error sending message');
    }
  }

  private renderChatMessages(): void {
    const list = document.getElementById('bc-meet-chat-list');
    if (!list) return;
    if (!this.messages.length) {
      list.innerHTML = `<div class="bc-meet-chat-empty">No messages yet. Say hello to everyone!</div>`;
      return;
    }
    list.innerHTML = this.messages
      .map((m) => {
        const isMe = m.peerId === this.peerId;
        return `
          <div class="bc-meet-msg ${isMe ? 'is-me' : ''}">
            <div class="bc-meet-msg-meta"><b>${esc(isMe ? 'You' : m.name)}</b><span>${esc(formatMsgTime(m.createdAtMs))}</span></div>
            <div class="bc-meet-msg-text">${esc(m.text)}</div>
          </div>
        `;
      })
      .join('');
    list.scrollTop = list.scrollHeight;
  }

  private updateControlStates(): void {
    const micBtn = document.getElementById('bc-meet-btn-mic');
    if (micBtn) {
      micBtn.innerHTML = this.localAudioEnabled ? ICON_MIC_ON : ICON_MIC_OFF;
      micBtn.classList.toggle('is-off', !this.localAudioEnabled);
    }
    const camBtn = document.getElementById('bc-meet-btn-cam');
    if (camBtn) {
      camBtn.innerHTML = this.localVideoEnabled || this.localScreenSharing ? ICON_CAM_ON : ICON_CAM_OFF;
      camBtn.classList.toggle('is-off', !this.localVideoEnabled && !this.localScreenSharing);
    }
    const screenBtn = document.getElementById('bc-meet-btn-screen');
    if (screenBtn) {
      screenBtn.classList.toggle('is-active', this.localScreenSharing);
    }
    const chatBtn = document.getElementById('bc-meet-btn-chat');
    if (chatBtn) {
      chatBtn.classList.toggle('is-active', this.chatOpen);
    }
    const badge = document.getElementById('bc-meet-chat-badge');
    if (badge) {
      badge.hidden = this.unreadCount === 0 || this.chatOpen;
      badge.textContent = String(this.unreadCount);
    }
  }

  private updateActiveRoomUi(): void {
    const grid = document.getElementById('bc-meet-grid');
    const countEl = document.getElementById('bc-meet-count');
    const total = this.peers.size + 1;
    if (countEl) {
      countEl.textContent = total === 1 ? '1 in room' : `${total} in room`;
    }
    this.updateControlStates();
    this.updatePermissionBannerUi();
    if (!grid) return;
    grid.dataset.count = String(Math.min(total, 8));

    const tiles: string[] = [];
    const localHasVideo =
      (this.localScreenSharing && Boolean(this.screenStream?.getVideoTracks().length)) ||
      (this.localVideoEnabled && Boolean(this.localCameraStream?.getVideoTracks().length));
    const mirrorLocal = !this.localScreenSharing && this.facingMode === 'user';

    tiles.push(`
      <div class="bc-meet-tile is-local" data-peer-tile="self">
        <video id="bc-meet-video-self" class="${mirrorLocal ? 'is-mirrored' : ''}" muted autoplay playsinline ${localHasVideo ? '' : 'hidden'}></video>
        ${
          localHasVideo
            ? ''
            : `<div class="bc-meet-avatar">${esc(getInitials(this.displayName || 'You'))}</div>`
        }
        <div class="bc-meet-tile-label">
          <span>${esc(
            this.localScreenSharing
              ? this.shareMode === 'photo'
                ? 'You (Sharing Photo)'
                : this.shareMode === 'board'
                ? 'You (Whiteboard)'
                : 'You (Sharing Screen)'
              : 'You'
          )}</span>
          ${this.localAudioEnabled ? '' : `<span class="bc-meet-muted-dot" title="Muted">${ICON_MIC_OFF}</span>`}
        </div>
      </div>
    `);

    for (const peer of this.peers.values()) {
      const hasVideoTrack =
        (peer.media.videoEnabled || peer.media.screenSharing) &&
        Boolean(peer.stream?.getVideoTracks().some((t) => t.readyState === 'live'));
      tiles.push(`
        <div class="bc-meet-tile" data-peer-tile="${esc(peer.peerId)}">
          <video id="bc-meet-video-${esc(peer.peerId)}" autoplay playsinline ${hasVideoTrack ? '' : 'hidden'}></video>
          ${
            hasVideoTrack
              ? ''
              : `<div class="bc-meet-avatar">${esc(getInitials(peer.name))}</div>`
          }
          <div class="bc-meet-tile-label">
            <span>${esc(peer.media.screenSharing ? `${peer.name} (Screen)` : peer.name)}</span>
            ${peer.media.audioEnabled ? '' : `<span class="bc-meet-muted-dot" title="Muted">${ICON_MIC_OFF}</span>`}
          </div>
        </div>
      `);
    }

    grid.innerHTML = tiles.join('');
    this.syncVideoElement('self');
    for (const peer of this.peers.values()) {
      this.syncVideoElement(peer.peerId);
    }
  }

  private syncVideoElement(peerId: string): void {
    const videoEl = document.getElementById(`bc-meet-video-${peerId}`) as HTMLVideoElement | null;
    if (!videoEl) return;
    if (peerId === 'self') {
      const stream = this.localScreenSharing ? this.screenStream : this.localCameraStream;
      if (stream && videoEl.srcObject !== stream) {
        videoEl.srcObject = stream;
      }
      void videoEl.play().catch(() => undefined);
      return;
    }
    const peer = this.peers.get(peerId);
    if (!peer?.stream) return;
    if (videoEl.srcObject !== peer.stream) {
      videoEl.srcObject = peer.stream;
    }
    void videoEl.play().catch(() => undefined);
  }

  private stopLocalMedia(): void {
    this.clearShareResources();
    this.screenStream?.getTracks().forEach((t) => t.stop());
    this.screenStream = null;
    this.localCameraStream?.getTracks().forEach((t) => t.stop());
    this.localCameraStream = null;
  }

  public async leave(): Promise<void> {
    const prevRoom = this.roomId;
    const prevPeer = this.peerId;
    const prevToken = this.peerToken;
    this.phase = 'idle';
    this.roomId = '';
    this.peerId = '';
    this.peerToken = '';
    this.activeEsSymbol = null;
    this.reconnectAttempt = 0;
    this.isReconciling = false;
    this.cleanupPermissionListeners();
    this.unbindPageHideLeave();

    if (this.reconnectTimer !== null) {
      globalThis.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.durationTimer !== null) {
      globalThis.clearInterval(this.durationTimer);
      this.durationTimer = null;
    }

    this.eventSource?.close();
    this.eventSource = null;

    for (const [peerId, peer] of Array.from(this.peers.entries())) {
      this.disposePeer(peerId, peer);
    }
    this.peers.clear();
    this.stopLocalMedia();

    if (this.overlayEl) {
      this.overlayEl.remove();
      this.overlayEl = null;
    }
    document.body.style.overflow = '';

    if (prevRoom && prevPeer && prevToken) {
      try {
        await fetch(apiUrl(`/api/meetings/${encodeURIComponent(prevRoom)}/leave`), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ peerId: prevPeer, peerToken: prevToken }),
        });
      } catch {
        // Ignore
      }
    }
  }
}
