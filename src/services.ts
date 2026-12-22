import {
  getRedirectResult,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
  type UserCredential,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { apiUrl } from './apiBase';
import { auth, db, googleProvider } from './firebase';
import firebaseConfig from '../firebase-applet-config.json';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import {
  buildCallPushUrl,
  CALL_CANDIDATE_MAX_BYTES,
  CALL_SDP_MAX_BYTES,
  isValidCallSdp,
  isValidIceCandidateJson,
  type CallMode,
  type CallRole,
  type CallSignalPayload,
} from './callUtils';
import {
  LIVE_STREAM_CATEGORIES,
  LIVE_STREAM_DESC_MAX,
  LIVE_STREAM_MSG_MAX,
  LIVE_STREAM_TITLE_MAX,
  LIVE_STREAM_URL_MAX,
  isValidLiveStreamHttpsUrl,
  type LiveStreamCategory,
  type LiveStreamMessageKind,
  type LiveStreamStatus,
  type LiveStreamVisibility,
} from './liveStreamUtils';
import {
  AVATAR_DATA_URL_MAX,
  AVATAR_DATA_URL_REGEX,
  BIO_MAX,
  CATEGORY_MAX,
  CHAT_MESSAGE_MAX,
  COMMENT_MAX,
  INVITE_MESSAGE_MAX,
  MEETUP_DESC_MAX,
  MEETUP_LOC_ADDR_MAX,
  MEETUP_LOC_NAME_MAX,
  MEETUP_TIME_MAX,
  MEETUP_TITLE_MAX,
  MEETUP_URL_MAX,
  MEETUP_URL_REGEX,
  PHOTO_URL_MAX,
  PHOTO_URL_REGEX,
  POST_MAX,
  PRICE_LABEL_MAX,
  REQUEST_MESSAGE_MAX,
  VIDEO_DRIVE_FILE_ID_REGEX,
  VIDEO_MAX_BYTES,
  VIDEO_MAX_DURATION_SEC,
  VIDEO_MIME_REGEX,
  VIDEO_URL_MAX,
  VIDEO_URL_REGEX,
  AUDIO_MAX_DURATION_SEC,
  isValidMediaAudioUrl,
  isValidMediaImageUrl,
  sanitizeName,
  sanitizeUsername,
} from './validation';

export interface PrivateUserProfile {
  uid: string;
  name: string;
  username: string;
  email: string;
  bio: string;
  availableToTalk: boolean;
  tier: 'Basic' | 'Premium';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicProfile {
  uid: string;
  name: string;
  username: string;
  bio: string;
  category: string;
  priceLabel: string;
  availableToTalk: boolean;
  isPublic: boolean;
  verified: boolean;
  tier: 'Basic' | 'Premium';
  photoUrl?: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface FollowRecord {
  id: string;
  followerUid: string;
  targetUid: string;
  targetUsername: string;
  createdAt?: unknown;
}

export interface BlockRecord {
  id: string;
  blockerUid: string;
  blockedUid: string;
  blockedName: string;
  blockedUsername: string;
  createdAt?: unknown;
}

export interface PostVideoAttachment {
  videoUrl: string;
  videoMime: string;
  videoSize: number;
  videoDurationSec: number;
  videoPosterDataUrl?: string;
  videoDriveFileId?: string;
}

export interface PostRecord {
  id: string;
  authorUid: string;
  authorName: string;
  authorUsername: string;
  text: string;
  visibility: 'public' | 'followers';
  videoUrl?: string;
  videoMime?: string;
  videoSize?: number;
  videoDurationSec?: number;
  videoPosterDataUrl?: string;
  videoDriveFileId?: string;
  imageDataUrl?: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface PostLikeRecord {
  postId: string;
  uid: string;
  username: string;
  createdAt?: TimestampLike;
}

export interface PostCommentRecord {
  id: string;
  postId: string;
  authorUid: string;
  authorName: string;
  authorUsername: string;
  text: string;
  createdAt?: TimestampLike;
}

export interface MeetupRecord {
  id: string;
  hostUid: string;
  hostName: string;
  hostUsername: string;
  title: string;
  description: string;
  startsAtIso: string;
  locationName: string;
  locationAddress: string;
  lat: number;
  lng: number;
  meetUri?: string;
  visibility: 'public' | 'followers';
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface MeetupRsvpRecord {
  meetupId: string;
  uid: string;
  name: string;
  username: string;
  status: 'going' | 'interested';
  updatedAt?: TimestampLike;
}

export interface LiveStreamRecord {
  id: string;
  hostUid: string;
  hostName: string;
  hostUsername: string;
  title: string;
  description: string;
  category: LiveStreamCategory;
  streamUrl?: string;
  startsAtIso?: string;
  status: LiveStreamStatus;
  visibility: LiveStreamVisibility;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface LiveStreamMessageRecord {
  id: string;
  streamId: string;
  authorUid: string;
  authorName: string;
  authorUsername: string;
  text: string;
  kind: LiveStreamMessageKind;
  createdAt?: TimestampLike;
}

export interface LiveStreamViewerRecord {
  streamId: string;
  uid: string;
  name: string;
  username: string;
  joinedAt?: TimestampLike;
}

export interface ChatRequestRecord {
  id: string;
  senderUid: string;
  senderName: string;
  senderUsername: string;
  recipientUid: string;
  recipientName: string;
  recipientUsername: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface ChatRecord {
  id: string;
  participantIds: string[];
  isGroup: boolean;
  title: string;
  participantSummary: string;
  createdByUid: string;
  lastMessage: string;
  createdAt?: { seconds?: number };
  updatedAt?: { seconds?: number };
}

export interface TimestampLike {
  seconds?: number;
  nanoseconds?: number;
}

export interface ChatMessageRecord {
  id: string;
  chatId: string;
  senderUid: string;
  senderUsername: string;
  text: string;
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  createdAt?: TimestampLike;
  pending?: boolean;
}

export type TypingActivityState = 'idle' | 'typing' | 'recording';

export interface ChatReceiptRecord {
  uid: string;
  deliveredAt?: TimestampLike;
  readAt?: TimestampLike;
  typingActivity?: TypingActivityState;
  typingAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export function getTimestampMs(ts?: TimestampLike | null): number {
  if (!ts || typeof ts.seconds !== 'number') return 0;
  return ts.seconds * 1000 + Math.floor((ts.nanoseconds ?? 0) / 1e6);
}

export interface NotificationRecord {
  id: string;
  recipientUid: string;
  actorUid: string;
  actorUsername: string;
  type: 'follow' | 'request' | 'message' | 'group_message' | 'invite' | 'like' | 'comment';
  text: string;
  read: boolean;
  createdAt?: { seconds?: number };
}

export interface NotificationSettingsRecord {
  uid: string;
  announcements: boolean;
  privateMessages: boolean;
  groupAlerts: boolean;
  updatedAt?: unknown;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  authorUid: string;
  active: boolean;
  createdAt?: TimestampLike;
}

export interface UserRatingRecord {
  id: string;
  raterUid: string;
  targetUid: string;
  score: number;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface UserAvatarRecord {
  uid: string;
  isPublic: boolean;
  dataUrl: string;
  updatedAt?: TimestampLike;
}

export interface InvitationRecord {
  id: string;
  inviterUid: string;
  inviterName: string;
  inviterUsername: string;
  message: string;
  mode: 'multi' | 'single';
  status: 'active' | 'claimed' | 'revoked';
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface InviteClaimRecord {
  id: string;
  inviteId: string;
  inviterUid: string;
  claimerUid: string;
  claimerName: string;
  claimerUsername: string;
  createdAt?: TimestampLike;
}

export async function completePendingGoogleRedirect(): Promise<UserCredential | null> {
  try {
    return await getRedirectResult(auth);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'auth/no-auth-event' || code === 'auth/web-storage-unsupported') {
      return null;
    }
    throw error;
  }
}

export function isFragileSignInBrowser(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const isShieldedOrInApp =
    /(AIBrowser|AI[\s_-]?Browser|XBrowser|X[\s_-]?Browser|Twitter|FBAN|FBAV|Instagram|Line\/|MicroMessenger|SamsungBrowser|OPR\/|Opera|UCBrowser|MiuiBrowser|HeyTapBrowser|VivoBrowser|DuckDuckGo|;\s*wv\))/i.test(
      ua
    );
  const isIOSDevice = /iP(hone|ad|od)/i.test(ua);
  return isStandalone || isShieldedOrInApp || isIOSDevice;
}

export async function consumePendingGsiHashToken(): Promise<{
  signedIn: boolean;
  errorCode?: string;
}> {
  if (typeof window === 'undefined') return { signedIn: false };
  const rawHash = window.location.hash || '';
  if (!rawHash || (!rawHash.includes('bc_gsi_token=') && !rawHash.includes('bc_auth_error='))) {
    return { signedIn: false };
  }

  const params = new URLSearchParams(rawHash.startsWith('#') ? rawHash.slice(1) : rawHash);
  const token = (params.get('bc_gsi_token') || '').trim();
  const errorCode = (params.get('bc_auth_error') || '').trim();

  try {
    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', cleanUrl || '/');
  } catch {
    // Ignore history restriction
  }

  if (token) {
    const cred = GoogleAuthProvider.credential(token);
    await signInWithCredential(auth, cred);
    return { signedIn: true };
  }
  if (errorCode) {
    return { signedIn: false, errorCode };
  }
  return { signedIn: false };
}

export async function startDirectGoogleRedirectSignIn(options?: {
  loginHint?: string;
}): Promise<void> {
  if (typeof window === 'undefined') {
    throw new Error('Direct sign-in requires a browser window');
  }
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), 45_000) : null;
  try {
    const res = await fetch(apiUrl('/api/auth/signin/prepare'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: controller?.signal,
      body: JSON.stringify({
        returnOrigin: window.location.origin,
        loginHint: options?.loginHint,
      }),
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      throw new Error('Sign-in backend unavailable');
    }
    const data = (await res.json()) as { authorizationUrl?: string; error?: string };
    if (!res.ok || !data.authorizationUrl) {
      throw new Error(data.error || `Sign-in prepare failed (${res.status})`);
    }
    window.location.assign(data.authorizationUrl);
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

let oneTapScriptPromise: Promise<boolean> | null = null;
let oneTapInitialized = false;

interface GoogleIdGlobal {
  accounts?: {
    id?: {
      initialize: (cfg: {
        client_id: string;
        callback: (response: { credential?: string }) => void;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
        use_fedcm_for_prompt?: boolean;
      }) => void;
      prompt: () => void;
    };
  };
}

function loadGoogleIdentityScript(): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  const existing = (window as Window & { google?: GoogleIdGlobal }).google?.accounts?.id;
  if (existing) return Promise.resolve(true);
  if (oneTapScriptPromise) return oneTapScriptPromise;

  oneTapScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
  return oneTapScriptPromise;
}

export async function triggerGoogleOneTap(
  onSignedIn?: () => void
): Promise<void> {
  if (typeof window === 'undefined' || window.self !== window.top) return;
  if (auth.currentUser) return;
  const clientId = (
    (firebaseConfig as { oAuthClientId?: string }).oAuthClientId || ''
  ).trim();
  if (!clientId) return;

  const loaded = await loadGoogleIdentityScript();
  if (!loaded || auth.currentUser) return;

  const gsi = (window as Window & { google?: GoogleIdGlobal }).google?.accounts?.id;
  if (!gsi) return;

  try {
    if (!oneTapInitialized) {
      oneTapInitialized = true;
      gsi.initialize({
        client_id: clientId,
        auto_select: false,
        cancel_on_tap_outside: true,
        use_fedcm_for_prompt: true,
        callback: (response) => {
          const idToken = response?.credential;
          if (!idToken) return;
          const cred = GoogleAuthProvider.credential(idToken);
          void signInWithCredential(auth, cred)
            .then(() => {
              onSignedIn?.();
            })
            .catch(() => undefined);
        },
      });
    }
    gsi.prompt();
  } catch {
    // Ignore One Tap errors cleanly; standard popup sign-in remains active
  }
}

export async function signInWithGoogle(options?: {
  preferDirect?: boolean;
}): Promise<'popup' | 'redirect'> {
  const isTopLevelWindow = typeof window !== 'undefined' && window.self === window.top;
  if (isTopLevelWindow && (options?.preferDirect || isFragileSignInBrowser())) {
    try {
      await startDirectGoogleRedirectSignIn();
      return 'redirect';
    } catch (directErr) {
      if (options?.preferDirect) {
        throw directErr;
      }
      // Fall through to popup if backend warm-up/prepare failed
    }
  }

  try {
    await signInWithPopup(auth, googleProvider);
    return 'popup';
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const isSameOriginAuth =
      typeof window !== 'undefined' &&
      auth.app.options.authDomain === window.location.hostname.toLowerCase();

    if (
      isTopLevelWindow &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported' ||
        code === 'auth/missing-initial-state')
    ) {
      try {
        await startDirectGoogleRedirectSignIn();
        return 'redirect';
      } catch {
        if (isSameOriginAuth) {
          await signInWithRedirect(auth, googleProvider);
          return 'redirect';
        }
      }
    }
    throw error;
  }
}

export async function signOutUser() {
  return signOut(auth);
}

export async function ensureUserProfiles(user: User): Promise<{
  privateProfile: PrivateUserProfile;
  publicProfile: PublicProfile;
  notificationSettings: NotificationSettingsRecord;
  isNewUser: boolean;
}> {
  const uid = user.uid;
  const name = sanitizeName(user.displayName || user.email?.split('@')[0]);
  const username = sanitizeUsername(user.email?.split('@')[0] || user.displayName, uid);
  const email = (user.email || `${uid}@bitacorner.app`).slice(0, 200);

  const privateRef = doc(db, 'users', uid);
  let privateSnap;
  try {
    privateSnap = await getDoc(privateRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  let privateProfile: PrivateUserProfile;
  if (!privateSnap.exists()) {
    const newPrivate: PrivateUserProfile = {
      uid,
      name,
      username,
      email,
      bio: '',
      availableToTalk: true,
      tier: 'Basic',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(privateRef, newPrivate);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
    }
    privateProfile = newPrivate;
  } else {
    privateProfile = privateSnap.data() as PrivateUserProfile;
  }

  const publicRef = doc(db, 'publicProfiles', uid);
  let publicSnap;
  try {
    publicSnap = await getDoc(publicRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `publicProfiles/${uid}`);
  }

  const isNewUser = !privateSnap.exists() || !publicSnap.exists();

  let publicProfile: PublicProfile;
  if (!publicSnap.exists()) {
    const nowSec = Math.floor(Date.now() / 1000);
    const newPublic: PublicProfile = {
      uid,
      name: privateProfile.name,
      username: privateProfile.username,
      bio: privateProfile.bio,
      category: '',
      priceLabel: 'Free',
      availableToTalk: privateProfile.availableToTalk,
      isPublic: true,
      verified: false,
      tier: privateProfile.tier,
      photoUrl: '',
      createdAt: { seconds: nowSec },
      updatedAt: { seconds: nowSec },
    };
    try {
      await setDoc(publicRef, {
        ...newPublic,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `publicProfiles/${uid}`);
    }
    publicProfile = newPublic;
  } else {
    publicProfile = publicSnap.data() as PublicProfile;
  }

  const settingsRef = doc(db, 'notificationSettings', uid);
  let settingsSnap;
  try {
    settingsSnap = await getDoc(settingsRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `notificationSettings/${uid}`);
  }

  let notificationSettings: NotificationSettingsRecord;
  if (!settingsSnap.exists()) {
    const defaults: NotificationSettingsRecord = {
      uid,
      announcements: true,
      privateMessages: true,
      groupAlerts: true,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(settingsRef, defaults);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `notificationSettings/${uid}`);
    }
    notificationSettings = defaults;
  } else {
    notificationSettings = settingsSnap.data() as NotificationSettingsRecord;
  }

  return { privateProfile, publicProfile, notificationSettings, isNewUser };
}

export async function updateMyProfiles(
  uid: string,
  updates: {
    name?: string;
    username?: string;
    bio?: string;
    availableToTalk?: boolean;
    category?: string;
    priceLabel?: string;
    isPublic?: boolean;
    photoUrl?: string;
  }
): Promise<void> {
  const privateUpdates: Record<string, unknown> = {};
  const publicUpdates: Record<string, unknown> = {};

  if (updates.name !== undefined) {
    const clean = updates.name.trim().slice(0, 50);
    privateUpdates.name = clean;
    publicUpdates.name = clean;
  }
  if (updates.username !== undefined) {
    const clean = updates.username.trim().toLowerCase();
    privateUpdates.username = clean;
    publicUpdates.username = clean;
  }
  if (updates.bio !== undefined) {
    const clean = updates.bio.trim().slice(0, BIO_MAX);
    privateUpdates.bio = clean;
    publicUpdates.bio = clean;
  }
  if (updates.availableToTalk !== undefined) {
    privateUpdates.availableToTalk = updates.availableToTalk;
    publicUpdates.availableToTalk = updates.availableToTalk;
  }
  if (updates.category !== undefined) {
    publicUpdates.category = updates.category.trim().slice(0, CATEGORY_MAX);
  }
  if (updates.priceLabel !== undefined) {
    publicUpdates.priceLabel = updates.priceLabel.trim().slice(0, PRICE_LABEL_MAX) || 'Free';
  }
  if (updates.isPublic !== undefined) {
    publicUpdates.isPublic = updates.isPublic;
  }
  if (updates.photoUrl !== undefined) {
    const clean = updates.photoUrl.trim().slice(0, PHOTO_URL_MAX);
    if (clean === '' || PHOTO_URL_REGEX.test(clean)) {
      publicUpdates.photoUrl = clean;
    }
  }

  if (Object.keys(privateUpdates).length > 0) {
    privateUpdates.updatedAt = serverTimestamp();
    try {
      await updateDoc(doc(db, 'users', uid), privateUpdates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  }

  if (Object.keys(publicUpdates).length > 0) {
    publicUpdates.updatedAt = serverTimestamp();
    try {
      await updateDoc(doc(db, 'publicProfiles', uid), publicUpdates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `publicProfiles/${uid}`);
    }
  }

  if (updates.isPublic !== undefined) {
    await updateDoc(doc(db, 'avatars', uid), {
      isPublic: updates.isPublic,
      updatedAt: serverTimestamp(),
    }).catch(() => undefined);
  }
}

export async function uploadProfilePhoto(
  uid: string,
  dataUrl: string,
  isPublic: boolean
): Promise<string> {
  const clean = dataUrl.trim();
  if (clean.length > AVATAR_DATA_URL_MAX || !AVATAR_DATA_URL_REGEX.test(clean)) {
    throw new Error('Processed photo exceeded size limit');
  }
  const path = `avatars/${uid}`;
  try {
    await setDoc(doc(db, 'avatars', uid), {
      uid,
      isPublic,
      dataUrl: clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
  await updateMyProfiles(uid, { photoUrl: '' });
  return clean;
}

export async function setGoogleProfilePhoto(
  uid: string,
  googleUrl: string
): Promise<string> {
  const clean = googleUrl.trim().slice(0, PHOTO_URL_MAX);
  if (!PHOTO_URL_REGEX.test(clean)) {
    throw new Error('Invalid Google photo URL');
  }
  await updateMyProfiles(uid, { photoUrl: clean });
  await deleteDoc(doc(db, 'avatars', uid)).catch(() => undefined);
  return clean;
}

export async function removeProfilePhoto(uid: string): Promise<void> {
  await deleteDoc(doc(db, 'avatars', uid)).catch(() => undefined);
  await updateMyProfiles(uid, { photoUrl: '' });
}

export async function fetchMyAvatar(uid: string): Promise<string> {
  try {
    const snap = await getDoc(doc(db, 'avatars', uid));
    if (!snap.exists()) return '';
    return (snap.data() as UserAvatarRecord).dataUrl || '';
  } catch {
    return '';
  }
}

export function subscribePublicAvatars(
  onData: (avatars: Map<string, string>) => void
): Unsubscribe {
  const path = 'avatars';
  const q = query(collection(db, path), where('isPublic', '==', true), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const map = new Map<string, string>();
      snap.docs.forEach((d) => {
        const rec = d.data() as UserAvatarRecord;
        if (rec.uid && rec.dataUrl) map.set(rec.uid, rec.dataUrl);
      });
      onData(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateNotificationSettings(
  uid: string,
  updates: Partial<Pick<NotificationSettingsRecord, 'announcements' | 'privateMessages' | 'groupAlerts'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'notificationSettings', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notificationSettings/${uid}`);
  }
}

export async function touchMyPresence(
  uid: string,
  availableToTalk: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'publicProfiles', uid), {
      availableToTalk,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal presence heartbeat
  }
}

export async function fetchPublicProfiles(): Promise<PublicProfile[]> {
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('isPublic', '==', true),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data({ serverTimestamps: 'estimate' }) as PublicProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicProfiles');
  }
}

export function subscribePublicProfiles(
  onData: (profiles: PublicProfile[]) => void
): Unsubscribe {
  const path = 'publicProfiles';
  const q = query(collection(db, path), where('isPublic', '==', true), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data({ serverTimestamps: 'estimate' }) as PublicProfile));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function fetchMyFollowing(uid: string): Promise<FollowRecord[]> {
  try {
    const q = query(collection(db, 'follows'), where('followerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FollowRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'follows');
  }
}

export function subscribeFollowing(
  uid: string,
  onData: (items: FollowRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'follows'), where('followerUid', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FollowRecord, 'id'>) })));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'follows');
    }
  );
}

export async function fetchMyFollowers(uid: string): Promise<FollowRecord[]> {
  try {
    const q = query(collection(db, 'follows'), where('targetUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FollowRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'follows');
  }
}

export function subscribeMyFollowers(
  uid: string,
  onData: (items: FollowRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'follows'), where('targetUid', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FollowRecord, 'id'>) })));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'follows');
    }
  );
}

export async function isUsernameTaken(username: string, excludeUid: string): Promise<boolean> {
  const clean = username.trim().toLowerCase();
  if (!clean) return false;
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('isPublic', '==', true),
      where('username', '==', clean),
      limit(5)
    );
    const snap = await getDocs(q);
    return snap.docs.some((d) => d.id !== excludeUid);
  } catch {
    return false;
  }
}

export async function toggleFollowUser(
  actor: PublicProfile,
  target: PublicProfile,
  currentlyFollowing: boolean
): Promise<boolean> {
  const followId = `${actor.uid}_${target.uid}`;
  const ref = doc(db, 'follows', followId);
  if (currentlyFollowing) {
    try {
      await deleteDoc(ref);
      return false;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `follows/${followId}`);
    }
  } else {
    try {
      await setDoc(ref, {
        followerUid: actor.uid,
        targetUid: target.uid,
        targetUsername: target.username,
        createdAt: serverTimestamp(),
      });
      await createNotification({
        recipientUid: target.uid,
        actorUid: actor.uid,
        actorUsername: actor.username,
        type: 'follow',
        text: `@${actor.username} started following you`,
      });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `follows/${followId}`);
    }
  }
}

export async function fetchMyBlocks(uid: string): Promise<BlockRecord[]> {
  try {
    const q = query(collection(db, 'blocks'), where('blockerUid', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BlockRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blocks');
  }
}

export function subscribeMyBlocks(
  uid: string,
  onData: (items: BlockRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'blocks'), where('blockerUid', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BlockRecord, 'id'>) })));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'blocks');
    }
  );
}

export async function blockUser(actorUid: string, target: PublicProfile): Promise<void> {
  const blockId = `${actorUid}_${target.uid}`;
  try {
    await setDoc(doc(db, 'blocks', blockId), {
      blockerUid: actorUid,
      blockedUid: target.uid,
      blockedName: target.name,
      blockedUsername: target.username,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `blocks/${blockId}`);
  }
}

export async function unblockUser(actorUid: string, targetUid: string): Promise<void> {
  const blockId = `${actorUid}_${targetUid}`;
  try {
    await deleteDoc(doc(db, 'blocks', blockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blocks/${blockId}`);
  }
}

export async function fetchFollowerFeedPosts(
  uid: string,
  following: FollowRecord[]
): Promise<PostRecord[]> {
  const targetUids = Array.from(
    new Set(
      following
        .filter((f) => f.targetUid && f.targetUid !== uid && f.id === `${uid}_${f.targetUid}`)
        .map((f) => f.targetUid)
    )
  ).slice(0, 10);

  if (!targetUids.length) return [];

  const results = await Promise.all(
    targetUids.map(async (targetUid) => {
      const path = `followerFeeds/${targetUid}/posts`;
      try {
        const snap = await getDocs(query(collection(db, 'followerFeeds', targetUid, 'posts'), limit(15)));
        return snap.docs.map((d) => ({
          id: d.id,
          ...(d.data({ serverTimestamps: 'estimate' }) as Omit<PostRecord, 'id'>),
        }));
      } catch (error) {
        const stillFollowing = await getDoc(doc(db, 'follows', `${uid}_${targetUid}`)).catch(() => null);
        if (stillFollowing && !stillFollowing.exists()) {
          return [];
        }
        handleFirestoreError(error, OperationType.LIST, path);
      }
    })
  );

  return results
    .flat()
    .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
}

export async function fetchPostsFeed(
  uid: string | null,
  following: FollowRecord[]
): Promise<PostRecord[]> {
  const map = new Map<string, PostRecord>();

  try {
    const publicSnap = await getDocs(
      query(collection(db, 'posts'), where('visibility', '==', 'public'), limit(30))
    );
    publicSnap.docs.forEach((d) =>
      map.set(d.id, { id: d.id, ...(d.data({ serverTimestamps: 'estimate' }) as Omit<PostRecord, 'id'>) })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'posts');
  }

  if (uid) {
    try {
      const mySnap = await getDocs(
        query(collection(db, 'posts'), where('authorUid', '==', uid), limit(20))
      );
      mySnap.docs.forEach((d) =>
        map.set(d.id, { id: d.id, ...(d.data({ serverTimestamps: 'estimate' }) as Omit<PostRecord, 'id'>) })
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'posts');
    }

    const followerPosts = await fetchFollowerFeedPosts(uid, following);
    followerPosts.forEach((p) => map.set(p.id, p));
  }

  return Array.from(map.values()).sort(
    (a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)
  );
}

export function subscribePublicPosts(
  onData: (posts: PostRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'posts'), where('visibility', '==', 'public'), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<PostRecord, 'id'>),
      }));
      list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
    }
  );
}

export function subscribeMyPosts(
  uid: string,
  onData: (posts: PostRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'posts'), where('authorUid', '==', uid), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<PostRecord, 'id'>),
      }));
      list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'posts');
    }
  );
}

export async function createPost(
  author: PublicProfile,
  text: string,
  visibility: 'public' | 'followers' = 'public',
  video?: PostVideoAttachment | null,
  imageDataUrl?: string | null
): Promise<void> {
  const clean = text.trim().slice(0, POST_MAX);
  const hasVideo =
    video &&
    VIDEO_URL_REGEX.test(video.videoUrl.trim()) &&
    video.videoUrl.trim().length <= VIDEO_URL_MAX;
  const cleanImage = (imageDataUrl ?? '').trim();
  const hasImage = !hasVideo && isValidMediaImageUrl(cleanImage);
  if (!clean && !hasVideo && !hasImage) return;

  const postRef = doc(collection(db, 'posts'));
  const payload: Record<string, unknown> = {
    authorUid: author.uid,
    authorName: author.name,
    authorUsername: author.username,
    text: clean,
    visibility,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (hasVideo && video) {
    payload.videoUrl = video.videoUrl.trim();
    if (VIDEO_MIME_REGEX.test(video.videoMime)) {
      payload.videoMime = video.videoMime.slice(0, 80);
    }
    const cleanSize = Math.floor(video.videoSize);
    if (Number.isFinite(cleanSize) && cleanSize >= 1 && cleanSize <= VIDEO_MAX_BYTES) {
      payload.videoSize = cleanSize;
    }
    const cleanDur = Math.max(0, Math.min(VIDEO_MAX_DURATION_SEC, Math.round(video.videoDurationSec)));
    payload.videoDurationSec = cleanDur;
    const cleanPoster = (video.videoPosterDataUrl ?? '').trim();
    if (isValidMediaImageUrl(cleanPoster)) {
      payload.videoPosterDataUrl = cleanPoster;
    }
    const cleanDriveId = (video.videoDriveFileId ?? '').trim();
    if (VIDEO_DRIVE_FILE_ID_REGEX.test(cleanDriveId)) {
      payload.videoDriveFileId = cleanDriveId;
    }
  } else if (hasImage) {
    payload.imageDataUrl = cleanImage;
  }

  let committedPayload = payload;
  try {
    await setDoc(postRef, payload);
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    const hasExtendedVideoFields =
      'videoPosterDataUrl' in payload || 'videoDriveFileId' in payload;
    if (
      hasExtendedVideoFields &&
      (code === 'permission-denied' || msg.includes('insufficient permissions'))
    ) {
      const { videoPosterDataUrl: _p, videoDriveFileId: _d, ...basePayload } = payload;
      try {
        await setDoc(postRef, basePayload);
        committedPayload = basePayload;
      } catch (retryError) {
        handleFirestoreError(retryError, OperationType.CREATE, `posts/${postRef.id}`);
      }
    } else {
      handleFirestoreError(error, OperationType.CREATE, `posts/${postRef.id}`);
    }
  }
  if (visibility === 'followers') {
    const followerPostRef = doc(db, 'followerFeeds', author.uid, 'posts', postRef.id);
    try {
      await setDoc(followerPostRef, committedPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `followerFeeds/${author.uid}/posts/${postRef.id}`);
    }
  }
}

export async function updatePost(
  postId: string,
  author: PublicProfile,
  text: string,
  visibility: 'public' | 'followers',
  existingPost?: PostRecord
): Promise<void> {
  const clean = text.trim().slice(0, POST_MAX);
  const hasExistingVideo = Boolean(existingPost?.videoUrl && VIDEO_URL_REGEX.test(existingPost.videoUrl));
  const hasExistingImage = Boolean(existingPost?.imageDataUrl && isValidMediaImageUrl(existingPost.imageDataUrl));
  if (!clean && !hasExistingVideo && !hasExistingImage) return;
  try {
    await updateDoc(doc(db, 'posts', postId), {
      text: clean,
      visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }

  const followerPostRef = doc(db, 'followerFeeds', author.uid, 'posts', postId);
  const followerPath = `followerFeeds/${author.uid}/posts/${postId}`;
  if (visibility === 'followers') {
    let snap;
    try {
      snap = await getDoc(followerPostRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, followerPath);
    }
    if (snap.exists()) {
      try {
        await updateDoc(followerPostRef, {
          text: clean,
          visibility: 'followers',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, followerPath);
      }
    } else {
      const followerPayload: Record<string, unknown> = {
        authorUid: author.uid,
        authorName: author.name,
        authorUsername: author.username,
        text: clean,
        visibility: 'followers',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (hasExistingVideo && existingPost) {
        followerPayload.videoUrl = existingPost.videoUrl;
        if (existingPost.videoMime) followerPayload.videoMime = existingPost.videoMime;
        if (typeof existingPost.videoSize === 'number') followerPayload.videoSize = existingPost.videoSize;
        if (typeof existingPost.videoDurationSec === 'number') {
          followerPayload.videoDurationSec = existingPost.videoDurationSec;
        }
      } else if (hasExistingImage && existingPost?.imageDataUrl) {
        followerPayload.imageDataUrl = existingPost.imageDataUrl;
      }
      try {
        await setDoc(followerPostRef, followerPayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, followerPath);
      }
    }
  } else {
    try {
      await deleteDoc(followerPostRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, followerPath);
    }
  }
}

export async function deletePost(postId: string, authorUid?: string): Promise<void> {
  if (!postId || !auth.currentUser) return;
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
  }
  if (authorUid && authorUid === auth.currentUser.uid) {
    try {
      await deleteDoc(doc(db, 'followerFeeds', authorUid, 'posts', postId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `followerFeeds/${authorUid}/posts/${postId}`);
    }
  }
}

export async function fetchRequests(
  uid: string,
  direction: 'Incoming' | 'Outgoing'
): Promise<ChatRequestRecord[]> {
  const field = direction === 'Incoming' ? 'recipientUid' : 'senderUid';
  try {
    const q = query(collection(db, 'requests'), where(field, '==', uid), limit(30));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data({ serverTimestamps: 'estimate' }) as Omit<ChatRequestRecord, 'id'>),
    }));
    return list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'requests');
  }
}

export function subscribeRequests(
  uid: string,
  direction: 'Incoming' | 'Outgoing',
  onData: (items: ChatRequestRecord[]) => void
): Unsubscribe {
  const field = direction === 'Incoming' ? 'recipientUid' : 'senderUid';
  const q = query(collection(db, 'requests'), where(field, '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<ChatRequestRecord, 'id'>),
      }));
      list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'requests');
    }
  );
}

export async function cancelChatRequest(requestId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'requests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `requests/${requestId}`);
  }
}

export async function sendChatRequest(
  sender: PublicProfile,
  recipient: PublicProfile,
  message: string
): Promise<void> {
  const clean = (message.trim() || `Hi ${recipient.name}, I'd love to connect!`).slice(
    0,
    REQUEST_MESSAGE_MAX
  );
  try {
    await addDoc(collection(db, 'requests'), {
      senderUid: sender.uid,
      senderName: sender.name,
      senderUsername: sender.username,
      recipientUid: recipient.uid,
      recipientName: recipient.name,
      recipientUsername: recipient.username,
      message: clean,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      recipientUid: recipient.uid,
      actorUid: sender.uid,
      actorUsername: sender.username,
      type: 'request',
      text: `@${sender.username} sent you a chat request`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'requests');
  }
}

export async function respondToChatRequest(
  reqItem: ChatRequestRecord,
  myProfile: PublicProfile,
  decision: 'accepted' | 'declined'
): Promise<string | null> {
  try {
    await updateDoc(doc(db, 'requests', reqItem.id), {
      status: decision,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `requests/${reqItem.id}`);
  }

  let createdChatId: string | null = null;
  if (decision === 'accepted') {
    const sorted = [reqItem.senderUid, reqItem.recipientUid].sort();
    const chatId = `${sorted[0]}_${sorted[1]}`;
    const chatRef = doc(db, 'chats', chatId);
    let existingChat;
    try {
      existingChat = await getDoc(chatRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `chats/${chatId}`);
    }
    if (!existingChat.exists()) {
      try {
        await setDoc(chatRef, {
          participantIds: sorted,
          isGroup: false,
          title: `${reqItem.senderName} & ${reqItem.recipientName}`.slice(0, 60),
          participantSummary: `${reqItem.senderName}, ${reqItem.recipientName}`.slice(0, 200),
          createdByUid: myProfile.uid,
          lastMessage: reqItem.message.slice(0, REQUEST_MESSAGE_MAX),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `chats/${chatId}`);
      }
    }
    createdChatId = chatId;
  }

  await createNotification({
    recipientUid: reqItem.senderUid,
    actorUid: myProfile.uid,
    actorUsername: myProfile.username,
    type: 'request',
    text: `@${myProfile.username} ${decision} your chat request`,
  });

  return createdChatId;
}

export async function startOrOpenDirectChat(
  me: PublicProfile,
  other: PublicProfile
): Promise<string> {
  const sorted = [me.uid, other.uid].sort();
  const chatId = `${sorted[0]}_${sorted[1]}`;
  const chatRef = doc(db, 'chats', chatId);
  let snap;
  try {
    snap = await getDoc(chatRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `chats/${chatId}`);
  }
  if (!snap.exists()) {
    try {
      await setDoc(chatRef, {
        participantIds: sorted,
        isGroup: false,
        title: `${me.name} & ${other.name}`.slice(0, 60),
        participantSummary: `${me.name}, ${other.name}`.slice(0, 200),
        createdByUid: me.uid,
        lastMessage: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `chats/${chatId}`);
    }
  }
  return chatId;
}

export async function createGroupChat(
  me: PublicProfile,
  title: string,
  members: PublicProfile[]
): Promise<string> {
  const uniqueUids = Array.from(new Set([me.uid, ...members.map((m) => m.uid)])).slice(0, 20);
  if (uniqueUids.length < 2) {
    throw new Error('Select at least one other member for a group chat');
  }
  const cleanTitle = title.trim().slice(0, 60) || 'Group Chat';
  const summary = [me.name, ...members.map((m) => m.name)].join(', ').slice(0, 200);
  try {
    const docRef = await addDoc(collection(db, 'chats'), {
      participantIds: uniqueUids,
      isGroup: true,
      title: cleanTitle,
      participantSummary: summary,
      createdByUid: me.uid,
      lastMessage: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await Promise.all(
      uniqueUids
        .filter((id) => id !== me.uid)
        .map((recipientUid) =>
          createNotification({
            recipientUid,
            actorUid: me.uid,
            actorUsername: me.username,
            type: 'group_message',
            text: `@${me.username} added you to group "${cleanTitle}"`,
          })
        )
    );
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'chats');
  }
}

export async function fetchMyChats(uid: string): Promise<ChatRecord[]> {
  try {
    const q = query(
      collection(db, 'chats'),
      where('participantIds', 'array-contains', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data({ serverTimestamps: 'estimate' }) as Omit<ChatRecord, 'id'>),
    }));
    return list.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'chats');
  }
}

export function subscribeMyChats(
  uid: string,
  onData: (chats: ChatRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'chats'),
    where('participantIds', 'array-contains', uid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<ChatRecord, 'id'>),
      }));
      list.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'chats');
    }
  );
}

export function subscribeChatMessages(
  chatId: string,
  onData: (messages: ChatMessageRecord[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const path = `chats/${chatId}/messages`;
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        pending: d.metadata.hasPendingWrites,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<ChatMessageRecord, 'id' | 'pending'>),
      }));
      list.sort((a, b) => {
        const am = getTimestampMs(a.createdAt) || Number.MAX_SAFE_INTEGER;
        const bm = getTimestampMs(b.createdAt) || Number.MAX_SAFE_INTEGER;
        return am - bm;
      });
      onData(list);
    },
    (error) => {
      onError?.(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeChatPreviewMessages(
  chatId: string,
  onData: (messages: ChatMessageRecord[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        pending: d.metadata.hasPendingWrites,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<ChatMessageRecord, 'id' | 'pending'>),
      }));
      onData(list);
    },
    () => {
      // Non-fatal background unread count listener
    }
  );
}

export function subscribeChatReceipts(
  chatId: string,
  onData: (receipts: ChatReceiptRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'chats', chatId, 'receipts'), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map(
        (d) => d.data({ serverTimestamps: 'estimate' }) as ChatReceiptRecord
      );
      onData(list);
    },
    () => {
      // Non-fatal receipt listener
    }
  );
}

const ALLOWED_RECEIPT_KEYS = new Set([
  'uid',
  'deliveredAt',
  'readAt',
  'typingActivity',
  'typingAt',
  'updatedAt',
]);

function isCleanExistingReceipt(
  data: Record<string, unknown> | undefined,
  uid: string
): boolean {
  if (!data) return false;
  if (data.uid !== uid || !data.deliveredAt) return false;
  return Object.keys(data).every(
    (k) => ALLOWED_RECEIPT_KEYS.has(k) && data[k] !== null && data[k] !== undefined
  );
}

export async function upsertChatReceipt(
  chatId: string,
  uid: string,
  markRead: boolean
): Promise<void> {
  if (!chatId || !uid || !auth.currentUser || auth.currentUser.uid !== uid) return;
  const ref = doc(db, 'chats', chatId, 'receipts', uid);
  const path = `chats/${chatId}/receipts/${uid}`;
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const existingData = snap.exists()
    ? (snap.data() as Record<string, unknown>)
    : undefined;

  if (!snap.exists() || !isCleanExistingReceipt(existingData, uid)) {
    const payload: Record<string, unknown> = {
      uid,
      deliveredAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (markRead) {
      payload.readAt = serverTimestamp();
    }
    try {
      await setDoc(ref, payload);
    } catch (error) {
      handleFirestoreError(
        error,
        snap.exists() ? OperationType.UPDATE : OperationType.CREATE,
        path
      );
    }
  } else {
    const updates: Record<string, unknown> = {
      deliveredAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (markRead) {
      updates.readAt = serverTimestamp();
    }
    try {
      await updateDoc(ref, updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function setChatTypingActivity(
  chatId: string,
  uid: string,
  activity: TypingActivityState
): Promise<void> {
  if (!chatId || !uid || !auth.currentUser || auth.currentUser.uid !== uid) return;
  const ref = doc(db, 'chats', chatId, 'receipts', uid);
  const path = `chats/${chatId}/receipts/${uid}`;
  let op: OperationType = OperationType.GET;
  try {
    const snap = await getDoc(ref);
    const existingData = snap.exists()
      ? (snap.data() as Record<string, unknown>)
      : undefined;
    if (!snap.exists() || !isCleanExistingReceipt(existingData, uid)) {
      op = snap.exists() ? OperationType.UPDATE : OperationType.CREATE;
      await setDoc(ref, {
        uid,
        deliveredAt: serverTimestamp(),
        readAt: serverTimestamp(),
        typingActivity: activity,
        typingAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      op = OperationType.UPDATE;
      await updateDoc(ref, {
        typingActivity: activity,
        typingAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    // Log structured context cleanly without breaking compose UX on transient network hiccups
    try {
      handleFirestoreError(error, op, path);
    } catch {
      // Non-fatal typing indicator error
    }
  }
}

export async function sendChatMessage(
  chat: ChatRecord,
  sender: PublicProfile,
  text: string,
  imageDataUrl?: string | null,
  audioDataUrl?: string | null,
  audioDurationSec?: number | null
): Promise<string | null> {
  const clean = text.trim().slice(0, CHAT_MESSAGE_MAX);
  const cleanImage = (imageDataUrl ?? '').trim();
  const hasImage = isValidMediaImageUrl(cleanImage);
  const cleanAudio = (audioDataUrl ?? '').trim();
  const hasAudio = isValidMediaAudioUrl(cleanAudio);
  const safeDuration =
    hasAudio && typeof audioDurationSec === 'number' && Number.isFinite(audioDurationSec)
      ? Math.max(1, Math.min(AUDIO_MAX_DURATION_SEC, Math.round(audioDurationSec)))
      : hasAudio
      ? 1
      : undefined;

  if (!clean && !hasImage && !hasAudio) return null;

  const payload: Record<string, unknown> = {
    chatId: chat.id,
    senderUid: sender.uid,
    senderUsername: sender.username,
    text: clean,
    createdAt: serverTimestamp(),
  };
  if (hasImage) {
    payload.imageDataUrl = cleanImage;
  }
  if (hasAudio) {
    payload.audioDataUrl = cleanAudio;
    if (safeDuration !== undefined) {
      payload.audioDurationSec = safeDuration;
    }
  }

  const previewSummary = clean || (hasAudio ? `Voice note (${safeDuration ?? 1}s)` : hasImage ? 'Photo' : '');
  try {
    const msgRef = await addDoc(collection(db, 'chats', chat.id, 'messages'), payload);
    await updateDoc(doc(db, 'chats', chat.id), {
      lastMessage: previewSummary.slice(0, REQUEST_MESSAGE_MAX),
      updatedAt: serverTimestamp(),
    });
    const notifType = chat.isGroup ? 'group_message' : 'message';
    const prefix = chat.isGroup ? `[${chat.title}] ` : '';
    await Promise.allSettled(
      chat.participantIds
        .filter((id) => id !== sender.uid)
        .map((recipientUid) =>
          createNotification({
            recipientUid,
            actorUid: sender.uid,
            actorUsername: sender.username,
            type: notifType,
            text: `${prefix}@${sender.username}: ${previewSummary.slice(0, 110)}`,
          })
        )
    );
    return msgRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `chats/${chat.id}/messages`);
  }
}

function resolvePushTargetUrl(
  type: 'follow' | 'request' | 'message' | 'group_message' | 'invite' | 'like' | 'comment',
  actorUsername: string
): string {
  if (type === 'message' || type === 'group_message') return '/?tab=Chat';
  if (type === 'request') return '/?tab=Requests';
  if (type === 'like' || type === 'comment') return '/?tab=Timeline';
  if ((type === 'follow' || type === 'invite') && actorUsername) {
    return `/?u=${encodeURIComponent(actorUsername)}`;
  }
  return '/';
}

async function dispatchBackgroundPushBestEffort(input: {
  recipientUid: string;
  actorUsername: string;
  type: 'follow' | 'request' | 'message' | 'group_message' | 'invite' | 'like' | 'comment';
  text: string;
}): Promise<void> {
  if (typeof fetch !== 'function' || !auth.currentUser) return;
  try {
    const idToken = await auth.currentUser.getIdToken();
    await fetch(apiUrl('/api/push/dispatch'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipientUid: input.recipientUid,
        title: 'Bitacorner',
        body: input.text.slice(0, 200),
        url: resolvePushTargetUrl(input.type, input.actorUsername),
        tag: `bc_${input.type}`,
      }),
    });
  } catch {
    // Non-fatal best-effort push delivery
  }
}

export async function createNotification(input: {
  recipientUid: string;
  actorUid: string;
  actorUsername: string;
  type: 'follow' | 'request' | 'message' | 'group_message' | 'invite' | 'like' | 'comment';
  text: string;
}): Promise<void> {
  if (input.recipientUid === input.actorUid) return;
  try {
    await addDoc(collection(db, 'notifications'), {
      recipientUid: input.recipientUid,
      actorUid: input.actorUid,
      actorUsername: input.actorUsername,
      type: input.type,
      text: input.text.slice(0, 200),
      read: false,
      createdAt: serverTimestamp(),
    });
    void dispatchBackgroundPushBestEffort(input);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'notifications');
  }
}

export async function fetchMyNotifications(uid: string): Promise<NotificationRecord[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data({ serverTimestamps: 'estimate' }) as Omit<NotificationRecord, 'id'>),
    }));
    return list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export function subscribeNotifications(
  uid: string,
  onData: (items: NotificationRecord[]) => void
): Unsubscribe {
  const path = 'notifications';
  const q = query(collection(db, path), where('recipientUid', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<NotificationRecord, 'id'>),
      }));
      list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(items: NotificationRecord[]): Promise<void> {
  const unread = items.filter((n) => !n.read);
  await Promise.all(unread.map((n) => markNotificationRead(n.id)));
}

export async function deleteNotification(notificationId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'notifications', notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notifications/${notificationId}`);
  }
}

export async function fetchAnnouncements(): Promise<AnnouncementRecord[]> {
  try {
    const q = query(collection(db, 'announcements'), where('active', '==', true), limit(10));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data({ serverTimestamps: 'estimate' }) as Omit<AnnouncementRecord, 'id'>),
    }));
    return list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'announcements');
  }
}

export function subscribeAnnouncements(
  onData: (items: AnnouncementRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'announcements'), where('active', '==', true), limit(10));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<AnnouncementRecord, 'id'>),
      }));
      list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'announcements');
    }
  );
}

export async function createAnnouncement(
  authorUid: string,
  title: string,
  body: string
): Promise<void> {
  const cleanTitle = title.trim().slice(0, 80);
  const cleanBody = body.trim().slice(0, 400);
  if (cleanTitle.length < 2 || cleanBody.length < 2) return;
  try {
    await addDoc(collection(db, 'announcements'), {
      title: cleanTitle,
      body: cleanBody,
      authorUid,
      active: true,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'announcements');
  }
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'announcements', announcementId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `announcements/${announcementId}`);
  }
}

export function subscribeRatings(
  onData: (ratings: UserRatingRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'ratings'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data({ serverTimestamps: 'estimate' }) as Omit<UserRatingRecord, 'id'>),
        }))
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'ratings');
    }
  );
}

export async function setUserRating(
  raterUid: string,
  targetUid: string,
  score: number
): Promise<void> {
  const cleanScore = Math.max(1, Math.min(5, Math.round(score)));
  const ratingId = `${raterUid}_${targetUid}`;
  const path = `ratings/${ratingId}`;
  const ref = doc(db, 'ratings', ratingId);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        raterUid,
        targetUid,
        score: cleanScore,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(ref, {
        score: cleanScore,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export function getPersonalInviteId(uid: string): string {
  return `personal_${uid}`.slice(0, 128);
}

export async function ensurePersonalInvitation(
  me: PublicProfile,
  defaultMessage = ''
): Promise<InvitationRecord> {
  const inviteId = getPersonalInviteId(me.uid);
  const path = `invitations/${inviteId}`;
  const ref = doc(db, 'invitations', inviteId);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (snap.exists()) {
    const existing = {
      id: snap.id,
      ...(snap.data({ serverTimestamps: 'estimate' }) as Omit<InvitationRecord, 'id'>),
    };
    if (existing.status === 'active') {
      return existing;
    }
    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const cleanMsg = defaultMessage.trim().slice(0, INVITE_MESSAGE_MAX);
  try {
    await setDoc(ref, {
      inviterUid: me.uid,
      inviterName: me.name,
      inviterUsername: me.username,
      message: cleanMsg,
      mode: 'multi',
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: inviteId,
    inviterUid: me.uid,
    inviterName: me.name,
    inviterUsername: me.username,
    message: cleanMsg,
    mode: 'multi',
    status: 'active',
    createdAt: { seconds: Math.floor(Date.now() / 1000) },
    updatedAt: { seconds: Math.floor(Date.now() / 1000) },
  };
}

export async function createFriendInvitation(
  me: PublicProfile,
  mode: 'multi' | 'single',
  message: string
): Promise<InvitationRecord> {
  const rand = Math.random().toString(36).slice(2, 8);
  const inviteId = `inv_${Date.now().toString(36)}_${rand}`;
  const path = `invitations/${inviteId}`;
  const cleanMsg = message.trim().slice(0, INVITE_MESSAGE_MAX);
  try {
    await setDoc(doc(db, 'invitations', inviteId), {
      inviterUid: me.uid,
      inviterName: me.name,
      inviterUsername: me.username,
      message: cleanMsg,
      mode,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: inviteId,
    inviterUid: me.uid,
    inviterName: me.name,
    inviterUsername: me.username,
    message: cleanMsg,
    mode,
    status: 'active',
    createdAt: { seconds: Math.floor(Date.now() / 1000) },
    updatedAt: { seconds: Math.floor(Date.now() / 1000) },
  };
}

export async function fetchMyInvitations(uid: string): Promise<InvitationRecord[]> {
  try {
    const q = query(
      collection(db, 'invitations'),
      where('inviterUid', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data({ serverTimestamps: 'estimate' }) as Omit<InvitationRecord, 'id'>),
    }));
    return list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'invitations');
  }
}

export function subscribeMyInvitations(
  uid: string,
  onData: (items: InvitationRecord[]) => void
): Unsubscribe {
  const path = 'invitations';
  const q = query(collection(db, path), where('inviterUid', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<InvitationRecord, 'id'>),
      }));
      list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function fetchInviteClaims(inviteId: string): Promise<InviteClaimRecord[]> {
  const path = `invitations/${inviteId}/claims`;
  try {
    const q = query(collection(db, 'invitations', inviteId, 'claims'), limit(50));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data({ serverTimestamps: 'estimate' }) as Omit<InviteClaimRecord, 'id'>),
    }));
    return list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function revokeInvitation(inviteId: string): Promise<void> {
  const path = `invitations/${inviteId}`;
  try {
    await updateDoc(doc(db, 'invitations', inviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInvitation(inviteId: string): Promise<void> {
  const path = `invitations/${inviteId}`;
  try {
    await deleteDoc(doc(db, 'invitations', inviteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchInvitationById(inviteId: string): Promise<{
  invitation: InvitationRecord | null;
  inviterProfile: PublicProfile | null;
  alreadyClaimed: boolean;
}> {
  const cleanId = inviteId.trim();
  if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(cleanId)) {
    return { invitation: null, inviterProfile: null, alreadyClaimed: false };
  }
  const path = `invitations/${cleanId}`;
  let snap;
  try {
    snap = await getDoc(doc(db, 'invitations', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
  if (!snap.exists()) {
    return { invitation: null, inviterProfile: null, alreadyClaimed: false };
  }
  const invitation: InvitationRecord = {
    id: snap.id,
    ...(snap.data({ serverTimestamps: 'estimate' }) as Omit<InvitationRecord, 'id'>),
  };

  let inviterProfile: PublicProfile | null = null;
  try {
    const profSnap = await getDoc(doc(db, 'publicProfiles', invitation.inviterUid));
    if (profSnap.exists()) {
      inviterProfile = profSnap.data({ serverTimestamps: 'estimate' }) as PublicProfile;
    }
  } catch {
    inviterProfile = null;
  }

  let alreadyClaimed = false;
  const uid = auth.currentUser?.uid;
  if (uid && uid !== invitation.inviterUid) {
    try {
      const claimSnap = await getDoc(
        doc(db, 'invitations', cleanId, 'claims', uid)
      );
      alreadyClaimed = claimSnap.exists();
    } catch {
      alreadyClaimed = false;
    }
  }

  return { invitation, inviterProfile, alreadyClaimed };
}

export async function acceptInvitation(
  invitation: InvitationRecord,
  me: PublicProfile
): Promise<'accepted' | 'already_claimed' | 'unavailable'> {
  if (me.uid === invitation.inviterUid) return 'unavailable';
  if (invitation.status !== 'active') return 'unavailable';

  const claimRef = doc(db, 'invitations', invitation.id, 'claims', me.uid);
  let existingClaim;
  try {
    existingClaim = await getDoc(claimRef);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `invitations/${invitation.id}/claims/${me.uid}`
    );
  }
  if (existingClaim.exists()) {
    return 'already_claimed';
  }

  const batch = writeBatch(db);
  batch.set(claimRef, {
    inviteId: invitation.id,
    inviterUid: invitation.inviterUid,
    claimerUid: me.uid,
    claimerName: me.name,
    claimerUsername: me.username,
    createdAt: serverTimestamp(),
  });
  if (invitation.mode === 'single') {
    batch.update(doc(db, 'invitations', invitation.id), {
      status: 'claimed',
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `invitations/${invitation.id}/claims/${me.uid}`
    );
  }

  const followId = `${me.uid}_${invitation.inviterUid}`;
  const followRef = doc(db, 'follows', followId);
  try {
    const fSnap = await getDoc(followRef);
    if (!fSnap.exists()) {
      await setDoc(followRef, {
        followerUid: me.uid,
        targetUid: invitation.inviterUid,
        targetUsername: invitation.inviterUsername,
        createdAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-fatal if already following or restricted
  }

  await createNotification({
    recipientUid: invitation.inviterUid,
    actorUid: me.uid,
    actorUsername: me.username,
    type: 'invite',
    text: `@${me.username} accepted your friend invite`,
  }).catch(() => undefined);

  return 'accepted';
}

export async function fetchPostEngagement(postId: string): Promise<{
  likes: PostLikeRecord[];
  commentsCount: number;
}> {
  const [likesSnap, commentsSnap] = await Promise.all([
    getDocs(query(collection(db, 'posts', postId, 'likes'), limit(100))),
    getDocs(query(collection(db, 'posts', postId, 'comments'), limit(50))),
  ]);
  const likes = likesSnap.docs.map(
    (d) => d.data({ serverTimestamps: 'estimate' }) as PostLikeRecord
  );
  return {
    likes,
    commentsCount: commentsSnap.size,
  };
}

export async function togglePostLike(
  post: PostRecord,
  actor: PublicProfile,
  currentlyLiked: boolean
): Promise<boolean> {
  const likeRef = doc(db, 'posts', post.id, 'likes', actor.uid);
  const path = `posts/${post.id}/likes/${actor.uid}`;
  if (currentlyLiked) {
    try {
      await deleteDoc(likeRef);
      return false;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  } else {
    try {
      await setDoc(likeRef, {
        postId: post.id,
        uid: actor.uid,
        username: actor.username,
        createdAt: serverTimestamp(),
      });
      await createNotification({
        recipientUid: post.authorUid,
        actorUid: actor.uid,
        actorUsername: actor.username,
        type: 'like',
        text: `@${actor.username} liked your Timeline post`,
      }).catch(() => undefined);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}

export function subscribePostComments(
  postId: string,
  onData: (comments: PostCommentRecord[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const path = `posts/${postId}/comments`;
  const q = query(collection(db, 'posts', postId, 'comments'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<PostCommentRecord, 'id'>),
      }));
      list.sort((a, b) => getTimestampMs(a.createdAt) - getTimestampMs(b.createdAt));
      onData(list);
    },
    (error) => {
      onError?.(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addPostComment(
  post: PostRecord,
  actor: PublicProfile,
  text: string
): Promise<void> {
  const clean = text.trim().slice(0, COMMENT_MAX);
  if (!clean) return;
  const path = `posts/${post.id}/comments`;
  try {
    await addDoc(collection(db, 'posts', post.id, 'comments'), {
      postId: post.id,
      authorUid: actor.uid,
      authorName: actor.name,
      authorUsername: actor.username,
      text: clean,
      createdAt: serverTimestamp(),
    });
    await createNotification({
      recipientUid: post.authorUid,
      actorUid: actor.uid,
      actorUsername: actor.username,
      type: 'comment',
      text: `@${actor.username} commented: "${clean.slice(0, 90)}"`,
    }).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePostComment(postId: string, commentId: string): Promise<void> {
  const path = `posts/${postId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'posts', postId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePublicMeetups(
  onData: (items: MeetupRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'meetups'), where('visibility', '==', 'public'), limit(25));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<MeetupRecord, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'meetups');
    }
  );
}

export function subscribeMyMeetups(
  uid: string,
  onData: (items: MeetupRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'meetups'), where('hostUid', '==', uid), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<MeetupRecord, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'meetups');
    }
  );
}

export async function createMeetup(
  host: PublicProfile,
  input: {
    title: string;
    description: string;
    startsAtIso: string;
    locationName: string;
    locationAddress: string;
    lat: number;
    lng: number;
    meetUri?: string;
    visibility?: 'public' | 'followers';
  }
): Promise<string> {
  const title = input.title.trim().slice(0, MEETUP_TITLE_MAX);
  const description = input.description.trim().slice(0, MEETUP_DESC_MAX);
  const startsAtIso = input.startsAtIso.trim().slice(0, MEETUP_TIME_MAX);
  const locationName = input.locationName.trim().slice(0, MEETUP_LOC_NAME_MAX);
  const locationAddress = input.locationAddress.trim().slice(0, MEETUP_LOC_ADDR_MAX);
  if (title.length < 2 || startsAtIso.length < 10 || !locationName) {
    throw new Error('Meetup requires a title, date/time, and pinned venue');
  }
  const lat = Number(input.lat);
  const lng = Number(input.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new Error('Invalid map coordinates');
  }

  const ref = doc(collection(db, 'meetups'));
  const payload: Record<string, unknown> = {
    hostUid: host.uid,
    hostName: host.name,
    hostUsername: host.username,
    title,
    description,
    startsAtIso,
    locationName,
    locationAddress,
    lat,
    lng,
    visibility: input.visibility === 'followers' ? 'followers' : 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const cleanMeetUri = (input.meetUri ?? '').trim().slice(0, MEETUP_URL_MAX);
  if (cleanMeetUri && MEETUP_URL_REGEX.test(cleanMeetUri)) {
    payload.meetUri = cleanMeetUri;
  }

  try {
    await setDoc(ref, payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `meetups/${ref.id}`);
  }
}

export async function updateMeetupMeetUri(
  meetupId: string,
  meetUri: string
): Promise<void> {
  const clean = meetUri.trim().slice(0, MEETUP_URL_MAX);
  if (!clean || !MEETUP_URL_REGEX.test(clean)) {
    throw new Error('Invalid Google Meet URL');
  }
  const path = `meetups/${meetupId}`;
  try {
    await updateDoc(doc(db, 'meetups', meetupId), {
      meetUri: clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMeetup(meetupId: string): Promise<void> {
  const path = `meetups/${meetupId}`;
  try {
    await deleteDoc(doc(db, 'meetups', meetupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchMeetupRsvps(meetupId: string): Promise<MeetupRsvpRecord[]> {
  const path = `meetups/${meetupId}/rsvps`;
  try {
    const snap = await getDocs(query(collection(db, 'meetups', meetupId, 'rsvps'), limit(100)));
    return snap.docs.map(
      (d) => d.data({ serverTimestamps: 'estimate' }) as MeetupRsvpRecord
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertMeetupRsvp(
  meetupId: string,
  actor: PublicProfile,
  status: 'going' | 'interested'
): Promise<void> {
  const ref = doc(db, 'meetups', meetupId, 'rsvps', actor.uid);
  const path = `meetups/${meetupId}/rsvps/${actor.uid}`;
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (!snap.exists()) {
    try {
      await setDoc(ref, {
        meetupId,
        uid: actor.uid,
        name: actor.name,
        username: actor.username,
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(ref, {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
}

export async function removeMeetupRsvp(meetupId: string, uid: string): Promise<void> {
  const path = `meetups/${meetupId}/rsvps/${uid}`;
  try {
    await deleteDoc(doc(db, 'meetups', meetupId, 'rsvps', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface DriveBackupStateRecord {
  uid: string;
  connected: boolean;
  accountEmail: string;
  accountName: string;
  includeProfileAndSettings: boolean;
  includePosts: boolean;
  includeVideos: boolean;
  connectedAtIso?: string;
  lastBackupAtIso?: string;
  lastBackupFileName?: string;
  lastPostsBackedUp: number;
  lastVideosBackedUp: number;
  updatedAt?: TimestampLike;
}

export async function fetchMyDriveBackupState(uid: string): Promise<DriveBackupStateRecord | null> {
  const path = `driveBackups/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'driveBackups', uid));
    if (!snap.exists()) return null;
    return snap.data() as DriveBackupStateRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveMyDriveBackupState(
  uid: string,
  patch: Partial<Omit<DriveBackupStateRecord, 'uid' | 'updatedAt'>>
): Promise<DriveBackupStateRecord> {
  const ref = doc(db, 'driveBackups', uid);
  const path = `driveBackups/${uid}`;
  let existing: DriveBackupStateRecord | null = null;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) existing = snap.data() as DriveBackupStateRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const nextPayload: Record<string, unknown> = {
    uid,
    connected: patch.connected ?? existing?.connected ?? false,
    accountEmail: (patch.accountEmail ?? existing?.accountEmail ?? '').slice(0, 160),
    accountName: (patch.accountName ?? existing?.accountName ?? '').slice(0, 120),
    includeProfileAndSettings:
      patch.includeProfileAndSettings ?? existing?.includeProfileAndSettings ?? true,
    includePosts: patch.includePosts ?? existing?.includePosts ?? true,
    includeVideos: patch.includeVideos ?? existing?.includeVideos ?? true,
    lastPostsBackedUp: Math.max(
      0,
      Math.floor(patch.lastPostsBackedUp ?? existing?.lastPostsBackedUp ?? 0)
    ),
    lastVideosBackedUp: Math.max(
      0,
      Math.floor(patch.lastVideosBackedUp ?? existing?.lastVideosBackedUp ?? 0)
    ),
    updatedAt: serverTimestamp(),
  };

  const connectedAtIso = patch.connectedAtIso ?? existing?.connectedAtIso;
  if (connectedAtIso) nextPayload.connectedAtIso = connectedAtIso.slice(0, 40);
  const lastBackupAtIso = patch.lastBackupAtIso ?? existing?.lastBackupAtIso;
  if (lastBackupAtIso) nextPayload.lastBackupAtIso = lastBackupAtIso.slice(0, 40);
  const lastBackupFileName = patch.lastBackupFileName ?? existing?.lastBackupFileName;
  if (lastBackupFileName) nextPayload.lastBackupFileName = lastBackupFileName.slice(0, 120);

  if (!existing) {
    try {
      await setDoc(ref, nextPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    const updatePayload = { ...nextPayload };
    delete updatePayload.uid;
    try {
      await updateDoc(ref, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return nextPayload as unknown as DriveBackupStateRecord;
}

export function subscribePublicLiveStreams(
  onData: (items: LiveStreamRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'liveStreams'), where('visibility', '==', 'public'), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<LiveStreamRecord, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'liveStreams');
    }
  );
}

export function subscribeMyLiveStreams(
  uid: string,
  onData: (items: LiveStreamRecord[]) => void
): Unsubscribe {
  const q = query(collection(db, 'liveStreams'), where('hostUid', '==', uid), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<LiveStreamRecord, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'liveStreams');
    }
  );
}

export async function fetchLiveStreamById(streamId: string): Promise<LiveStreamRecord | null> {
  const cleanId = streamId.trim();
  if (!cleanId) return null;
  const path = `liveStreams/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'liveStreams', cleanId));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data({ serverTimestamps: 'estimate' }) as Omit<LiveStreamRecord, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createLiveStream(
  host: PublicProfile,
  input: {
    title: string;
    description: string;
    category: LiveStreamCategory;
    streamUrl?: string;
    startsAtIso?: string;
    status: 'live' | 'scheduled';
    visibility?: LiveStreamVisibility;
  }
): Promise<string> {
  const title = input.title.trim().slice(0, LIVE_STREAM_TITLE_MAX);
  const description = input.description.trim().slice(0, LIVE_STREAM_DESC_MAX);
  if (title.length < 2) {
    throw new Error('Live stream title must be at least 2 characters');
  }
  const category = (LIVE_STREAM_CATEGORIES as readonly string[]).includes(input.category)
    ? input.category
    : 'General';
  const cleanUrl = (input.streamUrl ?? '').trim().slice(0, LIVE_STREAM_URL_MAX);
  if (cleanUrl && !isValidLiveStreamHttpsUrl(cleanUrl)) {
    throw new Error('Only built-in Bitacorner video room links are supported (no Zoom, Google Meet, Jitsi, or external links).');
  }
  const cleanStarts = (input.startsAtIso ?? '').trim().slice(0, 40);

  const ref = doc(collection(db, 'liveStreams'));
  const payload: Record<string, unknown> = {
    hostUid: host.uid,
    hostName: host.name,
    hostUsername: host.username,
    title,
    description,
    category,
    status: input.status === 'scheduled' ? 'scheduled' : 'live',
    visibility: input.visibility === 'followers' ? 'followers' : 'public',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanUrl) payload.streamUrl = cleanUrl;
  if (cleanStarts) payload.startsAtIso = cleanStarts;

  try {
    await setDoc(ref, payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `liveStreams/${ref.id}`);
  }
}

export async function updateLiveStream(
  streamId: string,
  patch: Partial<{
    title: string;
    description: string;
    category: LiveStreamCategory;
    streamUrl: string;
    startsAtIso: string;
    status: LiveStreamStatus;
    visibility: LiveStreamVisibility;
  }>
): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.title === 'string') payload.title = patch.title.trim().slice(0, LIVE_STREAM_TITLE_MAX);
  if (typeof patch.description === 'string') payload.description = patch.description.trim().slice(0, LIVE_STREAM_DESC_MAX);
  if (typeof patch.category === 'string' && (LIVE_STREAM_CATEGORIES as readonly string[]).includes(patch.category)) {
    payload.category = patch.category;
  }
  if (typeof patch.streamUrl === 'string') {
    const cleanUrl = patch.streamUrl.trim().slice(0, LIVE_STREAM_URL_MAX);
    if (cleanUrl && !isValidLiveStreamHttpsUrl(cleanUrl)) {
      throw new Error('Only built-in Bitacorner video room links are supported (no Zoom, Google Meet, Jitsi, or external links).');
    }
    payload.streamUrl = cleanUrl;
  }
  if (typeof patch.startsAtIso === 'string') payload.startsAtIso = patch.startsAtIso.trim().slice(0, 40);
  if (patch.status) payload.status = patch.status;
  if (patch.visibility) payload.visibility = patch.visibility;

  const path = `liveStreams/${streamId}`;
  try {
    await updateDoc(doc(db, 'liveStreams', streamId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLiveStream(streamId: string): Promise<void> {
  const path = `liveStreams/${streamId}`;
  try {
    await deleteDoc(doc(db, 'liveStreams', streamId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeLiveStreamMessages(
  streamId: string,
  onData: (items: LiveStreamMessageRecord[]) => void
): Unsubscribe {
  const path = `liveStreams/${streamId}/messages`;
  const q = query(collection(db, 'liveStreams', streamId, 'messages'), orderBy('createdAt', 'asc'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<LiveStreamMessageRecord, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendLiveStreamMessage(
  streamId: string,
  author: PublicProfile,
  text: string,
  kind: LiveStreamMessageKind = 'chat'
): Promise<string> {
  const cleanText = text.trim().slice(0, LIVE_STREAM_MSG_MAX);
  if (!cleanText) {
    throw new Error('Write a message first');
  }
  const ref = doc(collection(db, 'liveStreams', streamId, 'messages'));
  const path = `liveStreams/${streamId}/messages/${ref.id}`;
  try {
    await setDoc(ref, {
      streamId,
      authorUid: author.uid,
      authorName: author.name,
      authorUsername: author.username,
      text: cleanText,
      kind: kind === 'question' ? 'question' : 'chat',
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteLiveStreamMessage(
  streamId: string,
  messageId: string
): Promise<void> {
  const path = `liveStreams/${streamId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'liveStreams', streamId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeLiveStreamViewers(
  streamId: string,
  onData: (items: LiveStreamViewerRecord[]) => void
): Unsubscribe {
  const path = `liveStreams/${streamId}/viewers`;
  const q = query(collection(db, 'liveStreams', streamId, 'viewers'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        ...(d.data({ serverTimestamps: 'estimate' }) as LiveStreamViewerRecord),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function joinLiveStreamViewer(
  streamId: string,
  viewer: PublicProfile
): Promise<void> {
  const ref = doc(db, 'liveStreams', streamId, 'viewers', viewer.uid);
  const path = `liveStreams/${streamId}/viewers/${viewer.uid}`;
  try {
    await setDoc(ref, {
      streamId,
      uid: viewer.uid,
      name: viewer.name,
      username: viewer.username,
      joinedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function leaveLiveStreamViewer(
  streamId: string,
  uid: string
): Promise<void> {
  const path = `liveStreams/${streamId}/viewers/${uid}`;
  try {
    await deleteDoc(doc(db, 'liveStreams', streamId, 'viewers', uid));
  } catch {
    // Non-fatal cleanup error when leaving stream room
  }
}

export async function dispatchIncomingCallPush(input: {
  recipientUid: string;
  callerName: string;
  callId: string;
  mode: CallMode;
}): Promise<void> {
  if (typeof fetch !== 'function' || !auth.currentUser) return;
  try {
    const idToken = await auth.currentUser.getIdToken();
    const label = input.mode === 'video' ? 'video call' : 'voice call';
    await fetch(apiUrl('/api/push/dispatch'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipientUid: input.recipientUid,
        title: `Incoming ${label}`,
        body: `${input.callerName} is calling you on Bitacorner`,
        url: buildCallPushUrl(input.callId, input.mode),
        tag: `bc_call_${input.callId}`,
      }),
    });
  } catch {
    // Non-fatal best-effort push delivery for backgrounded callees
  }
}

export async function dispatchMissedCallPush(input: {
  recipientUid: string;
  callerName: string;
  callId: string;
  mode: CallMode;
}): Promise<void> {
  if (typeof fetch !== 'function' || !auth.currentUser) return;
  try {
    const idToken = await auth.currentUser.getIdToken();
    const label = input.mode === 'video' ? 'video call' : 'voice call';
    await fetch(apiUrl('/api/push/dispatch'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipientUid: input.recipientUid,
        title: `Missed ${label}`,
        body: `${input.callerName} tried to call you on Bitacorner`,
        url: '/?tab=Chat',
        tag: `bc_missed_${input.callId}`,
      }),
    });
  } catch {
    // Non-fatal best-effort push delivery
  }
}

export async function createCallSignal(input: {
  caller: PublicProfile;
  callee: Pick<PublicProfile, 'uid' | 'name' | 'username'>;
  mode: CallMode;
  offerSdp: string;
  chatId?: string;
}): Promise<CallSignalPayload> {
  if (!isValidCallSdp(input.offerSdp) || input.offerSdp.length > CALL_SDP_MAX_BYTES) {
    throw new Error('Could not prepare call offer.');
  }
  const ref = doc(collection(db, 'calls'));
  const path = `calls/${ref.id}`;
  const cleanChatId = (input.chatId || '').trim();
  const payload: Record<string, unknown> = {
    callerUid: input.caller.uid,
    callerName: input.caller.name,
    callerUsername: input.caller.username,
    calleeUid: input.callee.uid,
    calleeName: input.callee.name,
    calleeUsername: input.callee.username,
    mode: input.mode === 'video' ? 'video' : 'audio',
    status: 'ringing',
    offerSdp: input.offerSdp,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanChatId && /^[a-zA-Z0-9_-]{1,128}$/.test(cleanChatId)) {
    payload['chatId'] = cleanChatId;
  }
  try {
    await setDoc(ref, payload);
    return {
      id: ref.id,
      callerUid: input.caller.uid,
      callerName: input.caller.name,
      callerUsername: input.caller.username,
      calleeUid: input.callee.uid,
      calleeName: input.callee.name,
      calleeUsername: input.callee.username,
      ...(cleanChatId ? { chatId: cleanChatId } : {}),
      mode: input.mode === 'video' ? 'video' : 'audio',
      status: 'ringing',
      offerSdp: input.offerSdp,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchCallById(callId: string): Promise<CallSignalPayload | null> {
  const path = `calls/${callId}`;
  try {
    const snap = await getDoc(doc(db, 'calls', callId));
    if (!snap.exists()) return null;
    return {
      id: snap.id,
      ...(snap.data({ serverTimestamps: 'estimate' }) as Omit<CallSignalPayload, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function answerCallSignal(callId: string, answerSdp: string): Promise<void> {
  if (!isValidCallSdp(answerSdp) || answerSdp.length > CALL_SDP_MAX_BYTES) {
    throw new Error('Could not prepare call answer.');
  }
  const path = `calls/${callId}`;
  try {
    await updateDoc(doc(db, 'calls', callId), {
      status: 'accepted',
      answerSdp,
      answeredAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function declineCallSignal(callId: string): Promise<void> {
  const path = `calls/${callId}`;
  try {
    await updateDoc(doc(db, 'calls', callId), {
      status: 'declined',
      endedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Call may have already ended or been cancelled by caller
  }
}

export async function markCallMissed(callId: string): Promise<void> {
  const path = `calls/${callId}`;
  try {
    await updateDoc(doc(db, 'calls', callId), {
      status: 'missed',
      endedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore race if callee answered just before timeout
  }
}

export async function endCallSignal(callId: string): Promise<void> {
  const path = `calls/${callId}`;
  try {
    await updateDoc(doc(db, 'calls', callId), {
      status: 'ended',
      endedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore race if call already transitioned to terminal state
  }
}

export async function addCallIceCandidate(
  callId: string,
  senderUid: string,
  role: CallRole,
  candidateJson: string
): Promise<void> {
  if (!isValidIceCandidateJson(candidateJson) || candidateJson.length > CALL_CANDIDATE_MAX_BYTES) {
    return;
  }
  const ref = doc(collection(db, 'calls', callId, 'candidates'));
  const path = `calls/${callId}/candidates/${ref.id}`;
  try {
    await setDoc(ref, {
      callId,
      senderUid,
      role,
      candidateJson,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Best-effort ICE candidate delivery; ignore after call hangup
  }
}

export function subscribeIncomingCalls(
  calleeUid: string,
  onData: (calls: CallSignalPayload[]) => void
): Unsubscribe {
  const path = 'calls';
  const q = query(
    collection(db, 'calls'),
    where('calleeUid', '==', calleeUid),
    where('status', '==', 'ringing'),
    limit(10)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data({ serverTimestamps: 'estimate' }) as Omit<CallSignalPayload, 'id'>),
      }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeCallById(
  callId: string,
  onData: (call: CallSignalPayload | null) => void
): Unsubscribe {
  const path = `calls/${callId}`;
  return onSnapshot(
    doc(db, 'calls', callId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({
        id: snap.id,
        ...(snap.data({ serverTimestamps: 'estimate' }) as Omit<CallSignalPayload, 'id'>),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeCallCandidates(
  callId: string,
  remoteRole: CallRole,
  onCandidate: (id: string, candidateJson: string) => void
): Unsubscribe {
  const path = `calls/${callId}/candidates`;
  const q = query(
    collection(db, 'calls', callId, 'candidates'),
    where('role', '==', remoteRole),
    limit(120)
  );
  return onSnapshot(
    q,
    (snap) => {
      for (const change of snap.docChanges()) {
        if (change.type === 'added') {
          const data = change.doc.data() as { candidateJson?: unknown };
          if (typeof data.candidateJson === 'string' && isValidIceCandidateJson(data.candidateJson)) {
            onCandidate(change.doc.id, data.candidateJson);
          }
        }
      }
    },
    () => {
      // Ignore permission/closed-stream noise after call ends
    }
  );
}



