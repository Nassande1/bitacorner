import './styles.css';
import './modernWorkspace.css';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type { Unsubscribe } from 'firebase/firestore';
import { apiUrl, warmBackendHealth } from './apiBase';
import { auth } from './firebase';
import {
  getSavedLanguageSetting,
  LANGUAGE_LABELS,
  resolveLanguage,
  setLanguageSetting,
  t,
  type LangCode,
} from './i18n';
import {
  backupConsentedUsersToAdminDrive,
  backupToGoogleDrive,
  connectGoogleDrive,
  disconnectGoogleDrive,
  downloadSpaceshipBackupPhp,
  downloadSpaceshipSiteZip,
  getGoogleDriveStatus,
  getWebhostBackupStatus,
  runWebhostBackup,
  saveDriveBackupPreferences,
  updateAdminBackupConsent,
  verifyAdminDriveDestination,
  type BackupSnapshotInput,
  type DriveBackupOptions,
  type GoogleDriveStatus,
} from './gdrive';

const ADMIN_EMAILS = new Set(['muyimbwad3@gmail.com', 'muyimbwad3gmail.com@bitacorn.cfd']);
function isAdminAccountEmail(email: string | null | undefined, emailVerified: boolean | undefined): boolean {
  if (!emailVerified || !email) return false;
  return ADMIN_EMAILS.has(email.trim().toLowerCase());
}
import {
  installMapsQuotaDefense,
  mountInteractiveMap,
  resetMapsStateOnUnmount,
  type SelectedMapPlace,
} from './maps';
import { renderMapsExplorer } from './mapsUi';
import {
  clearWorkspaceAccessToken,
  connectWorkspaceWithGoogle,
  createCalendarEvent,
  createContact,
  createTask,
  initWorkspaceAuth,
  isWorkspaceConnected,
  listDriveFiles,
  listTaskLists,
  renderOfficialGoogleSignInMarkup,
  type WorkspaceDriveFile,
} from './workspace';
import {
  renderWorkspaceHub,
  setActiveWorkspaceTab,
  type WorkspaceServiceTab,
} from './workspaceUi';
import {
  buildMeetingShareText,
  createInstantMeeting,
  extractMeetingRoomId,
  extractMeetingTitleFromUrl,
  isSafeMeetingRoomId,
  isValidInstantMeetingUrl,
} from './meetingLinkUtils';
import { MeetingRoomManager } from './meetingRoom';
import { initLandingInteractive } from './landingInteractive';
import { initAppDelight } from './appDelight';
import { initSkillCreator } from './skillCreator';
import {
  initAppearance,
  loadAppearance,
  saveAppearance,
  type FontMode,
  type TextScaleMode,
  type ThemeMode,
} from './appearance';
import {
  getBackgroundPushActive,
  getPwaInstallState,
  initPwaSupport,
  isWebPushSupported,
  onPwaStateChange,
  subscribeToBackgroundPush,
  triggerNativePwaInstall,
} from './pwa';
import {
  buildChatSuggestions,
  buildSearchSuggestions,
  buildSuggestedPeople,
  type SuggestionProfileInput,
} from './suggestions';
import {
  acceptInvitation,
  addPostComment,
  blockUser,
  cancelChatRequest,
  completePendingGoogleRedirect,
  consumePendingGsiHashToken,
  createAnnouncement,
  createFriendInvitation,
  createGroupChat,
  createMeetup,
  createPost,
  deleteAnnouncement,
  deleteInvitation,
  deleteMeetup,
  deleteNotification,
  deletePost,
  deletePostComment,
  ensurePersonalInvitation,
  ensureUserProfiles,
  fetchAnnouncements,
  fetchFollowerFeedPosts,
  fetchInvitationById,
  fetchInviteClaims,
  fetchMeetupRsvps,
  fetchMyAvatar,
  fetchMyBlocks,
  fetchMyChats,
  fetchMyFollowers,
  fetchMyFollowing,
  fetchMyInvitations,
  fetchPostEngagement,
  fetchPublicProfiles,
  fetchRequests,
  getPersonalInviteId,
  getTimestampMs,
  isFragileSignInBrowser,
  isUsernameTaken,
  markAllNotificationsRead,
  markNotificationRead,
  removeMeetupRsvp,
  removeProfilePhoto,
  respondToChatRequest,
  revokeInvitation,
  sendChatMessage,
  sendChatRequest,
  setChatTypingActivity,
  setGoogleProfilePhoto,
  setUserRating,
  signInWithGoogle,
  signOutUser,
  startOrOpenDirectChat,
  subscribeAnnouncements,
  subscribeChatMessages,
  subscribeChatPreviewMessages,
  subscribeChatReceipts,
  subscribeFollowing,
  subscribeMyBlocks,
  subscribeMyChats,
  subscribeMyFollowers,
  subscribeMyInvitations,
  subscribeMyMeetups,
  subscribeMyPosts,
  subscribeNotifications,
  subscribePostComments,
  subscribePublicAvatars,
  subscribePublicMeetups,
  subscribePublicPosts,
  subscribePublicProfiles,
  subscribeRatings,
  subscribeRequests,
  toggleFollowUser,
  togglePostLike,
  touchMyPresence,
  triggerGoogleOneTap,
  unblockUser,
  updateMyProfiles,
  updateNotificationSettings,
  updatePost,
  uploadProfilePhoto,
  upsertChatReceipt,
  upsertMeetupRsvp,
  createLiveStream,
  deleteLiveStream,
  deleteLiveStreamMessage,
  fetchCallById,
  fetchLiveStreamById,
  joinLiveStreamViewer,
  subscribeIncomingCalls,
  leaveLiveStreamViewer,
  sendLiveStreamMessage,
  subscribeLiveStreamMessages,
  subscribeLiveStreamViewers,
  subscribeMyLiveStreams,
  subscribePublicLiveStreams,
  updateLiveStream,
  type LiveStreamMessageRecord,
  type LiveStreamRecord,
  type LiveStreamViewerRecord,
  type AnnouncementRecord,
  type BlockRecord,
  type ChatMessageRecord,
  type ChatReceiptRecord,
  type ChatRecord,
  type ChatRequestRecord,
  type FollowRecord,
  type InvitationRecord,
  type InviteClaimRecord,
  type MeetupRecord,
  type MeetupRsvpRecord,
  type NotificationRecord,
  type NotificationSettingsRecord,
  type TypingActivityState,
  type PostCommentRecord,
  type PostRecord,
  type PrivateUserProfile,
  type PublicProfile,
  type UserRatingRecord,
} from './services';
import {
  AVATAR_DATA_URL_MAX,
  BIO_MAX,
  CHAT_MESSAGE_MAX,
  COMMENT_MAX,
  escapeHtml,
  formatBytesHuman,
  formatVideoDuration,
  INVITE_MESSAGE_MAX,
  isValidDisplayPhotoUrl,
  isValidMediaAudioUrl,
  isValidMediaImageUrl,
  isValidVideoStreamUrl,
  MEDIA_IMAGE_DATA_URL_MAX,
  MEETUP_DESC_MAX,
  MEETUP_TITLE_MAX,
  NAME_MAX,
  POST_MAX,
  REQUEST_MESSAGE_MAX,
  USERNAME_MAX,
  validateBio,
  validateName,
  validatePhotoUrl,
  validateUsername,
} from './validation';
import {
  deleteServerVideoById,
  downloadVideoRouterZip,
  extractServerVideoId,
  fetchServerVideoInfo,
  resolveVideoStreamUrl,
  uploadVideoChunked,
  validateAndProbeVideo,
  type ProbedVideoInfo,
} from './videoUpload';
import {
  buildVideoRetryUrl,
  classifyVideoError,
  shouldPreserveVideoPlayback,
} from './videoPlayerUtils';
import {
  formatUploadSpeed,
  getCodecCompatibilityHint,
  getVideoFeedPlaybackMode,
  setVideoFeedPlaybackMode,
} from './videoUploadUtils';
import {
  deriveLiveIndicatorView,
  type LiveConnectionState,
} from './liveIndicator';
import { CallManager } from './callManager';
import {
  LIVE_STREAM_CATEGORIES,
  LIVE_STREAM_DESC_MAX,
  LIVE_STREAM_MSG_MAX,
  LIVE_STREAM_TITLE_MAX,
  LIVE_STREAM_URL_MAX,
  buildLiveStreamJoinUrl,
  formatLiveElapsed,
  getLiveStreamStatusLabel,
  getStreamSourceDetails,
  isValidLiveStreamHttpsUrl,
  parseLiveStreamSource,
  sortLiveStreams,
  type LiveStreamCategory,
} from './liveStreamUtils';
import {
  CHAT_REACTION_EMOJIS,
  CHAT_TONES,
  CHAT_WALLPAPERS,
  DEFAULT_AUTO_REPLY_MESSAGE,
  formatChatExportText,
  formatForwardedMessageText,
  formatQuotedMessageText,
  formatScheduleCountdown,
  getChatToneSpec,
  getDueScheduledMessages,
  getPendingScheduledMessages,
  getVoiceEffectSpec,
  hashVaultPin,
  isValidVaultPin,
  parseForwardedMessageText,
  parseQuotedMessageText,
  shouldTriggerAutoReply,
  verifyVaultPin,
  VOICE_EFFECTS,
  type AutoReplyRule,
  type ChatToneId,
  type ChatWallpaperId,
  type QuotedMessageRef,
  type ScheduledChatMessage,
  type VoiceEffectId,
} from './privateInboxActions';

const CATEGORIES = [
  'Following Activity',
  'Language Learning',
  'Exam Preparation',
  'Music Production and DJs',
  'Personal Branding',
  'Astrology and Tarot Reading',
  'Real Estate',
  'Fashion',
  'Career Coaching and Jobs',
  'Personal Finance',
  'UX/UI and Design',
  'Mental Health and Wellbeing',
  'Content Creation',
  'Spirituality and Religion',
  'Tech',
  'Therapy',
  'Digital Marketing',
];

type TabName = 'Search' | 'Timeline' | 'Chat' | 'Wallet' | 'Requests' | 'Account' | '';

let authReady = false;
let currentUser: User | null = null;
let privateProfile: PrivateUserProfile | null = null;
let publicProfile: PublicProfile | null = null;
let notifSettings: NotificationSettingsRecord | null = null;
let publicProfiles: PublicProfile[] = [];
let avatarsMap = new Map<string, string>();
let myPrivateAvatarUrl = '';
let followingList: FollowRecord[] = [];
let followersList: FollowRecord[] = [];
let blocksList: BlockRecord[] = [];
let postsList: PostRecord[] = [];
let publicPostsCache: PostRecord[] = [];
let myPostsCache: PostRecord[] = [];
let followerPostsCache: PostRecord[] = [];
let meetupsList: MeetupRecord[] = [];
let publicMeetupsCache: MeetupRecord[] = [];
let myMeetupsCache: MeetupRecord[] = [];
let liveStreamsList: LiveStreamRecord[] = [];
let publicLiveStreamsCache: LiveStreamRecord[] = [];
let myLiveStreamsCache: LiveStreamRecord[] = [];
let publicLiveStreamsUnsub: Unsubscribe | null = null;
let myLiveStreamsUnsub: Unsubscribe | null = null;
let activeLiveRoomStreamId: string | null = null;
let activeLiveMessagesUnsub: Unsubscribe | null = null;
let activeLiveViewersUnsub: Unsubscribe | null = null;
let activeLocalBroadcastStream: MediaStream | null = null;
let activeLiveElapsedTimer: number | undefined;
let postEngagementMap = new Map<string, { likeUids: string[]; commentsCount: number }>();
let postEngagementRequested = new Set<string>();
let meetupRsvpsMap = new Map<string, MeetupRsvpRecord[]>();
let meetupRsvpsRequested = new Set<string>();
let incomingRequestsList: ChatRequestRecord[] = [];
let outgoingRequestsList: ChatRequestRecord[] = [];
let chatsList: ChatRecord[] = [];
let chatMessagesMap = new Map<string, ChatMessageRecord[]>();
let chatReceiptsMap = new Map<string, ChatReceiptRecord[]>();
let loadedReceiptsChats = new Set<string>();
let receiptSyncState = new Map<string, { deliveredMs: number; readMs: number }>();
let chatSummaryUnsubs = new Map<string, Unsubscribe>();
let chatReceiptUnsubs = new Map<string, Unsubscribe>();
let chatSeenSecMap: Record<string, number> = {};
let timelineSeenSec = 0;
let timelineVisitPrevSec = 0;
let reqsSeenSec = 0;
let reqsVisitPrevSec = 0;
let notificationsList: NotificationRecord[] = [];
let announcementsList: AnnouncementRecord[] = [];
let ratingsList: UserRatingRecord[] = [];
let invitationsList: InvitationRecord[] = [];

type AccountSubtab = 'Profile' | 'Settings' | 'Blocked' | 'GoogleDrive' | 'Workspace' | 'Maps';

function resolveInitialRouteFromUrl(): {
  tab: TabName;
  accountSubtab: AccountSubtab;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const panel = (params.get('panel') || '').toLowerCase();
    const tabParam = (params.get('tab') || '').toLowerCase();
    let changedUrl = false;
    let resolvedTab: TabName = 'Search';
    let resolvedAccountSubtab: AccountSubtab = 'Profile';

    if (panel === 'gdrive' || window.location.hash === '#gdrive') {
      params.delete('panel');
      changedUrl = true;
      resolvedTab = 'Account';
      resolvedAccountSubtab = 'GoogleDrive';
    } else if (panel === 'workspace' || window.location.hash === '#workspace') {
      params.delete('panel');
      changedUrl = true;
      resolvedTab = 'Account';
      resolvedAccountSubtab = 'Workspace';
    } else if (panel === 'maps' || window.location.hash === '#maps') {
      params.delete('panel');
      changedUrl = true;
      resolvedTab = 'Account';
      resolvedAccountSubtab = 'Maps';
    } else if (tabParam) {
      const tabLookup: Record<string, TabName> = {
        search: 'Search',
        timeline: 'Timeline',
        chat: 'Chat',
        wallet: 'Wallet',
        requests: 'Requests',
        account: 'Account',
      };
      if (tabLookup[tabParam]) {
        resolvedTab = tabLookup[tabParam];
        params.delete('tab');
        changedUrl = true;
      }
    }

    if (params.has('post') || params.has('live')) {
      resolvedTab = 'Timeline';
    }

    if (changedUrl) {
      const remaining = params.toString();
      const cleanUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}`;
      window.history.replaceState({}, '', cleanUrl);
    }

    return { tab: resolvedTab, accountSubtab: resolvedAccountSubtab };
  } catch {
    return { tab: 'Search', accountSubtab: 'Profile' };
  }
}

const initialRoute = resolveInitialRouteFromUrl();
let activeTab: TabName = initialRoute.tab;
let activeSearchFilterMode: '' | 'following' | 'all' | 'category' = '';
let activeCategoryFilter = '';
let activeAccountSubtab: AccountSubtab = initialRoute.accountSubtab;
let activeWalletSubtab: 'Transactions' | 'Pending' | 'Earnings' | 'Withdraw' = 'Transactions';
let activeRequestSubtab: 'All' | 'Incoming' | 'Outgoing' = 'All';
let activeFeedFilter: 'all' | 'public' | 'followers' | 'mine' | 'meetups' | 'live' = 'all';
let activeChatInboxFilter: 'all' | 'direct' | 'groups' | 'unread' | 'archived' | 'locked' = 'all';
let activeChat: ChatRecord | null = null;
let chatMessagesUnsub: Unsubscribe | null = null;
let refreshActiveChatTick: (() => void) | null = null;
let activeVoiceRecorderCleanup: (() => void) | null = null;
let typingPublishCleanup: (() => void) | null = null;
let lastTypingHeartbeat: { chatId: string; state: TypingActivityState; atMs: number } | null = null;
let vaultUnlockedInSession = false;
let scheduledFlushInProgress = false;
const autoRepliedMessageIds = new Set<string>();
const lastAutoReplyAtMsByChat: Record<string, number> = {};
const seenIncomingAlertMsgIds = new Set<string>();
let inboxSessionBootMs = Date.now();
let notificationsUnsub: Unsubscribe | null = null;
let publicProfilesUnsub: Unsubscribe | null = null;
let avatarsUnsub: Unsubscribe | null = null;
let followingUnsub: Unsubscribe | null = null;
let followersUnsub: Unsubscribe | null = null;
let blocksUnsub: Unsubscribe | null = null;
let ratingsUnsub: Unsubscribe | null = null;
let publicPostsUnsub: Unsubscribe | null = null;
let myPostsUnsub: Unsubscribe | null = null;
let publicMeetupsUnsub: Unsubscribe | null = null;
let myMeetupsUnsub: Unsubscribe | null = null;
let incomingCallsUnsub: Unsubscribe | null = null;
let activeCommentsUnsub: Unsubscribe | null = null;
let incomingReqUnsub: Unsubscribe | null = null;
let outgoingReqUnsub: Unsubscribe | null = null;
let chatsUnsub: Unsubscribe | null = null;
let announcementsUnsub: Unsubscribe | null = null;
let invitationsUnsub: Unsubscribe | null = null;
let autoReloadTimer: number | undefined;
let autoReloadTickCount = 0;
let pointerDownActive = false;
let lastPointerUpMs = 0;
let scrollActivityUntilMs = 0;
let lastInboxRenderSignature = '';
let lastPresenceTouchMs = 0;
let seenNotifIds = new Set<string>();
function markScrollActivity(): void {
  scrollActivityUntilMs = Date.now() + 900;
}
let skippedLoginOnce = false;
let onboardingCategoryDismissed = false;
const PENDING_INVITE_STORAGE_KEY = 'bitacorner_pending_invite';
const PENDING_POST_STORAGE_KEY = 'bitacorner_pending_post';
const PENDING_PROFILE_STORAGE_KEY = 'bitacorner_pending_profile';
const PENDING_LIVE_STORAGE_KEY = 'bitacorner_pending_live';
const PENDING_CALL_STORAGE_KEY = 'bitacorner_pending_call';
let pendingInviteId: string | null = readPendingParamFromUrlOrStorage(
  'invite',
  PENDING_INVITE_STORAGE_KEY,
  /^[a-zA-Z0-9_\-]{1,128}$/
);
let pendingPostId: string | null = readPendingParamFromUrlOrStorage(
  'post',
  PENDING_POST_STORAGE_KEY,
  /^[a-zA-Z0-9_\-]{1,128}$/
);
let pendingLiveStreamId: string | null = readPendingParamFromUrlOrStorage(
  'live',
  PENDING_LIVE_STORAGE_KEY,
  /^[a-zA-Z0-9_\-]{1,128}$/
);
let pendingCallId: string | null = readPendingParamFromUrlOrStorage(
  'call',
  PENDING_CALL_STORAGE_KEY,
  /^[a-zA-Z0-9_\-]{1,128}$/
);
let pendingProfileUsername: string | null = readPendingParamFromUrlOrStorage(
  'u',
  PENDING_PROFILE_STORAGE_KEY,
  /^[a-zA-Z0-9_.]{1,32}$/
)?.toLowerCase() ?? null;
const initialMeetDeepLink: { roomId: string; title: string } | null = (() => {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawRoom = (params.get('meet') || '').trim().toLowerCase();
    if (!isSafeMeetingRoomId(rawRoom)) return null;
    const rawTitle = (params.get('title') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    return { roomId: rawRoom, title: rawTitle };
  } catch {
    return null;
  }
})();
let handledInitialMeetDeepLink = false;
let toastTimer: number | undefined;

function readPendingParamFromUrlOrStorage(
  paramName: string,
  storageKey: string,
  pattern: RegExp
): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = (params.get(paramName) ?? '').trim();
    if (pattern.test(fromUrl)) {
      window.sessionStorage.setItem(storageKey, fromUrl);
      params.delete(paramName);
      const remaining = params.toString();
      const cleanUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
      return fromUrl;
    }
    const stored = (window.sessionStorage.getItem(storageKey) ?? '').trim();
    return pattern.test(stored) ? stored : null;
  } catch {
    return null;
  }
}

function clearPendingInvite(): void {
  pendingInviteId = null;
  try {
    window.sessionStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
  } catch {
    // Ignore sessionStorage restrictions
  }
}

function clearPendingDeepLinks(): void {
  pendingPostId = null;
  pendingLiveStreamId = null;
  pendingCallId = null;
  pendingProfileUsername = null;
  try {
    window.sessionStorage.removeItem(PENDING_POST_STORAGE_KEY);
    window.sessionStorage.removeItem(PENDING_LIVE_STORAGE_KEY);
    window.sessionStorage.removeItem(PENDING_CALL_STORAGE_KEY);
    window.sessionStorage.removeItem(PENDING_PROFILE_STORAGE_KEY);
  } catch {
    // Ignore sessionStorage restrictions
  }
}

function buildDeepLinkUrl(paramName: 'post' | 'u', value: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://bitacorn.cfd';
  return `${origin}/?${paramName}=${encodeURIComponent(value)}`;
}

async function shareOrCopyDeepLink(
  url: string,
  title: string,
  text: string,
  copiedToast = 'Share link copied'
): Promise<void> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url });
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  }
  const copied = await copyTextUniversal(url);
  toast(copied ? copiedToast : url);
}

async function handlePendingDeepLinksIfNeeded(): Promise<boolean> {
  if (!currentUser || !publicProfile) return false;

  if (pendingCallId) {
    const targetCallId = pendingCallId;
    clearPendingDeepLinks();
    try {
      const incomingCall = await fetchCallById(targetCallId);
      if (incomingCall && incomingCall.status === 'ringing' && incomingCall.calleeUid === currentUser.uid) {
        callManager.presentIncomingCall(incomingCall);
        return true;
      }
      if (incomingCall && incomingCall.status !== 'ringing') {
        toast('That call has already ended');
      }
    } catch {
      toast('Could not open that call');
    }
  }

  if (pendingLiveStreamId) {
    const targetLiveId = pendingLiveStreamId;
    clearPendingDeepLinks();
    activeFeedFilter = 'live';
    if (activeTab !== 'Timeline') {
      await showTab('Timeline');
    } else {
      await renderTimeline('', false);
    }
    let stream = liveStreamsList.find((s) => s.id === targetLiveId) ?? null;
    if (!stream) {
      try {
        stream = await fetchLiveStreamById(targetLiveId);
        if (stream && !liveStreamsList.some((s) => s.id === stream!.id)) {
          liveStreamsList = sortLiveStreams([stream, ...liveStreamsList]);
          renderTimelineListOnly(searchInputEl.value);
        }
      } catch {
        stream = null;
      }
    }
    if (stream) {
      openLiveStreamRoomModal(stream.id);
      return true;
    }
    toast('Live stream room not found or no longer available');
    return false;
  }

  if (pendingProfileUsername) {
    const targetUsername = pendingProfileUsername;
    clearPendingDeepLinks();
    if (!publicProfiles.length) {
      publicProfiles = await fetchPublicProfiles();
    }
    const target =
      publicProfiles.find((p) => p.username.toLowerCase() === targetUsername) ??
      (publicProfile.username.toLowerCase() === targetUsername ? publicProfile : null);
    if (target) {
      openPersonModal(target.uid);
      return true;
    }
    toast(`Profile @${targetUsername} not found or hidden`);
    return false;
  }

  if (pendingPostId) {
    const targetPostId = pendingPostId;
    clearPendingDeepLinks();
    activeFeedFilter = 'all';
    if (activeTab !== 'Timeline') {
      await showTab('Timeline');
    } else {
      await renderTimeline('', false);
    }
    const cardEl = document.querySelector<HTMLElement>(
      `[data-post-card="${CSS.escape(targetPostId)}"]`
    );
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      cardEl.style.borderColor = '#0d9466';
      cardEl.style.boxShadow = '0 0 0 3px rgba(13, 148, 102, 0.18)';
      window.setTimeout(() => {
        cardEl.style.borderColor = '#edf0ee';
        cardEl.style.boxShadow = '0 2px 8px #00000006';
      }, 3600);
      return true;
    }
    toast('Post may be private or no longer available');
    return false;
  }

  return false;
}

const contentEl = document.getElementById('content') as HTMLElement;
const topbarEl = document.getElementById('topbar') as HTMLElement;
const searchWrapEl = document.getElementById('searchwrap') as HTMLElement;
const searchInputEl = document.getElementById('search') as HTMLInputElement;
const searchSuggestEl = document.getElementById('search-suggest-dropdown') as HTMLElement | null;
const overlayEl = document.getElementById('overlay') as HTMLElement;
const modalBodyEl = document.getElementById('modal-body') as HTMLElement;
const loginScreenEl = document.getElementById('login-screen') as HTMLElement;
const toastEl = document.getElementById('toast') as HTMLElement;

function toast(text: string): void {
  toastEl.textContent = text;
  toastEl.classList.add('on');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('on'), 2400);
}

function openModal(html: string): void {
  modalBodyEl.innerHTML = html;
  overlayEl.classList.add('show');
}

function closeModal(): void {
  if (document.getElementById('cat-picker-list')) {
    onboardingCategoryDismissed = true;
  }
  if (document.getElementById('chat-modal-map') || document.getElementById('meetup-modal-map')) {
    resetMapsStateOnUnmount();
  }
  if (activeCommentsUnsub) {
    activeCommentsUnsub();
    activeCommentsUnsub = null;
  }
  cleanupActiveLiveRoom();
  overlayEl.classList.remove('show');
}

function openMediaSourceChooser(opts: {
  title: string;
  cameraLabel: string;
  galleryLabel: string;
  cameraInputId: string;
  galleryInputId: string;
  kind: 'photo' | 'video';
}): void {
  const cameraIcon =
    opts.kind === 'video'
      ? `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`
      : `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`;
  const galleryIcon = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`;

  openModal(`
    <h2 style="font-size:18px;margin-bottom:4px">${escapeHtml(opts.title)}</h2>
    <p class="subnote" style="margin:0 0 14px">Choose whether to use your camera or pick from your gallery.</p>
    <div class="media-source-options">
      <label for="${escapeHtml(opts.cameraInputId)}" class="media-source-option is-primary" id="media-source-camera-opt">
        <span class="media-source-icon">${cameraIcon}</span>
        <span>
          <strong>${escapeHtml(opts.cameraLabel)}</strong>
          <small>Open device camera now</small>
        </span>
      </label>
      <label for="${escapeHtml(opts.galleryInputId)}" class="media-source-option" id="media-source-gallery-opt">
        <span class="media-source-icon">${galleryIcon}</span>
        <span>
          <strong>${escapeHtml(opts.galleryLabel)}</strong>
          <small>Select saved ${opts.kind === 'video' ? 'video' : 'photo'} from phone</small>
        </span>
      </label>
      <button type="button" class="btn" id="media-source-cancel-btn" style="min-height:44px;width:100%;margin-top:4px">Cancel</button>
    </div>
  `);

  const scheduleDismiss = () => {
    window.setTimeout(() => {
      if (document.getElementById('media-source-cancel-btn')) {
        closeModal();
      }
    }, 60);
  };
  document.getElementById('media-source-camera-opt')?.addEventListener('click', scheduleDismiss);
  document.getElementById('media-source-gallery-opt')?.addEventListener('click', scheduleDismiss);
  document.getElementById('media-source-cancel-btn')?.addEventListener('click', () => closeModal());
}

function ensureWorkspaceConnected(
  purposeCopy: string,
  onConnected: () => void | Promise<void>
): void {
  if (!currentUser) {
    requireSignedInModal('connect Google Workspace');
    return;
  }
  if (isWorkspaceConnected()) {
    void Promise.resolve(onConnected()).catch((err) =>
      toast(err instanceof Error ? err.message : 'Workspace request failed')
    );
    return;
  }
  openModal(`
    <h2>Connect Google Workspace</h2>
    <p>${escapeHtml(purposeCopy)}</p>
    <div style="display:flex;justify-content:center;margin:16px 0 8px">
      ${renderOfficialGoogleSignInMarkup('modal-ws-signin-btn')}
    </div>
    <small>Your Google Workspace access token is kept strictly in memory for this session.</small>
  `);
  document.getElementById('modal-ws-signin-btn')?.addEventListener('click', async () => {
    const btn = document.getElementById('modal-ws-signin-btn') as HTMLButtonElement | null;
    if (btn) btn.disabled = true;
    try {
      await connectWorkspaceWithGoogle();
      closeModal();
      await onConnected();
    } catch (err) {
      if (btn) btn.disabled = false;
      toast(err instanceof Error ? err.message : 'Unable to connect Google Workspace.');
    }
  });
}

function openInstantMeetingModal(options?: {
  initialTitle?: string;
  onSendToChat?: (url: string, title: string) => Promise<void>;
  sendToChatLabel?: string;
}): void {
  let current = createInstantMeeting(options?.initialTitle || '');
  const hasNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  openModal(`
    <div class="instant-meet-modal">
      <div class="instant-meet-badge">Built-in Video Room · No sign-in</div>
      <h2>Create Meeting Link</h2>
      <p class="instant-meet-lead">
        Host video, audio, screen sharing, and live chat directly inside Bitacorner — share this link so anyone can join with zero sign-in.
      </p>

      <div class="instant-meet-field">
        <label for="instant-meet-title-input">Meeting name (optional)</label>
        <input
          id="instant-meet-title-input"
          type="text"
          maxlength="60"
          placeholder="e.g. Team Check-in or Family Call"
          value="${escapeHtml(current.title)}"
          autocomplete="off"
        >
      </div>

      <div class="instant-meet-link-box">
        <label for="instant-meet-url-input" style="font-size:12px;font-weight:700;color:var(--emerald-dark)">Your meeting link</label>
        <textarea
          id="instant-meet-url-input"
          class="instant-meet-url-input"
          rows="2"
          readonly
          aria-label="Generated meeting link"
        >${escapeHtml(current.url)}</textarea>
        <div class="instant-meet-link-row">
          <button type="button" class="btn instant-meet-copy-btn" id="instant-meet-copy-btn">Copy Link</button>
          <button type="button" class="btn" id="instant-meet-share-btn">${hasNativeShare ? 'Share Link' : 'Copy Invite'}</button>
        </div>
      </div>

      <div class="instant-meet-actions">
        ${
          options?.onSendToChat
            ? `<button type="button" class="btn primary" id="instant-meet-send-chat-btn">${escapeHtml(options.sendToChatLabel || 'Send in Chat')}</button>`
            : ''
        }
        <button
          type="button"
          id="instant-meet-open-btn"
          class="btn ${options?.onSendToChat ? '' : 'primary'}"
        >Start Meeting Now</button>
      </div>

      <div class="instant-meet-secondary-row">
        <button type="button" class="btn btn-compact" id="instant-meet-regen-btn" style="min-height:40px">New Link</button>
        <button type="button" class="btn btn-compact" id="instant-meet-close-btn" style="min-height:40px">Done</button>
      </div>

      <p class="instant-meet-note">
        Runs directly inside Bitacorner — no outside meeting apps or sign-in needed.
      </p>
    </div>
  `);

  const titleInput = document.getElementById('instant-meet-title-input') as HTMLInputElement | null;
  const urlInput = document.getElementById('instant-meet-url-input') as HTMLTextAreaElement | null;
  const openBtn = document.getElementById('instant-meet-open-btn') as HTMLButtonElement | null;
  const copyBtn = document.getElementById('instant-meet-copy-btn') as HTMLButtonElement | null;
  const shareBtn = document.getElementById('instant-meet-share-btn') as HTMLButtonElement | null;
  const regenBtn = document.getElementById('instant-meet-regen-btn') as HTMLButtonElement | null;
  const sendChatBtn = document.getElementById('instant-meet-send-chat-btn') as HTMLButtonElement | null;
  const closeBtn = document.getElementById('instant-meet-close-btn') as HTMLButtonElement | null;

  const getActiveTitle = () => (titleInput?.value || '').replace(/\s+/g, ' ').trim();
  const syncDisplay = () => {
    if (urlInput) urlInput.value = current.url;
  };

  urlInput?.addEventListener('click', () => {
    urlInput.select();
  });

  titleInput?.addEventListener('input', () => {
    const activeTitle = getActiveTitle();
    current = createInstantMeeting(activeTitle, current.roomId);
    syncDisplay();
  });

  regenBtn?.addEventListener('click', () => {
    current = createInstantMeeting(getActiveTitle());
    syncDisplay();
    if (copyBtn) copyBtn.textContent = 'Copy Link';
    toast('New meeting link created');
  });

  copyBtn?.addEventListener('click', async () => {
    const ok = await copyTextUniversal(current.url);
    if (ok) {
      if (copyBtn) copyBtn.textContent = 'Copied!';
      toast('Meeting link copied');
      window.setTimeout(() => {
        if (copyBtn) copyBtn.textContent = 'Copy Link';
      }, 1800);
    } else {
      urlInput?.focus();
      urlInput?.select();
      toast('Select and copy the link above');
    }
  });

  shareBtn?.addEventListener('click', async () => {
    const activeTitle = getActiveTitle();
    const shareText = buildMeetingShareText(current.url, activeTitle);
    if (hasNativeShare) {
      try {
        await navigator.share({
          title: activeTitle || 'Bitacorner Meeting',
          text: shareText,
          url: current.url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    const ok = await copyTextUniversal(shareText);
    toast(ok ? 'Meeting invite copied' : 'Copy the meeting link above');
  });

  openBtn?.addEventListener('click', () => {
    const activeTitle = getActiveTitle();
    const targetRoomId = current.roomId;
    closeModal();
    void meetingRoomManager.open(targetRoomId, { title: activeTitle });
  });

  sendChatBtn?.addEventListener('click', async () => {
    if (!options?.onSendToChat) return;
    if (!isValidInstantMeetingUrl(current.url)) {
      toast('Invalid meeting link');
      return;
    }
    sendChatBtn.disabled = true;
    sendChatBtn.textContent = 'Sending…';
    try {
      await options.onSendToChat(current.url, getActiveTitle());
      closeModal();
    } catch (err) {
      sendChatBtn.disabled = false;
      sendChatBtn.textContent = options.sendToChatLabel || 'Send in Chat';
      toast(err instanceof Error ? err.message : 'Could not share meeting link');
    }
  });

  closeBtn?.addEventListener('click', () => closeModal());
}

function initials(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

function getMemberPhotoUrl(
  uid?: string | null,
  profilePhotoUrl?: string | null
): string {
  if (uid) {
    const fromMap = avatarsMap.get(uid);
    if (fromMap) return fromMap;
    if (uid === currentUser?.uid && myPrivateAvatarUrl) return myPrivateAvatarUrl;
  }
  return (profilePhotoUrl ?? '').trim();
}

function avatarHtml(name?: string | null, photoUrl?: string | null): string {
  const init = initials(name);
  const cleanPhoto = (photoUrl ?? '').trim();
  const hasPhoto = isValidDisplayPhotoUrl(cleanPhoto);
  if (hasPhoto) {
    const fallback = init
      ? `<span style="display:none;place-items:center;width:100%;height:100%">${escapeHtml(init)}</span>`
      : '<div class="silhouette" style="display:none"></div>';
    return `<img class="avatar-img" src="${escapeHtml(cleanPhoto)}" alt="${escapeHtml(name || 'Member')}" referrerpolicy="no-referrer" loading="lazy" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='grid'">${fallback}`;
  }
  if (!init) return '<div class="silhouette"></div>';
  return `<span>${escapeHtml(init)}</span>`;
}

function formatTime(ts?: { seconds?: number }): string {
  if (!ts?.seconds) return 'just now';
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - ts.seconds);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(ts.seconds * 1000).toLocaleDateString();
}

function applyLocalizedStaticChrome(): void {
  const tabKeyMap: Record<string, string> = {
    Search: 'tabSearch',
    Timeline: 'tabTimeline',
    Chat: 'tabChat',
    Wallet: 'tabWallet',
    Requests: 'tabRequests',
    Account: 'tabAccount',
  };
  document.querySelectorAll<HTMLButtonElement>('.tab').forEach((btn) => {
    const key = tabKeyMap[btn.dataset.tab ?? ''];
    const labelSpan = btn.querySelector('span:last-child');
    if (key && labelSpan) labelSpan.textContent = t(key);
  });

  const taglineEl = loginScreenEl.querySelector('.login-tagline');
  if (taglineEl) {
    taglineEl.textContent = pendingInviteId ? t('signInToAcceptInvite') : t('tagline');
  }
  const loginBtn = document.getElementById('login-google-btn');
  if (loginBtn) {
    loginBtn.innerHTML = `<span class="google-g">G</span>${escapeHtml(t('signInGoogle'))}`;
  }
  const directLoginBtn = document.getElementById('login-direct-btn');
  if (directLoginBtn) directLoginBtn.textContent = t('signInNoPopup');
  const skipBtn = document.getElementById('login-skip-btn');
  if (skipBtn) skipBtn.textContent = t('previewGuest');
}

function cleanupChatSubscription(): void {
  if (typingPublishCleanup) {
    typingPublishCleanup();
    typingPublishCleanup = null;
  }
  if (activeVoiceRecorderCleanup) {
    activeVoiceRecorderCleanup();
    activeVoiceRecorderCleanup = null;
  }
  if (chatMessagesUnsub) {
    chatMessagesUnsub();
    chatMessagesUnsub = null;
  }
  refreshActiveChatTick = null;
  lastInboxRenderSignature = '';
}

function cleanupNotificationsSubscription(): void {
  if (notificationsUnsub) {
    notificationsUnsub();
    notificationsUnsub = null;
  }
  seenNotifIds.clear();
}

function cleanupPublicProfilesSubscription(): void {
  if (publicProfilesUnsub) {
    publicProfilesUnsub();
    publicProfilesUnsub = null;
  }
}

function cleanupLiveDataSubscriptions(): void {
  cleanupNotificationsSubscription();
  cleanupPublicProfilesSubscription();
  if (avatarsUnsub) {
    avatarsUnsub();
    avatarsUnsub = null;
  }
  if (followingUnsub) {
    followingUnsub();
    followingUnsub = null;
  }
  if (followersUnsub) {
    followersUnsub();
    followersUnsub = null;
  }
  if (blocksUnsub) {
    blocksUnsub();
    blocksUnsub = null;
  }
  if (ratingsUnsub) {
    ratingsUnsub();
    ratingsUnsub = null;
  }
  if (publicPostsUnsub) {
    publicPostsUnsub();
    publicPostsUnsub = null;
  }
  if (myPostsUnsub) {
    myPostsUnsub();
    myPostsUnsub = null;
  }
  if (publicMeetupsUnsub) {
    publicMeetupsUnsub();
    publicMeetupsUnsub = null;
  }
  if (myMeetupsUnsub) {
    myMeetupsUnsub();
    myMeetupsUnsub = null;
  }
  if (publicLiveStreamsUnsub) {
    publicLiveStreamsUnsub();
    publicLiveStreamsUnsub = null;
  }
  if (myLiveStreamsUnsub) {
    myLiveStreamsUnsub();
    myLiveStreamsUnsub = null;
  }
  if (incomingCallsUnsub) {
    incomingCallsUnsub();
    incomingCallsUnsub = null;
  }
  callManager.cleanupOnSignOut();
  cleanupActiveLiveRoom();
  if (activeCommentsUnsub) {
    activeCommentsUnsub();
    activeCommentsUnsub = null;
  }
  if (incomingReqUnsub) {
    incomingReqUnsub();
    incomingReqUnsub = null;
  }
  if (outgoingReqUnsub) {
    outgoingReqUnsub();
    outgoingReqUnsub = null;
  }
  if (chatsUnsub) {
    chatsUnsub();
    chatsUnsub = null;
  }
  if (announcementsUnsub) {
    announcementsUnsub();
    announcementsUnsub = null;
  }
  if (invitationsUnsub) {
    invitationsUnsub();
    invitationsUnsub = null;
  }
  chatSummaryUnsubs.forEach((unsub) => unsub());
  chatSummaryUnsubs.clear();
  chatReceiptUnsubs.forEach((unsub) => unsub());
  chatReceiptUnsubs.clear();
  chatMessagesMap.clear();
  chatReceiptsMap.clear();
  loadedReceiptsChats.clear();
  receiptSyncState.clear();
  postEngagementMap.clear();
  postEngagementRequested.clear();
  meetupRsvpsMap.clear();
  meetupRsvpsRequested.clear();
}

function loadChatSeenMap(uid: string): void {
  try {
    const raw = window.localStorage.getItem(`bitacorner_chat_seen_${uid}`);
    chatSeenSecMap = raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    chatSeenSecMap = {};
  }
  try {
    timelineSeenSec = Number(window.localStorage.getItem(`bitacorner_timeline_seen_${uid}`) || '0') || 0;
    reqsSeenSec = Number(window.localStorage.getItem(`bitacorner_reqs_seen_${uid}`) || '0') || 0;
  } catch {
    timelineSeenSec = 0;
    reqsSeenSec = 0;
  }
  timelineVisitPrevSec = timelineSeenSec;
  reqsVisitPrevSec = reqsSeenSec;
}

function saveChatSeenMap(uid: string): void {
  try {
    window.localStorage.setItem(`bitacorner_chat_seen_${uid}`, JSON.stringify(chatSeenSecMap));
  } catch {
    // Ignore storage quota restrictions
  }
}

function getUnseenTimelineCount(): number {
  if (!currentUser || activeTab === 'Timeline') return 0;
  return postsList.filter(
    (p) =>
      !isBlockedUid(p.authorUid) &&
      p.authorUid !== currentUser?.uid &&
      (p.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER) > timelineSeenSec
  ).length;
}

function markTimelineSeen(): void {
  if (!currentUser) return;
  const latestSec = postsList.reduce(
    (max, p) => Math.max(max, p.createdAt?.seconds ?? 0),
    0
  );
  const nowSec = Math.floor(Date.now() / 1000);
  timelineSeenSec = Math.max(timelineSeenSec, latestSec, nowSec);
  try {
    window.localStorage.setItem(`bitacorner_timeline_seen_${currentUser.uid}`, String(timelineSeenSec));
  } catch {
    // Ignore storage quota restrictions
  }
  syncTabBadges();
}

function getUnseenRequestsBadgeCount(): number {
  if (!currentUser) return 0;
  const pendingIncoming = incomingRequestsList.filter(
    (r) => r.status === 'pending' && !isBlockedUid(r.senderUid)
  ).length;
  const unseenOutgoingUpdates =
    activeTab === 'Requests'
      ? 0
      : outgoingRequestsList.filter(
          (r) =>
            r.status !== 'pending' &&
            !isBlockedUid(r.recipientUid) &&
            (r.updatedAt?.seconds ?? r.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER) > reqsSeenSec
        ).length;
  const unreadRequestNotifs =
    activeTab === 'Requests'
      ? 0
      : notificationsList.filter((n) => !n.read && n.type === 'request').length;
  return Math.max(pendingIncoming + unseenOutgoingUpdates, unreadRequestNotifs);
}

function markRequestsSeen(): void {
  if (!currentUser) return;
  const latestSec = [...incomingRequestsList, ...outgoingRequestsList].reduce(
    (max, r) => Math.max(max, r.updatedAt?.seconds ?? r.createdAt?.seconds ?? 0),
    0
  );
  const nowSec = Math.floor(Date.now() / 1000);
  reqsSeenSec = Math.max(reqsSeenSec, latestSec, nowSec);
  try {
    window.localStorage.setItem(`bitacorner_reqs_seen_${currentUser.uid}`, String(reqsSeenSec));
  } catch {
    // Ignore storage quota restrictions
  }

  const matching = notificationsList.filter((n) => !n.read && n.type === 'request');
  if (matching.length) {
    matching.forEach((n) => {
      n.read = true;
      void markNotificationRead(n.id);
    });
    if (activeTab !== '') renderTopbar();
  }
  syncTabBadges();
}

function doesNotifMatchChat(n: NotificationRecord, chat: ChatRecord): boolean {
  if (n.type === 'group_message') {
    const m = n.text.match(/^\[([^\]]+)\]/);
    return m ? m[1] === chat.title : chat.participantIds.includes(n.actorUid);
  }
  if (n.type === 'message') {
    return !chat.isGroup && chat.participantIds.includes(n.actorUid);
  }
  return false;
}

type MsgTickStatus = 'sending' | 'sent' | 'delivered' | 'read';

const SINGLE_TICK_SVG =
  '<svg viewBox="0 0 18 14" aria-hidden="true" focusable="false"><path d="M2 7.5 6.2 11.5 15.5 2.5"/></svg>';
const DOUBLE_TICK_SVG =
  '<svg viewBox="0 0 22 14" aria-hidden="true" focusable="false"><path d="M1.5 7.5 5.5 11.5 14 2.5"/><path d="M7.5 7.5 11.5 11.5 20 2.5"/></svg>';

function normalizeSeenMs(val: number | undefined): number {
  if (!val || val <= 0) return 0;
  return val < 1e12 ? val * 1000 : val;
}

function getMessageDeliveryStatus(msg: ChatMessageRecord, chatId: string): MsgTickStatus {
  if (msg.id.startsWith('pending-') || msg.pending) return 'sending';
  const msgMs = getTimestampMs(msg.createdAt);
  if (!msgMs) return 'sent';
  const receipts = (chatReceiptsMap.get(chatId) ?? []).filter(
    (r) => r.uid !== currentUser?.uid
  );
  if (!receipts.length) return 'sent';
  if (receipts.some((r) => getTimestampMs(r.readAt) >= msgMs)) return 'read';
  if (
    receipts.some(
      (r) => Math.max(getTimestampMs(r.deliveredAt), getTimestampMs(r.readAt)) >= msgMs
    )
  ) {
    return 'delivered';
  }
  return 'sent';
}

function renderBubbleTickHtml(status: MsgTickStatus): string {
  if (status === 'sending') {
    return `<span class="msg-status sent" title="Sending">${SINGLE_TICK_SVG}</span>`;
  }
  if (status === 'sent') {
    return `<span class="msg-status sent" title="Sent">${SINGLE_TICK_SVG}<span>Sent</span></span>`;
  }
  if (status === 'delivered') {
    return `<span class="msg-status delivered" title="Delivered">${DOUBLE_TICK_SVG}<span>Delivered</span></span>`;
  }
  return `<span class="msg-status read" title="Seen">${DOUBLE_TICK_SVG}<span>Seen</span></span>`;
}

function renderPreviewTickHtml(status: MsgTickStatus): string {
  if (status === 'sending' || status === 'sent') {
    return `<span class="chat-preview-tick sent" title="Sent">${SINGLE_TICK_SVG}</span>`;
  }
  if (status === 'delivered') {
    return `<span class="chat-preview-tick delivered" title="Delivered">${DOUBLE_TICK_SVG}</span>`;
  }
  return `<span class="chat-preview-tick read" title="Seen">${DOUBLE_TICK_SVG}</span>`;
}

function syncMyChatReceipt(
  chatId: string,
  msgs: ChatMessageRecord[],
  wantRead: boolean
): void {
  if (!currentUser || !loadedReceiptsChats.has(chatId)) return;
  if (wantRead && isGhostModeEnabled(currentUser.uid)) return;
  const uid = currentUser.uid;
  const incomingSettled = msgs.filter(
    (m) => m.senderUid !== uid && !m.id.startsWith('pending-') && !m.pending
  );
  if (!incomingSettled.length) return;
  const latestIncomingMs = incomingSettled.reduce(
    (max, m) => Math.max(max, getTimestampMs(m.createdAt)),
    0
  );
  if (!latestIncomingMs) return;

  const myReceipt = (chatReceiptsMap.get(chatId) ?? []).find((r) => r.uid === uid);
  const serverDeliveredMs = Math.max(
    getTimestampMs(myReceipt?.deliveredAt),
    getTimestampMs(myReceipt?.readAt)
  );
  const serverReadMs = getTimestampMs(myReceipt?.readAt);

  const local = receiptSyncState.get(chatId) ?? { deliveredMs: 0, readMs: 0 };
  const knownDeliveredMs = Math.max(serverDeliveredMs, local.deliveredMs);
  const knownReadMs = Math.max(serverReadMs, local.readMs);

  if (wantRead) {
    if (latestIncomingMs <= knownReadMs) return;
    receiptSyncState.set(chatId, {
      deliveredMs: Math.max(knownDeliveredMs, latestIncomingMs),
      readMs: latestIncomingMs,
    });
    void upsertChatReceipt(chatId, uid, true).catch(() => {
      receiptSyncState.delete(chatId);
    });
  } else if (latestIncomingMs > knownDeliveredMs) {
    receiptSyncState.set(chatId, {
      deliveredMs: latestIncomingMs,
      readMs: knownReadMs,
    });
    void upsertChatReceipt(chatId, uid, false).catch(() => {
      receiptSyncState.delete(chatId);
    });
  }
}

function getChatCounts(chat: ChatRecord): {
  unreadCount: number;
  incomingTotal: number;
  totalMessages: number;
} {
  const msgs = chatMessagesMap.get(chat.id) ?? [];
  const myReceipt = (chatReceiptsMap.get(chat.id) ?? []).find(
    (r) => r.uid === currentUser?.uid
  );
  const lastSeenMs = Math.max(
    normalizeSeenMs(chatSeenSecMap[chat.id]),
    getTimestampMs(myReceipt?.readAt)
  );
  const incomingMsgs = msgs.filter((m) => m.senderUid !== currentUser?.uid);
  const unreadFromMsgs = incomingMsgs.filter(
    (m) => (getTimestampMs(m.createdAt) || Number.MAX_SAFE_INTEGER) > lastSeenMs
  ).length;
  const unreadFromNotifs = notificationsList.filter(
    (n) => !n.read && doesNotifMatchChat(n, chat)
  ).length;
  const manualUnread = getChatPrefSet('unread', currentUser?.uid).has(chat.id);
  const unreadCount =
    activeChat?.id === chat.id
      ? 0
      : Math.max(unreadFromMsgs, unreadFromNotifs, manualUnread ? 1 : 0);
  return {
    unreadCount,
    incomingTotal: incomingMsgs.length,
    totalMessages: msgs.length,
  };
}

function markChatAsRead(chat: ChatRecord): void {
  if (!currentUser) return;
  const msgs = chatMessagesMap.get(chat.id) ?? [];
  const latestMsgMs = msgs.reduce(
    (max, m) => Math.max(max, getTimestampMs(m.createdAt)),
    0
  );
  chatSeenSecMap[chat.id] = Math.max(
    normalizeSeenMs(chatSeenSecMap[chat.id]),
    latestMsgMs,
    Date.now()
  );
  saveChatSeenMap(currentUser.uid);

  if (document.visibilityState === 'visible') {
    syncMyChatReceipt(chat.id, msgs, true);
  }

  const matching = notificationsList.filter((n) => !n.read && doesNotifMatchChat(n, chat));
  if (matching.length) {
    matching.forEach((n) => {
      n.read = true;
      void markNotificationRead(n.id);
    });
    if (activeTab !== '') renderTopbar();
  }
  const unreadSet = getChatPrefSet('unread', currentUser.uid);
  if (unreadSet.has(chat.id)) {
    unreadSet.delete(chat.id);
    saveChatPrefSet('unread', currentUser.uid, unreadSet);
  }
  syncTabBadges();
}

function syncTabBadges(): void {
  const totalUnreadChats = currentUser
    ? chatsList.reduce((sum, c) => sum + getChatCounts(c).unreadCount, 0)
    : 0;
  const requestsBadgeCount = getUnseenRequestsBadgeCount();
  const timelineBadgeCount = getUnseenTimelineCount();

  const setBadge = (tabName: string, count: number) => {
    const iconEl = document.querySelector<HTMLElement>(`.tab[data-tab="${tabName}"] .tab-icon`);
    if (!iconEl) return;
    let badge = iconEl.querySelector<HTMLElement>('.tab-badge');
    if (count > 0) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'tab-badge';
        iconEl.appendChild(badge);
      }
      badge.textContent = count > 99 ? '99+' : String(count);
    } else if (badge) {
      badge.remove();
    }
  };

  setBadge('Chat', totalUnreadChats);
  setBadge('Requests', requestsBadgeCount);
  setBadge('Timeline', timelineBadgeCount);
}

function syncChatSummaryListeners(): void {
  const activeIds = new Set(chatsList.map((c) => c.id));
  chatSummaryUnsubs.forEach((unsub, id) => {
    if (!activeIds.has(id)) {
      unsub();
      chatSummaryUnsubs.delete(id);
      chatMessagesMap.delete(id);
    }
  });
  chatReceiptUnsubs.forEach((unsub, id) => {
    if (!activeIds.has(id)) {
      unsub();
      chatReceiptUnsubs.delete(id);
      chatReceiptsMap.delete(id);
      loadedReceiptsChats.delete(id);
      receiptSyncState.delete(id);
    }
  });

  chatsList.forEach((c) => {
    if (!chatSummaryUnsubs.has(c.id)) {
      const unsub = subscribeChatPreviewMessages(c.id, (msgs) => {
        const hadPrev = chatMessagesMap.has(c.id);
        chatMessagesMap.set(c.id, msgs);
        if (hadPrev) {
          handleIncomingChatMessageEffects(c, msgs);
        } else {
          msgs.forEach((m) => seenIncomingAlertMsgIds.add(m.id));
        }
        if (activeChat?.id === c.id && document.visibilityState === 'visible') {
          markChatAsRead(c);
        } else {
          syncMyChatReceipt(c.id, msgs, false);
          syncTabBadges();
          if (activeTab === 'Chat' && !activeChat && !pointerDownActive && Date.now() >= scrollActivityUntilMs) {
            void renderMessages(searchInputEl.value, true);
          }
        }
      });
      chatSummaryUnsubs.set(c.id, unsub);
    }

    if (!chatReceiptUnsubs.has(c.id)) {
      const unsubReceipt = subscribeChatReceipts(c.id, (receipts) => {
        chatReceiptsMap.set(c.id, receipts);
        loadedReceiptsChats.add(c.id);
        const msgs = chatMessagesMap.get(c.id) ?? [];
        const isReadingOpenChat =
          activeChat?.id === c.id && document.visibilityState === 'visible';
        syncMyChatReceipt(c.id, msgs, isReadingOpenChat);
        if (activeChat?.id === c.id) {
          refreshActiveChatTick?.();
        } else {
          syncTabBadges();
          if (activeTab === 'Chat' && !activeChat && !pointerDownActive && Date.now() >= scrollActivityUntilMs) {
            void renderMessages(searchInputEl.value, true);
          }
        }
      });
      chatReceiptUnsubs.set(c.id, unsubReceipt);
    }
  });
  syncTabBadges();
}

function rebuildMergedPosts(): void {
  const map = new Map<string, PostRecord>();
  followerPostsCache.forEach((p) => map.set(p.id, p));
  publicPostsCache.forEach((p) => map.set(p.id, p));
  myPostsCache.forEach((p) => map.set(p.id, p));
  postsList = Array.from(map.values()).sort(
    (a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)
  );
  syncTabBadges();
}

function rebuildMergedMeetups(): void {
  const map = new Map<string, MeetupRecord>();
  publicMeetupsCache.forEach((m) => map.set(m.id, m));
  myMeetupsCache.forEach((m) => map.set(m.id, m));
  meetupsList = Array.from(map.values()).sort((a, b) =>
    a.startsAtIso.localeCompare(b.startsAtIso)
  );
}

function rebuildMergedLiveStreams(): void {
  const map = new Map<string, LiveStreamRecord>();
  publicLiveStreamsCache.forEach((s) => map.set(s.id, s));
  myLiveStreamsCache.forEach((s) => map.set(s.id, s));
  liveStreamsList = sortLiveStreams(Array.from(map.values()));
}

function stopLocalBroadcastMedia(): void {
  if (activeLocalBroadcastStream) {
    activeLocalBroadcastStream.getTracks().forEach((track) => track.stop());
    activeLocalBroadcastStream = null;
  }
  if (activeLiveElapsedTimer !== undefined) {
    window.clearInterval(activeLiveElapsedTimer);
    activeLiveElapsedTimer = undefined;
  }
}

function cleanupActiveLiveRoom(): void {
  stopLocalBroadcastMedia();
  if (activeLiveMessagesUnsub) {
    activeLiveMessagesUnsub();
    activeLiveMessagesUnsub = null;
  }
  if (activeLiveViewersUnsub) {
    activeLiveViewersUnsub();
    activeLiveViewersUnsub = null;
  }
  if (activeLiveRoomStreamId && currentUser) {
    const leavingId = activeLiveRoomStreamId;
    activeLiveRoomStreamId = null;
    void leaveLiveStreamViewer(leavingId, currentUser.uid);
  } else {
    activeLiveRoomStreamId = null;
  }
}

function maybeTouchPresence(force = false): void {
  if (!currentUser || !publicProfile) return;
  const now = Date.now();
  if (!force && now - lastPresenceTouchMs < 60 * 1000) return;
  lastPresenceTouchMs = now;
  void touchMyPresence(currentUser.uid, publicProfile.availableToTalk);
}

function getPresenceInfo(p: PublicProfile | null | undefined): {
  dotClass: 'online' | 'avail' | 'away';
  label: string;
} {
  if (!p) {
    return { dotClass: 'away', label: t('awayStatus') };
  }
  const sec = p.updatedAt?.seconds;
  const ageSec = sec ? Math.max(0, Math.floor(Date.now() / 1000) - sec) : null;
  if (p.availableToTalk) {
    if (ageSec !== null && ageSec < 600) {
      return { dotClass: 'online', label: t('activeNow') };
    }
    return {
      dotClass: 'avail',
      label: ageSec !== null ? `${t('availableStatus')} · ${formatTime(p.updatedAt)}` : t('availableStatus'),
    };
  }
  return {
    dotClass: 'away',
    label: ageSec !== null ? `${t('awayStatus')} · ${formatTime(p.updatedAt)}` : t('awayStatus'),
  };
}

function renderPresenceHtml(p: PublicProfile | null | undefined): string {
  const info = getPresenceInfo(p);
  const textColor =
    info.dotClass === 'online'
      ? '#087c58'
      : info.dotClass === 'avail'
      ? '#2472bd'
      : '#78847d';
  return `<span class="presence-line" style="color:${textColor}"><span class="presence-dot ${info.dotClass}"></span>${escapeHtml(info.label)}</span>`;
}

function getChatPeerProfile(chat: ChatRecord): PublicProfile | null {
  if (chat.isGroup || !currentUser) return null;
  const peerUid = chat.participantIds.find((id) => id !== currentUser?.uid);
  if (!peerUid) return null;
  return publicProfiles.find((p) => p.uid === peerUid) ?? null;
}

function startPublicProfilesListener(): void {
  cleanupPublicProfilesSubscription();
  publicProfilesUnsub = subscribePublicProfiles((profiles) => {
    publicProfiles = profiles;
    if (currentUser) {
      const mine = profiles.find((p) => p.uid === currentUser?.uid);
      if (mine) publicProfile = mine;
    }
    if (activeTab === 'Search' && !searchInputEl.value.trim()) {
      renderSearch('');
    } else if (activeTab === 'Chat') {
      if (activeChat && !activeChat.isGroup) {
        const peer = getChatPeerProfile(activeChat);
        const hdr = document.getElementById('chat-peer-status');
        if (hdr && peer) hdr.innerHTML = renderPresenceHtml(peer);
      } else if (!activeChat) {
        void renderMessages(searchInputEl.value, true);
      }
    }
  });
}

const callManager = new CallManager({
  getCurrentProfile: () => publicProfile,
  getAvatarUrl: (uid) => {
    const profile = publicProfiles.find((m) => m.uid === uid) ?? (publicProfile?.uid === uid ? publicProfile : null);
    return getMemberPhotoUrl(uid, profile?.photoUrl) || '';
  },
  onToast: (message) => toast(message),
});

const meetingRoomManager = new MeetingRoomManager({
  getDefaultName: () => publicProfile?.name || currentUser?.displayName || '',
  getDefaultUid: () => currentUser?.uid || undefined,
  copyText: (text) => copyTextUniversal(text),
  onToast: (message) => toast(message),
});

function startIncomingCallListener(uid: string): void {
  if (incomingCallsUnsub) {
    incomingCallsUnsub();
    incomingCallsUnsub = null;
  }
  incomingCallsUnsub = subscribeIncomingCalls(uid, (calls) => {
    callManager.handleIncomingCallSnapshot(calls);
  });
}

function startLiveDataListeners(uid: string): void {
  startNotificationListener(uid);
  startIncomingCallListener(uid);
  startPublicProfilesListener();

  avatarsUnsub = subscribePublicAvatars((map) => {
    avatarsMap = map;
    if (activeTab === 'Search' && !searchInputEl.value.trim()) {
      renderSearch('');
    } else if (activeTab === 'Timeline') {
      renderTimelineListOnly(searchInputEl.value);
    } else if (activeTab === 'Chat' && !activeChat) {
      void renderMessages(searchInputEl.value, true);
    } else if (activeTab === 'Account' && activeAccountSubtab === 'Profile') {
      renderProfilePostsOnly();
    }
  });

  followingUnsub = subscribeFollowing(uid, (items) => {
    followingList = items;
    if (activeTab === 'Search') renderSearch(searchInputEl.value);
    void fetchFollowerFeedPosts(uid, items)
      .then((posts) => {
        followerPostsCache = posts;
        rebuildMergedPosts();
        if (activeTab === 'Timeline') {
          renderTimelineListOnly(searchInputEl.value);
        }
      })
      .catch(() => {
        // Handled on next explicit refresh
      });
  });

  followersUnsub = subscribeMyFollowers(uid, (items) => {
    followersList = items;
    if (activeTab === 'Account' && activeAccountSubtab === 'Profile') {
      renderProfilePostsOnly();
    }
  });

  blocksUnsub = subscribeMyBlocks(uid, (items) => {
    blocksList = items;
    syncTabBadges();
    if (activeTab === 'Search') renderSearch(searchInputEl.value);
    else if (activeTab === 'Timeline') renderTimelineListOnly(searchInputEl.value);
    else if (activeTab === 'Chat' && !activeChat) void renderMessages(searchInputEl.value, true);
    else if (activeTab === 'Requests') void renderRequests(activeRequestSubtab, true);
    else if (activeTab === '') renderNotificationAlertsOnly();
  });

  ratingsUnsub = subscribeRatings((items) => {
    ratingsList = items;
    if (activeTab === 'Account' && activeAccountSubtab === 'Profile') {
      renderProfilePostsOnly();
    }
  });

  publicPostsUnsub = subscribePublicPosts((items) => {
    publicPostsCache = items;
    rebuildMergedPosts();
    if (activeTab === 'Timeline') {
      renderTimelineListOnly(searchInputEl.value);
    }
  });

  myPostsUnsub = subscribeMyPosts(uid, (items) => {
    myPostsCache = items;
    rebuildMergedPosts();
    if (activeTab === 'Timeline') {
      renderTimelineListOnly(searchInputEl.value);
    } else if (activeTab === 'Account' && activeAccountSubtab === 'Profile') {
      renderProfilePostsOnly();
    }
  });

  publicMeetupsUnsub = subscribePublicMeetups((items) => {
    publicMeetupsCache = items;
    rebuildMergedMeetups();
    if (activeTab === 'Timeline') {
      renderTimelineListOnly(searchInputEl.value);
    }
  });

  myMeetupsUnsub = subscribeMyMeetups(uid, (items) => {
    myMeetupsCache = items;
    rebuildMergedMeetups();
    if (activeTab === 'Timeline') {
      renderTimelineListOnly(searchInputEl.value);
    }
  });

  publicLiveStreamsUnsub = subscribePublicLiveStreams((items) => {
    publicLiveStreamsCache = items;
    rebuildMergedLiveStreams();
    if (activeTab === 'Timeline') {
      renderTimelineListOnly(searchInputEl.value);
    }
  });

  myLiveStreamsUnsub = subscribeMyLiveStreams(uid, (items) => {
    myLiveStreamsCache = items;
    rebuildMergedLiveStreams();
    if (activeTab === 'Timeline') {
      renderTimelineListOnly(searchInputEl.value);
    }
  });

  incomingReqUnsub = subscribeRequests(uid, 'Incoming', (items) => {
    incomingRequestsList = items;
    syncTabBadges();
    if (activeTab === 'Requests') {
      void renderRequests(activeRequestSubtab, true);
    }
  });

  outgoingReqUnsub = subscribeRequests(uid, 'Outgoing', (items) => {
    outgoingRequestsList = items;
    syncTabBadges();
    if (activeTab === 'Requests') {
      void renderRequests(activeRequestSubtab, true);
    }
  });

  chatsUnsub = subscribeMyChats(uid, (items) => {
    chatsList = items;
    syncChatSummaryListeners();
    if (activeChat) {
      const updated = items.find((c) => c.id === activeChat?.id);
      if (updated) activeChat = updated;
    } else if (activeTab === 'Chat') {
      void renderMessages(searchInputEl.value, true);
    }
  });

  announcementsUnsub = subscribeAnnouncements((items) => {
    announcementsList = items;
    if (activeTab === '') {
      renderNotificationAlertsOnly();
    }
  });

  invitationsUnsub = subscribeMyInvitations(uid, (items) => {
    invitationsList = items;
    if (document.getElementById('invite-links-list')) {
      renderInviteModalLinksList();
    }
  });
}

function isNotificationAllowedBySettings(n: NotificationRecord): boolean {
  if (isBlockedUid(n.actorUid)) return false;
  if (!notifSettings) return true;
  if (n.type === 'message') return notifSettings.privateMessages;
  if (n.type === 'group_message') return notifSettings.groupAlerts;
  return true;
}

function visibleNotifications(): NotificationRecord[] {
  return notificationsList.filter(isNotificationAllowedBySettings);
}

function getUserRatingStats(uid: string): { avg: string; count: number; myScore: number } {
  const targetRatings = ratingsList.filter((r) => r.targetUid === uid);
  const count = targetRatings.length;
  const avg = count
    ? (targetRatings.reduce((sum, r) => sum + r.score, 0) / count).toFixed(1)
    : '0.0';
  const myScore =
    targetRatings.find((r) => r.raterUid === currentUser?.uid)?.score ?? 0;
  return { avg, count, myScore };
}

function syncOfflineBanner(): void {
  const offlineBar = document.getElementById('bc-offline-bar');
  if (offlineBar) {
    offlineBar.hidden = getPwaInstallState().isOnline;
  }
}

function openPwaInstallModal(): void {
  const pwa = getPwaInstallState();
  if (pwa.canPromptNativeInstall) {
    void triggerNativePwaInstall().then((accepted) => {
      if (accepted) toast('Bitacorner installed!');
    });
    return;
  }
  const liveUrl =
    typeof window !== 'undefined' && window.location.hostname.endsWith('bitacorn.cfd')
      ? window.location.origin
      : 'https://bitacorn.cfd';

  if (pwa.isIOS) {
    openModal(`
      <div class="brand"><span class="brandmark">B</span>Bitacorner</div>
      <h2>Install on iPhone / iPad</h2>
      <p style="margin-top:8px">Add Bitacorner to your Home Screen for full-screen app launch, cached access, and background alerts:</p>
      <div style="text-align:left;background:#f5f9f7;border:1px solid #dfeae4;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.55;margin:14px 0">
        1. Open <b>${escapeHtml(liveUrl)}</b> in Safari.<br>
        2. Tap the <b>Share</b> icon in Safari's toolbar.<br>
        3. Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn" id="pwa-copy-link" style="flex:1">Copy App Link</button>
        <button type="button" class="btn primary" id="pwa-guide-close" style="flex:1">Got it</button>
      </div>
    `);
  } else {
    const inEmbeddedFrame = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();
    openModal(`
      <div class="brand"><span class="brandmark">B</span>Bitacorner</div>
      <h2>${pwa.isAndroid ? 'Install on Android Phone' : 'Install Bitacorner App'}</h2>
      <p style="margin-top:8px">Get Bitacorner right on your phone home screen like a native app — instant launch, no Play Store delay:</p>
      <div style="text-align:left;background:#f5f9f7;border:1px solid #dfeae4;border-radius:12px;padding:12px 14px;font-size:13px;line-height:1.55;margin:14px 0">
        ${
          inEmbeddedFrame
            ? `Open <b>${escapeHtml(liveUrl)}</b> in Chrome or Safari, then tap the menu (<b>⋮</b>) and select <b>Install app</b> or <b>Add to Home screen</b>.`
            : pwa.isAndroid
            ? `1. Make sure you are in <b>Chrome</b> (not WhatsApp/Facebook in-app browser).<br>2. Tap <b>⋮</b> (top-right menu) → <b>Install app</b> or <b>Add to Home screen</b>.<br>3. Confirm <b>Install</b> to place Bitacorner on your home screen.`
            : `Click the install icon in your browser's address bar, or open menu (<b>⋮</b>) → <b>Install Bitacorner</b>.`
        }
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn" id="pwa-copy-link" style="flex:1">Copy ${escapeHtml(liveUrl.replace(/^https?:\/\//, ''))}</button>
        <button type="button" class="btn primary" id="pwa-guide-close" style="flex:1">Got it</button>
      </div>
    `);
  }
  document.getElementById('pwa-copy-link')?.addEventListener('click', () => {
    void copyTextUniversal(liveUrl).then((copied) => {
      toast(copied ? `Copied ${liveUrl}` : liveUrl);
    });
  });
  document.getElementById('pwa-guide-close')?.addEventListener('click', closeModal);
}

let liveConnectionState: LiveConnectionState =
  typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'checking';
let liveProbeTimer: number | undefined;
let liveProbeInFlight = false;

function getActiveMembersCount(): number {
  if (!currentUser) return 0;
  let count = 0;
  for (const p of publicProfiles) {
    if (getPresenceInfo(p).dotClass === 'online') count += 1;
  }
  return count;
}

function getCurrentLiveIndicatorView() {
  return deriveLiveIndicatorView({
    connectionState: liveConnectionState,
    activeMembersCount: getActiveMembersCount(),
    isSignedIn: Boolean(currentUser),
  });
}

function syncLiveIndicatorElements(): void {
  const view = getCurrentLiveIndicatorView();
  document.querySelectorAll<HTMLButtonElement>('[data-live-indicator]').forEach((btn) => {
    btn.dataset.state = view.state;
    btn.setAttribute('aria-label', view.ariaLabel);
    btn.title = view.toastMessage;
    const labelEl = btn.querySelector<HTMLElement>('.live-indicator-label');
    if (labelEl) {
      labelEl.textContent = btn.id === 'topbar-live-indicator' ? view.label : view.shortLabel;
    }
  });
}

async function checkLiveConnection(force = false): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    liveConnectionState = 'offline';
    syncLiveIndicatorElements();
    return;
  }
  if (liveProbeInFlight && !force) return;
  liveProbeInFlight = true;
  if (force) {
    liveConnectionState = 'checking';
    syncLiveIndicatorElements();
  }
  try {
    const ok = await warmBackendHealth(force);
    liveConnectionState =
      typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'offline'
        : ok
        ? 'live'
        : 'reconnecting';
  } catch {
    liveConnectionState =
      typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'reconnecting';
  } finally {
    liveProbeInFlight = false;
    syncLiveIndicatorElements();
  }
}

function bindLiveIndicatorButton(btn: HTMLButtonElement | null): void {
  if (!btn || btn.dataset.liveBound === '1') return;
  btn.dataset.liveBound = '1';
  btn.addEventListener('click', async () => {
    await checkLiveConnection(true);
    toast(getCurrentLiveIndicatorView().toastMessage);
  });
}

function renderTopbar(titleOverride?: string): void {
  if (titleOverride) {
    topbarEl.innerHTML = `<button class="icon-btn" id="topbar-back" aria-label="Back">←</button><b style="margin-right:auto;margin-left:18px">${escapeHtml(titleOverride)}</b>`;
    document.getElementById('topbar-back')?.addEventListener('click', () => {
      cleanupChatSubscription();
      activeChat = null;
      void showTab('Search');
    });
    return;
  }
  const hasUnread = visibleNotifications().some((n) => !n.read);
  const pwa = getPwaInstallState();
  const showInstallBtn = !pwa.isInstalled;
  const liveView = getCurrentLiveIndicatorView();
  topbarEl.innerHTML = `
    <div class="topbar-left">
      <div class="brand"><span class="brandmark">B</span>Bitacorner</div>
      <button type="button" class="live-indicator" id="topbar-live-indicator" data-live-indicator data-state="${liveView.state}" aria-label="${escapeHtml(liveView.ariaLabel)}" title="${escapeHtml(liveView.toastMessage)}">
        <span class="live-indicator-dot" aria-hidden="true"></span>
        <span class="live-indicator-label">${escapeHtml(liveView.label)}</span>
      </button>
    </div>
    <div class="top-actions" style="align-items:center">
      <button type="button" class="topbar-skill-btn" id="topbar-skill-creator" data-open-skill-creator aria-label="Open Skill Creator" title="Skill Creator">
        <svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg>
        <span class="topbar-skill-label">Skill Creator</span>
      </button>
      ${
        showInstallBtn
          ? `<button type="button" class="pwa-install-btn" id="topbar-pwa-install" aria-label="Install app" title="Install app">
               <svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 16v1a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
               <span class="pwa-install-label">Install</span>
             </button>`
          : ''
      }
      <button class="icon-btn" id="topbar-refresh" aria-label="Refresh">
        <svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
      </button>
      <button class="icon-btn" id="topbar-notif" aria-label="Notifications">
        <svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
        ${hasUnread ? '<span class="dot"></span>' : ''}
      </button>
    </div>`;

  bindLiveIndicatorButton(document.getElementById('topbar-live-indicator') as HTMLButtonElement | null);
  document.getElementById('topbar-pwa-install')?.addEventListener('click', () => {
    openPwaInstallModal();
  });
  document.getElementById('topbar-refresh')?.addEventListener('click', async () => {
    if (!currentUser) {
      toast('Sign in to sync latest updates');
      return;
    }
    await refreshAuthenticatedData();
    await renderCurrentView();
    toast('Synced');
  });
  document.getElementById('topbar-notif')?.addEventListener('click', () => {
    void showNotifications();
  });
}

function syncTabHighlight(tab: TabName): void {
  document.querySelectorAll<HTMLButtonElement>('.tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
}

function syncActiveTabChrome(tab: TabName): void {
  syncTabHighlight(tab);
  const hideSearch = tab === 'Wallet' || tab === 'Requests' || tab === 'Account' || tab === '';
  searchWrapEl.style.display = hideSearch ? 'none' : '';
  searchInputEl.placeholder =
    tab === 'Search'
      ? t('searchPeople')
      : tab === 'Chat'
      ? t('searchChats')
      : `Search ${tab.toLowerCase()}`;
}

function showBrowserSignInRecoveryModal(reason: string): void {
  const currentUrl = typeof window !== 'undefined' ? window.location.href : 'https://bitacorn.cfd';
  openModal(`
    <div class="brand"><span class="brandmark">B</span>Bitacorner</div>
    <h2>Sign-In Help</h2>
    <p>${escapeHtml(reason)}</p>
    <p style="font-size:12px;color:#5c6a63;margin-top:8px">Try Direct Google Sign-In below (no popup window needed), or open the link in Chrome or Safari.</p>
    <button class="btn primary" id="recovery-direct-signin" style="width:100%;margin-top:12px">${escapeHtml(t('signInNoPopup'))}</button>
    <button class="btn" id="recovery-copy-url" style="width:100%;margin-top:9px">Copy link for Chrome</button>
    <button class="google-btn" id="recovery-retry-signin" style="margin-top:10px"><span class="google-g">G</span>Try Sign in with Google again</button>
  `);
  document.getElementById('recovery-direct-signin')?.addEventListener('click', () => {
    closeModal();
    void handleGoogleLogin({ preferDirect: true });
  });
  document.getElementById('recovery-copy-url')?.addEventListener('click', () => {
    void copyTextUniversal(currentUrl).then((copied) => {
      toast(copied ? 'Link copied — paste in Chrome to sign in' : 'Copy https://bitacorn.cfd from the address bar');
    });
  });
  document.getElementById('recovery-retry-signin')?.addEventListener('click', () => {
    closeModal();
    void handleGoogleLogin();
  });
}

async function handleGoogleLogin(options?: { preferDirect?: boolean }): Promise<void> {
  const usesDirectRedirect = Boolean(
    options?.preferDirect ||
      (typeof window !== 'undefined' && window.self === window.top && isFragileSignInBrowser())
  );
  const directBtn = document.getElementById('login-direct-btn') as HTMLButtonElement | null;
  const mainBtn = document.getElementById('login-google-btn') as HTMLButtonElement | null;

  if (usesDirectRedirect) {
    if (directBtn) directBtn.disabled = true;
    if (mainBtn) mainBtn.disabled = true;
    toast('Connecting to Google Sign-In...');
  }

  try {
    const mode = await signInWithGoogle(options);
    if (mode === 'redirect') return;
    loginScreenEl.classList.add('hidden');
    closeModal();
    toast('Signed in with Google');
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (usesDirectRedirect && error instanceof Error && !code) {
      showBrowserSignInRecoveryModal(error.message || 'Direct sign-in server is waking up. Please try again in a few seconds.');
      return;
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      if (isFragileSignInBrowser()) {
        showBrowserSignInRecoveryModal(
          'Your browser shield or app view blocked the popup window. Use Direct Google Sign-In below instead.'
        );
      } else {
        toast('Sign-in window closed');
      }
    } else if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      showBrowserSignInRecoveryModal(t('popupBlockedHint'));
    } else if (code === 'auth/network-request-failed') {
      toast('Network error — check connection and try again');
    } else if (code === 'auth/web-storage-unsupported' || code === 'auth/missing-initial-state') {
      showBrowserSignInRecoveryModal(
        'Your browser restricted redirect storage. Use Direct Google Sign-In below (no popup or cookie required).'
      );
    } else if (code === 'auth/unauthorized-domain') {
      toast('This domain is not authorized for Google Sign-In');
    } else {
      toast(code ? `Google sign-in failed (${code})` : 'Google sign-in failed');
    }
  } finally {
    if (directBtn) directBtn.disabled = false;
    if (mainBtn) mainBtn.disabled = false;
  }
}

function requireSignedInModal(actionLabel = 'continue'): void {
  openModal(`
    <div class="brand"><span class="brandmark">B</span>Bitacorner</div>
    <h2>${escapeHtml(t('signInGoogle'))}</h2>
    <p>Sign in with your Google account to ${escapeHtml(actionLabel)}.</p>
    <button class="google-btn" id="modal-google-btn"><span class="google-g">G</span>${escapeHtml(t('signInGoogle'))}</button>
    <button class="btn" id="modal-direct-google-btn" style="width:100%;margin-top:9px">${escapeHtml(t('signInNoPopup'))}</button>
    <small>Your private email is stored only in your owner-only profile.</small>
  `);
  document.getElementById('modal-google-btn')?.addEventListener('click', () => {
    void handleGoogleLogin();
  });
  document.getElementById('modal-direct-google-btn')?.addEventListener('click', () => {
    closeModal();
    void handleGoogleLogin({ preferDirect: true });
  });
}

type DecodedPhotoSource = {
  width: number;
  height: number;
  draw: (
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dw: number,
    dh: number
  ) => void;
  close: () => void;
};

async function decodeImageFile(file: File): Promise<DecodedPhotoSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      if (bitmap.width > 0 && bitmap.height > 0) {
        return {
          width: bitmap.width,
          height: bitmap.height,
          draw: (ctx, sx, sy, sw, sh, dw, dh) =>
            ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, dw, dh),
          close: () => bitmap.close(),
        };
      }
      bitmap.close();
    } catch {
      // Fall through to FileReader / ObjectURL
    }
  }

  const loadHtmlImage = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => {
        if (el.naturalWidth > 0 && el.naturalHeight > 0) resolve(el);
        else reject(new Error('Image has zero dimensions'));
      };
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = src;
    });

  const readViaFileReader = async (): Promise<DecodedPhotoSource> => {
    const fileDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () =>
        typeof reader.result === 'string'
          ? resolve(reader.result)
          : reject(new Error('FileReader produced non-string result'));
      reader.onerror = () => reject(new Error('FileReader error'));
      reader.readAsDataURL(file);
    });
    const img = await loadHtmlImage(fileDataUrl);
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, sx, sy, sw, sh, dw, dh) =>
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh),
      close: () => undefined,
    };
  };

  const readViaObjectUrl = async (): Promise<DecodedPhotoSource> => {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadHtmlImage(objectUrl);
      return {
        width: img.naturalWidth,
        height: img.naturalHeight,
        draw: (ctx, sx, sy, sw, sh, dw, dh) =>
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh),
        close: () => URL.revokeObjectURL(objectUrl),
      };
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      throw err;
    }
  };

  const strategies =
    file.size > 5 * 1024 * 1024
      ? [readViaObjectUrl, readViaFileReader]
      : [readViaFileReader, readViaObjectUrl];

  for (const attempt of strategies) {
    try {
      return await attempt();
    } catch {
      // Try next strategy
    }
  }

  throw new Error(
    'This photo format cannot be read by your browser. Please pick a JPG or PNG photo, or use your Google photo.'
  );
}

async function resizeAvatarToDataUrl(file: File): Promise<string> {
  const looksLikeImage =
    file.type.startsWith('image/') ||
    (!file.type && /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name));
  if (!looksLikeImage) {
    throw new Error('Please choose a JPG, PNG, or WebP photo');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image must be 15 MB or smaller');
  }

  const decoded = await decodeImageFile(file);
  try {
    const cropSize = Math.min(decoded.width, decoded.height);
    const sx = Math.max(0, Math.floor((decoded.width - cropSize) / 2));
    const sy = Math.max(0, Math.floor((decoded.height - cropSize) / 2));

    const attempts: Array<[number, number]> = [
      [160, 0.78],
      [160, 0.65],
      [160, 0.5],
      [128, 0.55],
      [96, 0.5],
    ];

    for (const [dim, quality] of attempts) {
      const canvas = document.createElement('canvas');
      canvas.width = dim;
      canvas.height = dim;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas unavailable');
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, dim, dim);
      decoded.draw(ctx, sx, sy, cropSize, cropSize, dim, dim);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= 28000 && dataUrl.length <= AVATAR_DATA_URL_MAX) {
        return dataUrl;
      }
    }

    throw new Error('Image is too complex to compress; please pick another photo');
  } finally {
    decoded.close();
  }
}

async function compressMediaImageFile(file: File): Promise<string> {
  const looksLikeImage =
    file.type.startsWith('image/') ||
    (!file.type && /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name));
  if (!looksLikeImage) {
    throw new Error('Please choose a JPG, PNG, or WebP photo');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image must be 15 MB or smaller');
  }

  const decoded = await decodeImageFile(file);
  try {
    const attempts: Array<[number, number]> = [
      [960, 0.8],
      [840, 0.72],
      [720, 0.65],
      [560, 0.58],
    ];
    for (const [maxEdge, quality] of attempts) {
      const scale = Math.min(1, maxEdge / Math.max(decoded.width, decoded.height));
      const dw = Math.max(1, Math.round(decoded.width * scale));
      const dh = Math.max(1, Math.round(decoded.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = dw;
      canvas.height = dh;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas unavailable');
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, dw, dh);
      decoded.draw(ctx, 0, 0, decoded.width, decoded.height, dw, dh);
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= 240000 && dataUrl.length <= MEDIA_IMAGE_DATA_URL_MAX) {
        return dataUrl;
      }
    }
    throw new Error('Photo is too large to compress; please pick another image');
  } finally {
    decoded.close();
  }
}

function openImageLightboxModal(src: string, caption = 'Shared Photo'): void {
  if (!isValidMediaImageUrl(src) && !isValidDisplayPhotoUrl(src)) return;
  openModal(`
    <h2 style="font-size:15px;margin-bottom:12px">${escapeHtml(caption)}</h2>
    <img class="lightbox-img" src="${escapeHtml(src)}" alt="${escapeHtml(caption)}">
  `);
}

function openProfilePhotoModal(): void {
  if (!currentUser || !publicProfile || !privateProfile) {
    requireSignedInModal('update your profile photo');
    return;
  }
  const googlePhotoRaw = (currentUser.photoURL ?? '').trim();
  const hasGooglePhoto =
    googlePhotoRaw.startsWith('https://') && !validatePhotoUrl(googlePhotoRaw);
  const savedPhoto = getMemberPhotoUrl(currentUser.uid, publicProfile.photoUrl);
  const displayName = privateProfile.name || currentUser.displayName || 'Bitacorner User';

  let pendingDataUrl: string | null = null;
  let pendingGoogleUrl: string | null = null;

  openModal(`
    <h2 style="font-size:19px">${escapeHtml(t('profilePhoto'))}</h2>
    <p style="margin:6px 0 4px">${escapeHtml(t('photoOptionalHint'))}</p>
    <div class="photo-preview-box" id="photo-preview-box">${avatarHtml(displayName, savedPhoto)}</div>
    <input id="photo-camera-input" type="file" accept="image/*" capture="user" style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0">
    <input id="photo-file-input" type="file" accept="image/*" style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0">
    <div style="display:flex;flex-direction:column;gap:9px;margin-top:12px">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <label for="photo-camera-input" class="btn primary" id="photo-pick-camera" style="min-height:44px;width:100%;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
          Camera
        </label>
        <label for="photo-file-input" class="btn" id="photo-pick-device" style="min-height:44px;width:100%;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          Gallery
        </label>
      </div>
      ${
        hasGooglePhoto
          ? `<button type="button" class="btn" id="photo-use-google" style="min-height:44px;width:100%">${escapeHtml(t('useGooglePhoto'))}</button>`
          : ''
      }
      <button type="button" class="btn primary" id="photo-save-btn" style="min-height:44px;width:100%;opacity:.55" disabled>${escapeHtml(t('savePhoto'))}</button>
      ${
        savedPhoto
          ? `<button type="button" class="btn" id="photo-remove-btn" style="min-height:44px;width:100%;color:#b43232;border-color:#e8c7c7">${escapeHtml(t('removePhoto'))}</button>`
          : ''
      }
    </div>
  `);

  const previewEl = document.getElementById('photo-preview-box');
  const cameraInputEl = document.getElementById('photo-camera-input') as HTMLInputElement | null;
  const fileInputEl = document.getElementById('photo-file-input') as HTMLInputElement | null;
  const saveBtn = document.getElementById('photo-save-btn') as HTMLButtonElement | null;
  const removeBtn = document.getElementById('photo-remove-btn') as HTMLButtonElement | null;

  const setSaveEnabled = (enabled: boolean) => {
    if (!saveBtn) return;
    saveBtn.disabled = !enabled;
    saveBtn.style.opacity = enabled ? '1' : '.55';
  };

  const handleProfilePhotoInput = async (inputEl: HTMLInputElement | null) => {
    const file = inputEl?.files?.[0];
    if (!file || !inputEl) return;
    try {
      const dataUrl = await resizeAvatarToDataUrl(file);
      pendingDataUrl = dataUrl;
      pendingGoogleUrl = null;
      if (previewEl) {
        previewEl.innerHTML = avatarHtml(displayName, dataUrl);
      }
      setSaveEnabled(true);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not process image');
    } finally {
      inputEl.value = '';
    }
  };

  cameraInputEl?.addEventListener('change', () => {
    void handleProfilePhotoInput(cameraInputEl);
  });
  fileInputEl?.addEventListener('change', () => {
    void handleProfilePhotoInput(fileInputEl);
  });

  document.getElementById('photo-use-google')?.addEventListener('click', () => {
    if (!hasGooglePhoto) return;
    pendingDataUrl = null;
    pendingGoogleUrl = googlePhotoRaw;
    if (previewEl) {
      previewEl.innerHTML = avatarHtml(displayName, googlePhotoRaw);
    }
    setSaveEnabled(true);
  });

  saveBtn?.addEventListener('click', async () => {
    if (!currentUser || !publicProfile) return;
    saveBtn.disabled = true;
    saveBtn.textContent = t('uploadingPhoto');
    try {
      if (pendingDataUrl) {
        const nextUrl = await uploadProfilePhoto(
          currentUser.uid,
          pendingDataUrl,
          publicProfile.isPublic
        );
        myPrivateAvatarUrl = nextUrl;
        if (publicProfile.isPublic) {
          avatarsMap.set(currentUser.uid, nextUrl);
        } else {
          avatarsMap.delete(currentUser.uid);
        }
        publicProfile = { ...publicProfile, photoUrl: '' };
        publicProfiles = publicProfiles.map((p) =>
          p.uid === currentUser?.uid ? { ...p, photoUrl: '' } : p
        );
      } else if (pendingGoogleUrl) {
        const nextUrl = await setGoogleProfilePhoto(currentUser.uid, pendingGoogleUrl);
        myPrivateAvatarUrl = '';
        avatarsMap.delete(currentUser.uid);
        publicProfile = { ...publicProfile, photoUrl: nextUrl };
        publicProfiles = publicProfiles.map((p) =>
          p.uid === currentUser?.uid ? { ...p, photoUrl: nextUrl } : p
        );
      } else {
        return;
      }
      closeModal();
      await renderCurrentView();
      toast(t('photoUpdated'));
    } catch (err) {
      console.error('Failed to save profile photo:', err);
      toast(err instanceof Error ? err.message : 'Could not save profile photo');
      saveBtn.disabled = false;
      saveBtn.textContent = t('savePhoto');
    }
  });

  removeBtn?.addEventListener('click', async () => {
    if (!currentUser || !publicProfile) return;
    removeBtn.disabled = true;
    try {
      await removeProfilePhoto(currentUser.uid);
      myPrivateAvatarUrl = '';
      avatarsMap.delete(currentUser.uid);
      publicProfile = { ...publicProfile, photoUrl: '' };
      publicProfiles = publicProfiles.map((p) =>
        p.uid === currentUser?.uid ? { ...p, photoUrl: '' } : p
      );
      closeModal();
      await renderCurrentView();
      toast(t('photoRemoved'));
    } catch {
      toast('Could not remove photo');
      removeBtn.disabled = false;
    }
  });
}

function openPrimaryCategoryOnboardingModal(isOnboarding = false): void {
  if (!currentUser || !publicProfile) return;
  const selectableCats = CATEGORIES.filter((c) => c !== 'Following Activity');
  let selectedCat = publicProfile.category || '';

  openModal(`
    <div class="brand"><span class="brandmark">B</span>Bitacorner</div>
    <h2 style="font-size:19px">${escapeHtml(t('chooseCategoryTitle'))}</h2>
    <p style="margin-bottom:4px">${escapeHtml(t('chooseCategoryDesc'))}</p>
    <div class="cat-picker-list" id="cat-picker-list">
      ${selectableCats
        .map(
          (cat) => `
        <button type="button" class="cat-picker-item ${selectedCat === cat ? 'selected' : ''}" data-pick-cat="${escapeHtml(cat)}">
          <span>${escapeHtml(cat)}</span>
          <span>${selectedCat === cat ? '✓' : ''}</span>
        </button>`
        )
        .join('')}
    </div>
    <button type="button" class="btn primary" id="cat-picker-save" style="width:100%;height:42px;opacity:${selectedCat ? '1' : '.55'}" ${selectedCat ? '' : 'disabled'}>${escapeHtml(t('saveContinue'))}</button>
  `);

  const listEl = document.getElementById('cat-picker-list');
  const saveBtn = document.getElementById('cat-picker-save') as HTMLButtonElement | null;

  listEl?.querySelectorAll<HTMLButtonElement>('[data-pick-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCat = btn.dataset.pickCat || '';
      listEl.querySelectorAll<HTMLButtonElement>('[data-pick-cat]').forEach((item) => {
        const isSel = item.dataset.pickCat === selectedCat;
        item.classList.toggle('selected', isSel);
        const mark = item.querySelector('span:last-child');
        if (mark) mark.textContent = isSel ? '✓' : '';
      });
      if (saveBtn) {
        saveBtn.disabled = !selectedCat;
        saveBtn.style.opacity = selectedCat ? '1' : '.55';
      }
    });
  });

  saveBtn?.addEventListener('click', async () => {
    if (!currentUser || !publicProfile || !selectedCat) return;
    saveBtn.disabled = true;
    await updateMyProfiles(currentUser.uid, { category: selectedCat });
    publicProfile = { ...publicProfile, category: selectedCat };
    publicProfiles = publicProfiles.map((p) =>
      p.uid === currentUser?.uid ? { ...p, category: selectedCat } : p
    );
    onboardingCategoryDismissed = true;
    closeModal();
    if (isOnboarding || activeTab === 'Search') {
      await showTab('Search');
      activeSearchFilterMode = 'category';
      activeCategoryFilter = selectedCat;
      renderSearch('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      await renderCurrentView();
    }
    toast(`${t('primaryCategory')}: ${selectedCat}`);
  });
}

function buildInviteUrl(inviteId: string): string {
  return `${window.location.origin}${window.location.pathname}?invite=${encodeURIComponent(inviteId)}`;
}

async function copyTextUniversal(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand for Safari/Firefox/iframe clipboard restrictions
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

async function copyOrShareInviteLink(
  url: string,
  inviterName: string,
  preferShare: boolean
): Promise<void> {
  if (preferShare && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'Bitacorner',
        text: `${inviterName} invited you to connect on Bitacorner`,
        url,
      });
      return;
    } catch {
      // User cancelled or share unsupported; fall back to copying link
    }
  }
  const copied = await copyTextUniversal(url);
  if (copied) {
    toast(t('inviteCopied'));
  } else {
    const visibleInput = document.getElementById('personal-invite-url') as HTMLInputElement | null;
    if (visibleInput) {
      visibleInput.focus();
      visibleInput.select();
    }
    toast(url);
  }
}

function renderInviteModalLinksList(): void {
  const listEl = document.getElementById('invite-links-list');
  if (!listEl || !currentUser) return;
  const personalId = getPersonalInviteId(currentUser.uid);

  if (!invitationsList.length) {
    listEl.innerHTML = `<p style="color:#78847d;font-size:12px;margin:12px 0">No custom invite links yet. Share your personal link above or create one below.</p>`;
    return;
  }

  listEl.innerHTML = invitationsList
    .map((inv) => {
      const isPersonal = inv.id === personalId;
      const modeLabel = isPersonal
        ? 'Personal link'
        : inv.mode === 'single'
        ? '1 friend'
        : 'Multi-friend';
      const statusText =
        inv.status === 'active'
          ? 'Active'
          : inv.status === 'claimed'
          ? 'Claimed'
          : 'Revoked';
      const statusColor =
        inv.status === 'active'
          ? '#087c58'
          : inv.status === 'claimed'
          ? '#2472bd'
          : '#8b958f';

      return `
        <div class="invite-row" data-inv-row="${escapeHtml(inv.id)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <b>${escapeHtml(modeLabel)}</b>
            <span style="color:${statusColor};font-weight:700">${escapeHtml(statusText)} · ${escapeHtml(formatTime(inv.createdAt))}</span>
          </div>
          ${
            inv.message
              ? `<div style="color:#5c6a63;margin-top:3px">"${escapeHtml(inv.message)}"</div>`
              : ''
          }
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:7px">
            ${
              inv.status === 'active'
                ? `<button type="button" class="btn" style="padding:5px 10px;font-size:11px" data-inv-copy="${escapeHtml(inv.id)}">${escapeHtml(t('copyLink'))}</button>`
                : ''
            }
            <button type="button" class="btn" style="padding:5px 10px;font-size:11px" data-inv-claims="${escapeHtml(inv.id)}">Joined friends</button>
            ${
              inv.status === 'active' && !isPersonal
                ? `<button type="button" class="btn" style="padding:5px 10px;font-size:11px;color:#b43232;border-color:#e8c7c7" data-inv-revoke="${escapeHtml(inv.id)}">Revoke</button>`
                : `<button type="button" class="btn" style="padding:5px 10px;font-size:11px;color:#78847d" data-inv-delete="${escapeHtml(inv.id)}">Delete</button>`
            }
          </div>
          <div id="inv-claims-${escapeHtml(inv.id)}"></div>
        </div>`;
    })
    .join('');

  listEl.querySelectorAll<HTMLButtonElement>('[data-inv-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.invCopy;
      if (!id || !publicProfile) return;
      void copyOrShareInviteLink(buildInviteUrl(id), publicProfile.name, false);
    });
  });

  listEl.querySelectorAll<HTMLButtonElement>('[data-inv-revoke]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.invRevoke;
      if (!id) return;
      btn.disabled = true;
      await revokeInvitation(id);
      invitationsList = invitationsList.map((item) =>
        item.id === id ? { ...item, status: 'revoked' } : item
      );
      renderInviteModalLinksList();
      toast('Invite link revoked');
    });
  });

  listEl.querySelectorAll<HTMLButtonElement>('[data-inv-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.invDelete;
      if (!id) return;
      btn.disabled = true;
      await deleteInvitation(id);
      invitationsList = invitationsList.filter((item) => item.id !== id);
      renderInviteModalLinksList();
      toast('Invite link removed');
    });
  });

  listEl.querySelectorAll<HTMLButtonElement>('[data-inv-claims]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.invClaims;
      if (!id) return;
      const box = document.getElementById(`inv-claims-${id}`);
      if (!box) return;
      if (box.dataset.loaded === '1') {
        box.innerHTML = '';
        delete box.dataset.loaded;
        return;
      }
      btn.disabled = true;
      try {
        const claims: InviteClaimRecord[] = await fetchInviteClaims(id);
        box.dataset.loaded = '1';
        if (!claims.length) {
          box.innerHTML = `<div class="invite-claims-box" style="color:#78847d">No friends have joined through this link yet.</div>`;
        } else {
          box.innerHTML = `<div class="invite-claims-box">${claims
            .map(
              (c) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">
                <button type="button" data-claim-uid="${escapeHtml(c.claimerUid)}" style="border:0;background:none;padding:0;font:inherit;color:#327be8;font-weight:700;cursor:pointer;text-align:left">${escapeHtml(c.claimerName)} <span class="handle-short">@${escapeHtml(c.claimerUsername)}</span></button>
                <small style="color:#78847d">${escapeHtml(formatTime(c.createdAt))}</small>
              </div>`
            )
            .join('')}</div>`;
          box.querySelectorAll<HTMLButtonElement>('[data-claim-uid]').forEach((pBtn) => {
            pBtn.addEventListener('click', () => {
              const targetUid = pBtn.dataset.claimUid;
              if (targetUid) openPersonModal(targetUid);
            });
          });
        }
      } finally {
        btn.disabled = false;
      }
    });
  });
}

function openInviteFriendsModal(): void {
  if (!currentUser || !publicProfile || !privateProfile) {
    requireSignedInModal('invite friends');
    return;
  }

  const personalId = getPersonalInviteId(currentUser.uid);
  const personalUrl = buildInviteUrl(personalId);
  const myProfile = publicProfile;

  openModal(`
    <h2 style="font-size:19px">${escapeHtml(t('inviteFriends'))}</h2>
    <p style="margin:4px 0 8px">${escapeHtml(t('inviteViaLink'))}</p>
    <div class="invite-box">
      <div style="font-size:11px;font-weight:800;color:#4f5c55">${escapeHtml(t('yourInviteLink'))}</div>
      <input class="invite-url-input" id="personal-invite-url" type="text" readonly value="${escapeHtml(personalUrl)}" aria-label="${escapeHtml(t('yourInviteLink'))}">
      <div style="display:flex;gap:8px;margin-top:9px">
        <button type="button" class="btn primary" id="invite-copy-personal" style="flex:1;min-height:40px">${escapeHtml(t('copyLink'))}</button>
        <button type="button" class="btn" id="invite-share-personal" style="flex:1;min-height:40px">${escapeHtml(t('shareLink'))}</button>
      </div>
    </div>
    <form id="create-invite-form" style="text-align:left;margin-top:12px">
      <input id="custom-invite-msg" maxlength="${INVITE_MESSAGE_MAX}" placeholder="${escapeHtml(t('inviteNotePlaceholder'))}" style="width:100%;padding:9px 11px;border:1px solid #d8dedb;border-radius:10px;font:inherit;font-size:13px;margin-bottom:8px">
      <div style="display:flex;gap:8px;align-items:center">
        <select id="custom-invite-mode" style="flex:1;height:38px;border:1px solid #d8dedb;border-radius:10px;padding:0 8px;font:inherit;font-size:12px;background:#fff">
          <option value="multi">${escapeHtml(t('inviteMulti'))}</option>
          <option value="single">${escapeHtml(t('inviteSingle'))}</option>
        </select>
        <button type="submit" class="btn" id="create-custom-invite-btn" style="min-height:38px;white-space:nowrap">${escapeHtml(t('createInviteBtn'))}</button>
      </div>
    </form>
    <div style="text-align:left;margin-top:14px;font-size:12px;font-weight:800;color:#4f5c55">${escapeHtml(t('invitedFriendsTitle'))}</div>
    <div class="invite-list" id="invite-links-list"></div>
  `);

  const personalInput = document.getElementById('personal-invite-url') as HTMLInputElement | null;
  personalInput?.addEventListener('click', () => personalInput.select());

  void ensurePersonalInvitation(myProfile)
    .then((created) => {
      if (!invitationsList.some((x) => x.id === created.id)) {
        invitationsList = [created, ...invitationsList];
      } else {
        invitationsList = invitationsList.map((x) => (x.id === created.id ? created : x));
      }
      renderInviteModalLinksList();
    })
    .catch((err) => {
      console.error('Could not initialize personal invite:', err);
    });

  renderInviteModalLinksList();

  document.getElementById('invite-copy-personal')?.addEventListener('click', () => {
    void ensurePersonalInvitation(myProfile).catch(() => undefined);
    void copyOrShareInviteLink(personalUrl, myProfile.name, false);
  });

  document.getElementById('invite-share-personal')?.addEventListener('click', () => {
    void ensurePersonalInvitation(myProfile).catch(() => undefined);
    void copyOrShareInviteLink(personalUrl, myProfile.name, true);
  });

  document.getElementById('create-invite-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!publicProfile) return;
    const msgEl = document.getElementById('custom-invite-msg') as HTMLInputElement | null;
    const modeEl = document.getElementById('custom-invite-mode') as HTMLSelectElement | null;
    const submitBtn = document.getElementById('create-custom-invite-btn') as HTMLButtonElement | null;
    const mode = modeEl?.value === 'single' ? 'single' : 'multi';
    const message = msgEl?.value ?? '';
    if (submitBtn) submitBtn.disabled = true;
    try {
      const created = await createFriendInvitation(publicProfile, mode, message);
      invitationsList = [created, ...invitationsList.filter((x) => x.id !== created.id)];
      if (msgEl) msgEl.value = '';
      renderInviteModalLinksList();
      await copyOrShareInviteLink(buildInviteUrl(created.id), publicProfile.name, false);
      toast(t('inviteCreated'));
    } catch {
      toast('Could not create invite link');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

async function handlePendingInviteIfNeeded(): Promise<boolean> {
  if (!currentUser || !publicProfile || !pendingInviteId) return false;
  const inviteId = pendingInviteId;
  clearPendingInvite();
  applyLocalizedStaticChrome();

  let result;
  try {
    result = await fetchInvitationById(inviteId);
  } catch {
    toast('Could not open invitation link');
    return false;
  }

  const { invitation, inviterProfile, alreadyClaimed } = result;
  if (!invitation) {
    toast('Invite link not found or expired');
    return false;
  }

  if (invitation.inviterUid === currentUser.uid) {
    toast('This is your own invite link');
    openInviteFriendsModal();
    return true;
  }

  const inviterName = inviterProfile?.name || invitation.inviterName;
  const inviterUsername = inviterProfile?.username || invitation.inviterUsername;
  const inviterPhoto = getMemberPhotoUrl(invitation.inviterUid, inviterProfile?.photoUrl);

  const continueOnboardingAfterInvite = () => {
    if (currentUser && publicProfile && !publicProfile.category && !onboardingCategoryDismissed) {
      openPrimaryCategoryOnboardingModal(true);
    }
  };

  if (alreadyClaimed) {
    openModal(`
      <div class="avatar-large" style="margin:10px auto">${avatarHtml(inviterName, inviterPhoto)}</div>
      <h2 style="font-size:19px">${escapeHtml(t('acceptInviteTitle'))}</h2>
      <p>You already connected with <b>${escapeHtml(inviterName)}</b> (@${escapeHtml(inviterUsername)}) via this invite.</p>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:14px;flex-wrap:wrap">
        <button type="button" class="btn primary" id="invite-already-msg">Message</button>
        <button type="button" class="btn" id="invite-already-profile">View Profile</button>
      </div>
    `);
    document.getElementById('invite-already-msg')?.addEventListener('click', async () => {
      if (!currentUser || !publicProfile) return;
      const targetProf: PublicProfile = inviterProfile ?? {
        uid: invitation.inviterUid,
        name: inviterName,
        username: inviterUsername,
        bio: '',
        category: '',
        priceLabel: 'Free',
        availableToTalk: true,
        isPublic: true,
        verified: false,
        tier: 'Basic',
      };
      const chatId = await startOrOpenDirectChat(publicProfile, targetProf);
      chatsList = await fetchMyChats(currentUser.uid);
      activeChat = chatsList.find((c) => c.id === chatId) ?? null;
      closeModal();
      await showTab('Chat');
    });
    document.getElementById('invite-already-profile')?.addEventListener('click', () => {
      closeModal();
      if (inviterProfile) openPersonModal(inviterProfile.uid);
      else continueOnboardingAfterInvite();
    });
    return true;
  }

  if (invitation.status !== 'active') {
    toast('This invite link has already been used or revoked');
    return false;
  }

  openModal(`
    <div class="avatar-large" style="margin:10px auto">${avatarHtml(inviterName, inviterPhoto)}</div>
    <h2 style="font-size:19px">${escapeHtml(inviterName)} invited you</h2>
    <div class="handle">@${escapeHtml(inviterUsername)}${inviterProfile?.category ? ` · ${escapeHtml(inviterProfile.category)}` : ''}</div>
    ${
      invitation.message
        ? `<p style="background:#f5f9f7;border-radius:10px;padding:10px 12px;margin:12px 0;color:#26312b">"${escapeHtml(invitation.message)}"</p>`
        : `<p style="margin:10px 0">${escapeHtml(inviterProfile?.bio || 'Accept this invitation to follow and chat together on Bitacorner.')}</p>`
    }
    <div style="display:flex;flex-direction:column;gap:9px;margin-top:14px">
      <button type="button" class="btn primary" id="invite-accept-msg" style="min-height:44px;width:100%">${escapeHtml(t('acceptAndMessage'))}</button>
      <button type="button" class="btn" id="invite-accept-follow" style="min-height:42px;width:100%">${escapeHtml(t('acceptAndFollow'))}</button>
    </div>
  `);

  const performAccept = async (openChatAfter: boolean) => {
    if (!currentUser || !publicProfile) return;
    const msgBtn = document.getElementById('invite-accept-msg') as HTMLButtonElement | null;
    const followBtn = document.getElementById('invite-accept-follow') as HTMLButtonElement | null;
    if (msgBtn) msgBtn.disabled = true;
    if (followBtn) followBtn.disabled = true;
    try {
      const outcome = await acceptInvitation(invitation, publicProfile);
      if (outcome === 'unavailable') {
        toast('This invite link is no longer active');
        closeModal();
        continueOnboardingAfterInvite();
        return;
      }
      followingList = await fetchMyFollowing(currentUser.uid);
      if (openChatAfter) {
        const targetProf: PublicProfile = inviterProfile ?? {
          uid: invitation.inviterUid,
          name: inviterName,
          username: inviterUsername,
          bio: '',
          category: '',
          priceLabel: 'Free',
          availableToTalk: true,
          isPublic: true,
          verified: false,
          tier: 'Basic',
        };
        const chatId = await startOrOpenDirectChat(publicProfile, targetProf);
        chatsList = await fetchMyChats(currentUser.uid);
        activeChat = chatsList.find((c) => c.id === chatId) ?? null;
        closeModal();
        await showTab('Chat');
        toast(`Connected with ${inviterName}`);
      } else {
        closeModal();
        await renderCurrentView();
        toast(`Following @${inviterUsername}`);
        continueOnboardingAfterInvite();
      }
    } catch (err) {
      console.error('Failed to accept invite:', err);
      toast('Could not accept invite');
      if (msgBtn) msgBtn.disabled = false;
      if (followBtn) followBtn.disabled = false;
    }
  };

  document.getElementById('invite-accept-msg')?.addEventListener('click', () => {
    void performAccept(true);
  });
  document.getElementById('invite-accept-follow')?.addEventListener('click', () => {
    void performAccept(false);
  });
  return true;
}

function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  try {
    return Notification.permission;
  } catch {
    return 'unsupported';
  }
}

async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window) || typeof Notification.requestPermission !== 'function') {
    return 'unsupported';
  }
  try {
    if (Notification.requestPermission.length > 0) {
      return await new Promise<NotificationPermission>((resolve) => {
        Notification.requestPermission((result) => resolve(result));
      });
    }
    return await Notification.requestPermission();
  } catch {
    return getBrowserNotificationPermission();
  }
}

function startNotificationListener(uid: string): void {
  cleanupNotificationsSubscription();
  let initialLoad = true;
  notificationsUnsub = subscribeNotifications(uid, (items) => {
    notificationsList = items;
    if (!initialLoad && getBrowserNotificationPermission() === 'granted') {
      const mutedChatIds = getChatPrefSet('muted', uid);
      for (const n of items) {
        if (!n.read && !seenNotifIds.has(n.id) && isNotificationAllowedBySettings(n)) {
          if (n.type === 'message') {
            const directChat = chatsList.find(
              (c) => !c.isGroup && c.participantIds.includes(n.actorUid)
            );
            if (directChat && mutedChatIds.has(directChat.id)) continue;
          }
          try {
            new Notification('Bitacorner', { body: n.text });
          } catch {
            // Ignore browser notification restrictions
          }
        }
      }
    }
    initialLoad = false;
    items.forEach((n) => seenNotifIds.add(n.id));
    if (activeTab !== '') renderTopbar();
    syncTabBadges();
    if (activeTab === 'Chat' && !activeChat && items.some((n) => !n.read && (n.type === 'message' || n.type === 'group_message'))) {
      void renderMessages(searchInputEl.value, true);
    } else if (activeTab === 'Requests' && items.some((n) => !n.read && n.type === 'request')) {
      void renderRequests(activeRequestSubtab, true);
    }
  });
}

async function refreshAuthenticatedData(): Promise<void> {
  if (!authReady || !currentUser) return;
  const uid = currentUser.uid;
  const profilesResult = await ensureUserProfiles(currentUser);
  privateProfile = profilesResult.privateProfile;
  publicProfile = profilesResult.publicProfile;
  notifSettings = profilesResult.notificationSettings;

  const [
    allProfiles,
    myAvatarDataUrl,
    myFollowing,
    myFollowers,
    myBlocks,
    myChats,
    allAnnouncements,
    inReqs,
    outReqs,
    myInvites,
  ] = await Promise.all([
    fetchPublicProfiles().catch(() => publicProfiles),
    fetchMyAvatar(uid).catch(() => ''),
    fetchMyFollowing(uid).catch(() => followingList),
    fetchMyFollowers(uid).catch(() => followersList),
    fetchMyBlocks(uid).catch(() => blocksList),
    fetchMyChats(uid).catch(() => chatsList),
    fetchAnnouncements().catch(() => announcementsList),
    fetchRequests(uid, 'Incoming').catch(() => incomingRequestsList),
    fetchRequests(uid, 'Outgoing').catch(() => outgoingRequestsList),
    fetchMyInvitations(uid).catch(() => invitationsList),
  ]);

  publicProfiles = allProfiles;
  myPrivateAvatarUrl = myAvatarDataUrl;
  followingList = myFollowing;
  followersList = myFollowers;
  blocksList = myBlocks;
  chatsList = myChats;
  announcementsList = allAnnouncements;
  incomingRequestsList = inReqs;
  outgoingRequestsList = outReqs;
  invitationsList = myInvites;

  followerPostsCache = await fetchFollowerFeedPosts(uid, myFollowing).catch(() => followerPostsCache);
  rebuildMergedPosts();

  if (activeTab !== '') renderTopbar();
  syncTabBadges();
}

function isFollowingUid(targetUid: string): boolean {
  return followingList.some((f) => f.targetUid === targetUid);
}

function isBlockedUid(targetUid: string): boolean {
  return blocksList.some((b) => b.blockedUid === targetUid);
}

function toSuggestionProfile(p: PublicProfile): SuggestionProfileInput {
  return {
    uid: p.uid,
    name: p.name,
    username: p.username,
    bio: p.bio,
    category: p.category,
    availableToTalk: p.availableToTalk,
    updatedAtSeconds: p.updatedAt?.seconds,
  };
}

function renderPersonCardHtml(p: PublicProfile, suggestReason?: string): string {
  const active = isFollowingUid(p.uid);
  const isMe = p.uid === currentUser?.uid;
  return `
    <article class="person" data-profile-uid="${escapeHtml(p.uid)}">
      <div class="person-pic">${avatarHtml(p.name, getMemberPhotoUrl(p.uid, p.photoUrl))}</div>
      <div class="person-name">
        ${escapeHtml(p.name)}
        ${p.verified ? '<span class="verified">✓</span>' : ''}
        <span class="handle-short">@${escapeHtml(p.username)}</span>
      </div>
      <div class="bio-short">${escapeHtml(p.bio || p.category || 'Bitacorner member')}</div>
      ${suggestReason ? `<div class="person-suggest-reason">${escapeHtml(suggestReason)}</div>` : ''}
      <div class="person-actions">
        <span class="price">${escapeHtml(p.priceLabel || 'Free')}</span>
        ${
          isMe
            ? '<span class="price">You</span>'
            : `<button class="follow ${active ? 'active' : ''}" data-follow-uid="${escapeHtml(p.uid)}">${active ? 'Following' : 'Follow'}</button>`
        }
      </div>
      <div class="activity">${renderPresenceHtml(p)}</div>
    </article>`;
}

function bindPersonCardEvents(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>('[data-profile-uid]').forEach((card) => {
    card.addEventListener('click', () => {
      const uid = card.dataset.profileUid;
      if (uid) openPersonModal(uid);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-follow-uid]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!currentUser || !publicProfile) {
        requireSignedInModal('follow people');
        return;
      }
      const targetUid = btn.dataset.followUid;
      const target = publicProfiles.find((x) => x.uid === targetUid);
      if (!target) return;
      const wasFollowing = isFollowingUid(target.uid);
      btn.disabled = true;
      try {
        const nowFollowing = await toggleFollowUser(publicProfile, target, wasFollowing);
        followingList = await fetchMyFollowing(currentUser.uid);
        renderSearch(searchInputEl.value);
        toast(nowFollowing ? `Following @${target.username}` : `Unfollowed @${target.username}`);
      } finally {
        btn.disabled = false;
      }
    });
  });
}

function openPersonModal(uid: string): void {
  const p = publicProfiles.find((x) => x.uid === uid);
  if (!p) {
    toast('Member profile not found or hidden');
    return;
  }
  const active = isFollowingUid(p.uid);
  const blocked = isBlockedUid(p.uid);
  const isMe = p.uid === currentUser?.uid;
  const rating = getUserRatingStats(p.uid);
  const pendingOutgoing = outgoingRequestsList.find(
    (r) => r.recipientUid === p.uid && r.status === 'pending'
  );
  const pendingIncoming = incomingRequestsList.find(
    (r) => r.senderUid === p.uid && r.status === 'pending'
  );

  openModal(`
    <div class="avatar-large" style="margin:14px auto">${avatarHtml(p.name, getMemberPhotoUrl(p.uid, p.photoUrl))}</div>
    <h2>${escapeHtml(p.name)} ${p.verified ? '<span class="verified">✓</span>' : ''}</h2>
    <div class="handle">@${escapeHtml(p.username)}${p.category ? ` · ${escapeHtml(p.category)}` : ''}</div>
    <div style="margin-top:8px">${renderPresenceHtml(p)}</div>
    <div style="margin-top:6px;font-size:12px;color:var(--muted)">★ <b>${escapeHtml(rating.avg)}</b> (${rating.count} ${rating.count === 1 ? 'rating' : 'ratings'})</div>
    <p>${escapeHtml(p.bio || 'No bio added yet.')}</p>
    <p><b>${escapeHtml(p.priceLabel || 'Free')}</b> · ${escapeHtml(p.tier)} member</p>
    ${
      isMe
        ? `<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
             <button class="btn primary" id="modal-edit-me">${escapeHtml(t('editProfile'))}</button>
             <button class="btn" id="modal-edit-my-photo">${escapeHtml(getMemberPhotoUrl(currentUser?.uid, publicProfile?.photoUrl) ? t('changePhoto') : t('addPhoto'))}</button>
             <button class="btn" id="modal-share-profile">Share Profile</button>
           </div>`
        : blocked
        ? `
          <p style="color:var(--danger);font-size:12px;margin:12px 0">You blocked this user. Unblock them to interact.</p>
          <button class="btn btn-danger-outline" id="modal-toggle-block">Unblock</button>
        `
        : `
          ${
            currentUser
              ? `<div class="person-modal-stars">
                  Rate @${escapeHtml(p.username)}:
                  <span style="display:inline-flex;gap:4px;margin-left:4px">
                    ${[1, 2, 3, 4, 5]
                      .map(
                        (star) =>
                          `<button type="button" data-rate-star="${star}" style="border:0;background:none;font-size:18px;cursor:pointer;padding:0 2px;color:${star <= rating.myScore ? '#f59e0b' : 'var(--line)'}" aria-label="Rate ${star} stars">★</button>`
                      )
                      .join('')}
                  </span>
                </div>`
              : ''
          }
          ${
            pendingOutgoing
              ? `<div class="person-modal-banner pending">Chat request pending</div>`
              : pendingIncoming
              ? `<div class="person-modal-banner incoming">@${escapeHtml(p.username)} sent you a chat request</div>`
              : `<div style="margin-top:8px">
                   <input id="modal-req-msg" maxlength="${REQUEST_MESSAGE_MAX}" placeholder="Write an intro message..." style="width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;background:var(--surface-soft);color:var(--ink);margin-bottom:10px">
                 </div>`
          }
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            ${
              pendingIncoming
                ? `<button class="btn primary" id="modal-accept-req">Accept Request</button>`
                : pendingOutgoing
                ? `<button class="btn btn-danger-outline" id="modal-cancel-req">Cancel Request</button>`
                : `<button class="btn primary" id="modal-send-req">Send Chat Request</button>`
            }
            <button class="btn" id="modal-voice-call">Voice Call</button>
            <button class="btn primary" id="modal-video-call">Video Call</button>
            <button class="btn" id="modal-direct-chat">Message</button>
            <button class="btn" id="modal-toggle-follow">${active ? 'Following' : 'Follow'}</button>
            <button class="btn" id="modal-share-profile">Share Profile</button>
            <button class="btn btn-danger-outline" id="modal-toggle-block">Block</button>
          </div>
          ${
            currentUser
              ? `<div class="person-modal-ws">
                   <button type="button" class="btn btn-compact" id="modal-ws-contact">+ Google Contact</button>
                   <button type="button" class="btn btn-compact" id="modal-ws-calendar">Calendar Meetup</button>
                   <button type="button" class="btn btn-compact" id="modal-ws-task">Follow-up Task</button>
                 </div>`
              : ''
          }
        `
    }
  `);

  document.getElementById('modal-edit-me')?.addEventListener('click', () => {
    closeModal();
    activeAccountSubtab = 'Settings';
    void showTab('Account');
  });
  document.getElementById('modal-edit-my-photo')?.addEventListener('click', () => {
    openProfilePhotoModal();
  });
  document.getElementById('modal-share-profile')?.addEventListener('click', () => {
    const profileUrl = buildDeepLinkUrl('u', p.username);
    void shareOrCopyDeepLink(
      profileUrl,
      `${p.name} on Bitacorner`,
      `Connect with ${p.name} (@${p.username}) on Bitacorner`
    );
  });

  document.querySelectorAll<HTMLButtonElement>('[data-rate-star]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!currentUser) {
        requireSignedInModal('rate members');
        return;
      }
      const score = Number(btn.dataset.rateStar || '0');
      if (score < 1 || score > 5) return;
      await setUserRating(currentUser.uid, p.uid, score);
      toast(`Rated @${p.username} ${score}/5 ★`);
      openPersonModal(p.uid);
    });
  });

  document.getElementById('modal-toggle-follow')?.addEventListener('click', async () => {
    if (!currentUser || !publicProfile) {
      requireSignedInModal('follow people');
      return;
    }
    await toggleFollowUser(publicProfile, p, active);
    followingList = await fetchMyFollowing(currentUser.uid);
    closeModal();
    renderSearch(searchInputEl.value);
    toast(active ? `Unfollowed @${p.username}` : `Following @${p.username}`);
  });

  document.getElementById('modal-toggle-block')?.addEventListener('click', async () => {
    if (!currentUser) {
      requireSignedInModal('block a user');
      return;
    }
    if (blocked) {
      await unblockUser(currentUser.uid, p.uid);
      toast(`Unblocked @${p.username}`);
    } else {
      await blockUser(currentUser.uid, p);
      if (active && publicProfile) {
        await toggleFollowUser(publicProfile, p, true);
      }
      toast(`Blocked @${p.username}`);
    }
    blocksList = await fetchMyBlocks(currentUser.uid);
    followingList = await fetchMyFollowing(currentUser.uid);
    closeModal();
    renderSearch(searchInputEl.value);
  });

  document.getElementById('modal-send-req')?.addEventListener('click', async () => {
    if (!currentUser || !publicProfile) {
      requireSignedInModal('send a chat request');
      return;
    }
    const msgInput = document.getElementById('modal-req-msg') as HTMLInputElement | null;
    await sendChatRequest(publicProfile, p, msgInput?.value ?? '');
    closeModal();
    toast(`Chat request sent to @${p.username}`);
  });

  document.getElementById('modal-cancel-req')?.addEventListener('click', async () => {
    if (!pendingOutgoing) return;
    await cancelChatRequest(pendingOutgoing.id);
    closeModal();
    toast('Outgoing request cancelled');
  });

  document.getElementById('modal-accept-req')?.addEventListener('click', async () => {
    if (!pendingIncoming || !publicProfile || !currentUser) return;
    const chatId = await respondToChatRequest(pendingIncoming, publicProfile, 'accepted');
    closeModal();
    toast('Chat request accepted');
    if (chatId) {
      chatsList = await fetchMyChats(currentUser.uid);
      activeChat = chatsList.find((c) => c.id === chatId) ?? null;
      await showTab('Chat');
    }
  });

  document.getElementById('modal-direct-chat')?.addEventListener('click', async () => {
    if (!currentUser || !publicProfile) {
      requireSignedInModal('start a conversation');
      return;
    }
    if (isBlockedUid(p.uid)) {
      toast('Unblock this user first');
      return;
    }
    const chatId = await startOrOpenDirectChat(publicProfile, p);
    chatsList = await fetchMyChats(currentUser.uid);
    const found = chatsList.find((c) => c.id === chatId) ?? null;
    closeModal();
    activeChat = found;
    await showTab('Chat');
  });

  document.getElementById('modal-voice-call')?.addEventListener('click', () => {
    if (!currentUser || !publicProfile) {
      requireSignedInModal('place voice calls');
      return;
    }
    if (isBlockedUid(p.uid)) {
      toast('Unblock this user first');
      return;
    }
    closeModal();
    void callManager.startOutgoingCall(p, 'audio');
  });

  document.getElementById('modal-video-call')?.addEventListener('click', () => {
    if (!currentUser || !publicProfile) {
      requireSignedInModal('place video calls');
      return;
    }
    if (isBlockedUid(p.uid)) {
      toast('Unblock this user first');
      return;
    }
    closeModal();
    void callManager.startOutgoingCall(p, 'video');
  });

  document.getElementById('modal-ws-contact')?.addEventListener('click', () => {
    ensureWorkspaceConnected(
      `Connect Google Workspace to save ${p.name} in your Google Contacts.`,
      () => {
        openWorkspaceConfirmModal({
          title: 'Save to Google Contacts?',
          message: `Add ${p.name} (@${p.username}) to your Google Contacts?`,
          confirmLabel: 'Save Contact',
          onConfirm: async () => {
            await createContact({ givenName: p.name });
            toast(`Saved ${p.name} to Google Contacts`);
          },
        });
      }
    );
  });

  document.getElementById('modal-ws-calendar')?.addEventListener('click', () => {
    ensureWorkspaceConnected(
      `Connect Google Workspace to schedule a Google Calendar meetup with ${p.name}.`,
      () => {
        const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
        start.setHours(10, 0, 0, 0);
        const end = new Date(start.getTime() + 60 * 60 * 1000);
        const pad = (n: number) => String(n).padStart(2, '0');
        const fmt = (d: Date) =>
          `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        openWorkspaceConfirmModal({
          title: 'Schedule Calendar Meetup?',
          message: `Create a 1-hour Google Calendar event "Bitacorner Meetup with ${p.name}" tomorrow at 10:00 AM?`,
          confirmLabel: 'Create Event',
          onConfirm: async () => {
            await createCalendarEvent({
              summary: `Bitacorner Meetup with ${p.name}`,
              description: `Scheduled with @${p.username} on Bitacorner`,
              startLocal: fmt(start),
              endLocal: fmt(end),
            });
            toast(`Meetup with ${p.name} added to Google Calendar`);
          },
        });
      }
    );
  });

  document.getElementById('modal-ws-task')?.addEventListener('click', () => {
    ensureWorkspaceConnected(
      `Connect Google Workspace to add a follow-up Google Task for ${p.name}.`,
      () => {
        openWorkspaceConfirmModal({
          title: 'Add Follow-up Task?',
          message: `Create a Google Task "Connect with ${p.name} (@${p.username})" in your default task list?`,
          confirmLabel: 'Add Task',
          onConfirm: async () => {
            const lists = await listTaskLists();
            if (!lists.length) {
              throw new Error('No Google Tasks list found.');
            }
            await createTask(lists[0].id, {
              title: `Connect with ${p.name} (@${p.username})`,
              notes: p.bio ? p.bio.slice(0, 200) : 'Bitacorner member follow-up',
            });
            toast('Follow-up task added to Google Tasks');
          },
        });
      }
    );
  });
}

function renderSearch(queryText = ''): void {
  const q = queryText.trim().toLowerCase();
  const followedSet = new Set(followingList.map((f) => f.targetUid));
  const visible = publicProfiles
    .filter((p) => !isBlockedUid(p.uid))
    .filter(
      (p) =>
        !q ||
        `${p.name} ${p.username} ${p.bio} ${p.category}`.toLowerCase().includes(q)
    );

  let html = '';
  if (!q && activeSearchFilterMode) {
    const subset =
      activeSearchFilterMode === 'following'
        ? visible.filter((p) => followedSet.has(p.uid))
        : activeSearchFilterMode === 'category'
        ? visible.filter((p) => p.category === activeCategoryFilter)
        : visible;
    const modeTitle =
      activeSearchFilterMode === 'following'
        ? 'Following Activity'
        : activeSearchFilterMode === 'category'
        ? activeCategoryFilter
        : 'All Members';
    const isMyCategory =
      activeSearchFilterMode === 'category' &&
      publicProfile?.category === activeCategoryFilter;
    html = `
      <div class="section-head">
        <h2>${escapeHtml(modeTitle)} (${subset.length})${isMyCategory ? ' · Yours' : ''}</h2>
        <button class="more" id="search-filter-back">← ${escapeHtml(t('allCategories'))}</button>
      </div>
      ${
        subset.length
          ? `<div class="members-grid">${subset.map((p) => renderPersonCardHtml(p)).join('')}</div>`
          : `<div class="empty"><h2>No members yet</h2><p>${activeSearchFilterMode === 'following' ? 'Follow members from Search to see them here.' : `No members in ${escapeHtml(modeTitle)} yet.`}</p></div>`
      }`;
  } else if (!q) {
    const displayName = privateProfile?.name || 'Your name';
    const displayUser = privateProfile?.username || 'username';
    const myCategory = publicProfile?.category || '';
    const displayBio =
      privateProfile?.bio ||
      (currentUser
        ? 'Add a bio in Account Settings'
        : 'Sign in with Google to customize your profile');

    html += `
      <button class="banner" id="search-banner">
        <span>${
          !currentUser
            ? 'Sign in with Google to unlock live profiles & chat.'
            : !myCategory
            ? `${escapeHtml(t('chooseCategoryTitle'))} — tap to choose where you belong`
            : `Connected (${escapeHtml(LANGUAGE_LABELS[resolveLanguage()])}) · Manage Profile & Settings`
        }</span>
        <span>›</span>
      </button>
      <section class="member">
        <div class="notice">${
          currentUser
            ? `Signed in as <b>${escapeHtml(privateProfile?.tier || 'Basic')}</b> · <b>${escapeHtml(privateProfile?.email || currentUser.email || '')}</b>`
            : 'You’re browsing as a <b>Guest</b>. Sign in with Google to save your profile and chat.'
        }</div>
        <div class="profile-row">
          ${
            currentUser
              ? `<button type="button" id="member-avatar-btn" class="avatar-btn" aria-label="${escapeHtml(t('profilePhoto'))}"><div class="avatar-large">${avatarHtml(displayName, getMemberPhotoUrl(currentUser.uid, publicProfile?.photoUrl))}</div></button>`
              : `<div class="avatar-large">${avatarHtml(null)}</div>`
          }
          <div>
            <div class="user-title">${escapeHtml(displayName)}</div>
            <div class="handle">@${escapeHtml(displayUser)}${myCategory ? ` · ${escapeHtml(myCategory)}` : ''}</div>
            ${currentUser ? `<div style="margin-top:4px">${renderPresenceHtml(publicProfile)}</div>` : ''}
            <div class="bio">${escapeHtml(displayBio)}</div>
          </div>
        </div>
        <div class="member-actions">
          ${
            currentUser
              ? `<button class="btn" id="member-edit-btn">${escapeHtml(t('editProfile'))}</button>
                 <button class="btn primary" id="member-post-btn">${escapeHtml(t('sharePost'))}</button>
                 <button class="btn" id="member-category-btn">${myCategory ? escapeHtml(myCategory) : escapeHtml(t('primaryCategory'))}</button>
                 <button class="btn" id="member-status-toggle">${publicProfile?.availableToTalk ? escapeHtml(t('awayStatus')) : escapeHtml(t('availableStatus'))}</button>
                 <button class="btn" id="member-workspace-btn">Workspace</button>
                 <button class="btn" id="member-maps-btn">Map</button>`
              : `<button class="btn primary" id="member-signin-btn">${escapeHtml(t('signInGoogle'))}</button>
                 <button class="btn" id="member-edit-btn">${escapeHtml(t('tabAccount'))}</button>
                 <button class="btn" id="member-maps-btn">Map</button>`
          }
        </div>
      </section>
      <div class="ws-tabs-bar" aria-label="Google Workspace and Maps shortcuts" style="margin:0 0 12px;padding:2px 0 6px;border-bottom:0">
        <button type="button" class="ws-service-btn" data-quick-ws="Tasks">Tasks</button>
        <button type="button" class="ws-service-btn" data-quick-ws="Calendar">Calendar</button>
        <button type="button" class="ws-service-btn" data-quick-ws="Sheets">Sheets</button>
        <button type="button" class="ws-service-btn" data-quick-ws="Docs">Docs</button>
        <button type="button" class="ws-service-btn" data-quick-ws="Meet">Meet</button>
        <button type="button" class="ws-service-btn" data-quick-ws="Gmail">Gmail</button>
        <button type="button" class="ws-service-btn" id="quick-maps-shortcut">Meetup Map</button>
        <button type="button" class="ws-service-btn" id="quick-instant-meet-shortcut">Instant Meet</button>
      </div>
      <div class="shareline">
        <button type="button" id="search-invite-friends-btn" style="border:0;background:none;padding:0;font:inherit;font-weight:750;color:#327be8;cursor:pointer">${escapeHtml(t('inviteViaLink'))}</button>
        <span class="shareicons">
          <button data-share="Copy link" title="${escapeHtml(t('copyLink'))}" aria-label="${escapeHtml(t('copyLink'))}"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg></button>
          <button data-share="Copy link" title="${escapeHtml(t('shareLink'))}" aria-label="${escapeHtml(t('shareLink'))}"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="m15.41 6.51-6.82 3.98"/></svg></button>
          <button data-share="Copy link" title="${escapeHtml(t('inviteFriends'))}" aria-label="${escapeHtml(t('inviteFriends'))}"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg></button>
          <button data-share="Copy link" title="${escapeHtml(t('shareLink'))}" aria-label="${escapeHtml(t('shareLink'))}"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/></svg></button>
        </span>
      </div>
      <div class="mobile-corner-bar" aria-label="Interactive tools">
        <button type="button" class="btn" data-open-corner-sketch>Quick Sketch Pad</button>
        <button type="button" class="btn" data-surprise-spark-room>Meetup Spark</button>
        <button type="button" class="btn mobile-corner-primary" data-open-skill-creator>Skill Creator</button>
      </div>`;

    if (!currentUser) {
      html += `
        <div class="empty">
          <div class="empty-icon"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></div>
          <h2>Sign in to discover people</h2>
          <p>Live directory profiles appear once you sign in with Google.</p>
        </div>`;
    } else if (!visible.length) {
      html += `
        <div class="empty">
          <div class="empty-icon"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></div>
          <h2>No public profiles yet</h2>
          <p>Your profile is live. Other members who sign in will appear here.</p>
        </div>`;
    } else {
      const selectableCats = CATEGORIES.filter((c) => c !== 'Following Activity');
      const chipCats = selectableCats.filter((cat) => visible.some((p) => p.category === cat)).slice(0, 6);
      html += `
        <div class="cat-quick-bar" role="region" aria-label="Quick category filters">
          <button type="button" class="cat-chip-btn ${!activeSearchFilterMode ? 'active' : ''}" data-chip-filter="">All (${visible.length})</button>
          <button type="button" class="cat-chip-btn ${activeSearchFilterMode === 'following' ? 'active' : ''}" data-chip-filter="__FOLLOWING__">Following</button>
          ${chipCats
            .map(
              (cat) =>
                `<button type="button" class="cat-chip-btn ${activeSearchFilterMode === 'category' && activeCategoryFilter === cat ? 'active' : ''}" data-chip-filter="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
            )
            .join('')}
        </div>
        <div class="cat-filter-bar">
          <select id="search-cat-select" aria-label="${escapeHtml(t('primaryCategory'))}">
            <option value="">${escapeHtml(t('allCategories'))}</option>
            ${
              myCategory
                ? `<option value="${escapeHtml(myCategory)}">${escapeHtml(t('yourCategoryTitle'))}: ${escapeHtml(myCategory)}</option>`
                : ''
            }
            ${selectableCats
              .filter((c) => c !== myCategory)
              .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
              .join('')}
          </select>
        </div>`;

      const suggestedPeople = buildSuggestedPeople({
        self: publicProfile ? toSuggestionProfile(publicProfile) : null,
        candidates: visible.map(toSuggestionProfile),
        followingUids: followedSet,
        blockedUids: new Set(blocksList.map((b) => b.blockedUid)),
        limit: 6,
      });
      if (suggestedPeople.length) {
        html += `<section class="section"><div class="section-head"><h2>Suggested for You</h2></div><div class="horizontal">${suggestedPeople
          .map((m) => {
            const prof = visible.find((v) => v.uid === m.profile.uid);
            return prof ? renderPersonCardHtml(prof, m.reason) : '';
          })
          .join('')}</div></section>`;
      }

      if (myCategory) {
        const myCatList = visible.filter((p) => p.category === myCategory);
        if (myCatList.length) {
          html += `<section class="section"><div class="section-head"><h2>${escapeHtml(t('yourCategoryTitle'))} · ${escapeHtml(myCategory)}</h2><button class="more" data-cat="${escapeHtml(myCategory)}">More ›</button></div><div class="horizontal">${myCatList.slice(0, 5).map((p) => renderPersonCardHtml(p)).join('')}</div></section>`;
        }
      }

      const activeMembers = visible
        .filter((p) => p.uid !== currentUser?.uid && p.availableToTalk)
        .sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
      if (activeMembers.length) {
        html += `<section class="section"><div class="section-head"><h2>${escapeHtml(t('activeMembersTitle'))}</h2></div><div class="horizontal">${activeMembers.slice(0, 8).map((p) => renderPersonCardHtml(p)).join('')}</div></section>`;
      }

      const followedProfiles = visible.filter((p) => followedSet.has(p.uid));
      if (followedProfiles.length) {
        html += `<section class="section"><div class="section-head"><h2>Following Activity</h2><button class="more" data-cat="Following Activity">More ›</button></div><div class="horizontal">${followedProfiles.slice(0, 5).map((p) => renderPersonCardHtml(p)).join('')}</div></section>`;
      }

      CATEGORIES.filter((c) => c !== 'Following Activity' && c !== myCategory).forEach((cat) => {
        const list = visible.filter((p) => p.category === cat);
        if (!list.length) return;
        html += `<section class="section"><div class="section-head"><h2>${escapeHtml(cat)}</h2><button class="more" data-cat="${escapeHtml(cat)}">More ›</button></div><div class="horizontal">${list.slice(0, 5).map((p) => renderPersonCardHtml(p)).join('')}</div></section>`;
      });

      html += `<section class="section"><div class="section-head"><h2>All Members (${visible.length})</h2>${visible.length > 10 ? '<button class="more" data-cat="__ALL__">More ›</button>' : ''}</div><div class="horizontal">${visible.slice(0, 10).map((p) => renderPersonCardHtml(p)).join('')}</div></section>`;
    }
  } else {
    html = `<div class="section-head"><h2>${visible.length} ${visible.length === 1 ? 'person' : 'people'} found</h2></div>`;
    if (visible.length) {
      html += `<div class="members-grid">${visible.map((p) => renderPersonCardHtml(p)).join('')}</div>`;
    } else {
      html += `<div class="empty"><div class="empty-icon"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></div><h2>No people found</h2><p>Try searching another name, username or topic.</p></div>`;
    }
  }

  const prevHorizontalScroll = Array.from(
    contentEl.querySelectorAll<HTMLElement>('.horizontal')
  ).map((el) => el.scrollLeft);
  const prevScrollY = window.scrollY;

  contentEl.innerHTML = html;
  contentEl.querySelectorAll<HTMLElement>('.horizontal').forEach((el, idx) => {
    if (prevHorizontalScroll[idx] !== undefined) {
      el.scrollLeft = prevHorizontalScroll[idx];
    }
  });
  if (prevScrollY > 0 && activeTab === 'Search') {
    window.scrollTo(0, prevScrollY);
  }
  bindPersonCardEvents(contentEl);

  document.getElementById('search-filter-back')?.addEventListener('click', () => {
    activeSearchFilterMode = '';
    activeCategoryFilter = '';
    renderSearch(searchInputEl.value);
  });

  document.getElementById('search-banner')?.addEventListener('click', () => {
    if (!currentUser) {
      void handleGoogleLogin();
    } else if (!publicProfile?.category) {
      openPrimaryCategoryOnboardingModal(true);
    } else {
      activeAccountSubtab = 'Settings';
      void showTab('Account');
    }
  });
  document.getElementById('member-avatar-btn')?.addEventListener('click', () => {
    openProfilePhotoModal();
  });
  document.getElementById('member-category-btn')?.addEventListener('click', () => {
    openPrimaryCategoryOnboardingModal(false);
  });
  contentEl.querySelectorAll<HTMLButtonElement>('[data-chip-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.chipFilter ?? '';
      if (!val) {
        activeSearchFilterMode = '';
        activeCategoryFilter = '';
      } else if (val === '__FOLLOWING__') {
        activeSearchFilterMode = 'following';
        activeCategoryFilter = '';
      } else {
        activeSearchFilterMode = 'category';
        activeCategoryFilter = val;
      }
      searchInputEl.value = '';
      renderSearch('');
    });
  });

  document.getElementById('search-cat-select')?.addEventListener('change', (e) => {
    const val = (e.target as HTMLSelectElement).value;
    if (val) {
      activeSearchFilterMode = 'category';
      activeCategoryFilter = val;
      searchInputEl.value = '';
    } else {
      activeSearchFilterMode = '';
      activeCategoryFilter = '';
    }
    renderSearch('');
  });
  document.getElementById('member-signin-btn')?.addEventListener('click', () => {
    void handleGoogleLogin();
  });
  document.getElementById('member-edit-btn')?.addEventListener('click', () => {
    if (!currentUser) {
      requireSignedInModal('edit your profile');
      return;
    }
    activeAccountSubtab = 'Settings';
    void showTab('Account');
  });
  document.getElementById('member-post-btn')?.addEventListener('click', () => {
    void showTab('Timeline');
  });
  document.getElementById('member-status-toggle')?.addEventListener('click', async () => {
    if (!currentUser || !publicProfile || !privateProfile) return;
    const next = !publicProfile.availableToTalk;
    await updateMyProfiles(currentUser.uid, { availableToTalk: next });
    privateProfile = { ...privateProfile, availableToTalk: next };
    publicProfile = {
      ...publicProfile,
      availableToTalk: next,
      updatedAt: { seconds: Math.floor(Date.now() / 1000) },
    };
    renderSearch(searchInputEl.value);
    toast(next ? t('availableStatus') : t('awayStatus'));
  });
  document.getElementById('search-invite-friends-btn')?.addEventListener('click', () => {
    openInviteFriendsModal();
  });
  document.getElementById('member-workspace-btn')?.addEventListener('click', () => {
    activeAccountSubtab = 'Workspace';
    void showTab('Account');
  });
  document.getElementById('member-maps-btn')?.addEventListener('click', () => {
    activeAccountSubtab = 'Maps';
    void showTab('Account');
  });
  contentEl.querySelectorAll<HTMLButtonElement>('[data-quick-ws]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!currentUser) {
        requireSignedInModal('use Google Workspace integrations');
        return;
      }
      const tab = (btn.dataset.quickWs || 'Tasks') as WorkspaceServiceTab;
      setActiveWorkspaceTab(tab);
      activeAccountSubtab = 'Workspace';
      void showTab('Account');
    });
  });
  document.getElementById('quick-maps-shortcut')?.addEventListener('click', () => {
    activeAccountSubtab = 'Maps';
    void showTab('Account');
  });
  document.getElementById('quick-instant-meet-shortcut')?.addEventListener('click', () => {
    openInstantMeetingModal();
  });
  contentEl.querySelectorAll<HTMLButtonElement>('[data-share]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (currentUser && publicProfile) {
        const personalUrl = buildInviteUrl(getPersonalInviteId(currentUser.uid));
        void ensurePersonalInvitation(publicProfile).catch(() => undefined);
        void copyOrShareInviteLink(personalUrl, publicProfile.name, true);
        return;
      }
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        void navigator
          .share({
            title: 'Bitacorner',
            text: 'Meet people who know on Bitacorner',
            url: window.location.href,
          })
          .catch(() =>
            copyTextUniversal(window.location.href).then((ok) =>
              toast(ok ? 'App link copied' : `Share link ready: ${window.location.hostname}`)
            )
          );
        return;
      }
      void copyTextUniversal(window.location.href).then((ok) =>
        toast(ok ? 'App link copied' : `Share link ready: ${window.location.hostname}`)
      );
    });
  });
  contentEl.querySelectorAll<HTMLButtonElement>('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.cat ?? '';
      if (cat === 'Following Activity') {
        activeSearchFilterMode = 'following';
        activeCategoryFilter = '';
        searchInputEl.value = '';
      } else if (cat === '__ALL__') {
        activeSearchFilterMode = 'all';
        activeCategoryFilter = '';
        searchInputEl.value = '';
      } else {
        activeSearchFilterMode = 'category';
        activeCategoryFilter = cat;
        searchInputEl.value = '';
      }
      renderSearch('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

async function ensurePostEngagementsLoaded(posts: PostRecord[]): Promise<void> {
  if (!currentUser) return;
  const toLoad = posts
    .filter((p) => !postEngagementRequested.has(p.id))
    .slice(0, 10);
  if (!toLoad.length) return;
  toLoad.forEach((p) => postEngagementRequested.add(p.id));
  await Promise.all(
    toLoad.map(async (p) => {
      try {
        const res = await fetchPostEngagement(p.id);
        postEngagementMap.set(p.id, {
          likeUids: res.likes.map((l) => l.uid),
          commentsCount: res.commentsCount,
        });
      } catch {
        postEngagementRequested.delete(p.id);
      }
    })
  );
  if (activeTab === 'Timeline') {
    renderTimelineListOnly(searchInputEl.value);
  } else if (activeTab === 'Account' && activeAccountSubtab === 'Profile') {
    renderProfilePostsOnly();
  }
}

async function ensureMeetupRsvpsLoaded(meetups: MeetupRecord[]): Promise<void> {
  if (!currentUser) return;
  const toLoad = meetups
    .filter((m) => !meetupRsvpsRequested.has(m.id))
    .slice(0, 10);
  if (!toLoad.length) return;
  toLoad.forEach((m) => meetupRsvpsRequested.add(m.id));
  await Promise.all(
    toLoad.map(async (m) => {
      try {
        const rsvps = await fetchMeetupRsvps(m.id);
        meetupRsvpsMap.set(m.id, rsvps);
      } catch {
        meetupRsvpsRequested.delete(m.id);
      }
    })
  );
  if (activeTab === 'Timeline') {
    renderTimelineListOnly(searchInputEl.value);
  }
}

function renderPostCardHtml(post: PostRecord, highlightNew = false): string {
  const isMine = post.authorUid === currentUser?.uid;
  const authorProf =
    publicProfiles.find((p) => p.uid === post.authorUid) ??
    (isMine ? publicProfile : null);
  const badge = post.visibility === 'followers' ? ' · Followers only' : '';
  const isNewPost =
    highlightNew &&
    !isMine &&
    (post.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER) > timelineVisitPrevSec;
  const hasVideo = isValidVideoStreamUrl(post.videoUrl);
  const hasImage = !hasVideo && isValidMediaImageUrl(post.imageDataUrl);
  const durationLabel =
    typeof post.videoDurationSec === 'number' && post.videoDurationSec > 0
      ? formatVideoDuration(post.videoDurationSec)
      : '';
  const sizeLabel =
    typeof post.videoSize === 'number' && post.videoSize > 0
      ? formatBytesHuman(post.videoSize)
      : '';
  const metaParts = [durationLabel, sizeLabel].filter(Boolean).join(' · ');
  const eng = postEngagementMap.get(post.id);
  const likeCount = eng?.likeUids.length ?? 0;
  const likedByMe = Boolean(currentUser && eng?.likeUids.includes(currentUser.uid));
  const commentsCount = eng?.commentsCount ?? 0;

  return `
    <article class="post-card ${isNewPost ? 'is-new' : ''}" data-post-card="${escapeHtml(post.id)}">
      <div style="display:flex;justify-content:space-between;align-items:center;color:#26312b;font-size:13px">
        <button type="button" data-post-author="${escapeHtml(post.authorUid)}" style="border:0;background:none;padding:0;font:inherit;color:inherit;cursor:pointer;text-align:left;display:inline-flex;align-items:center;gap:8px"><span class="avatar-inline">${avatarHtml(post.authorName, getMemberPhotoUrl(post.authorUid, authorProf?.photoUrl))}</span><span><b>${escapeHtml(post.authorName)}</b> <span class="handle-short">@${escapeHtml(post.authorUsername)}${badge}</span></span></button>
        <span style="display:flex;align-items:center;gap:8px">
          ${isNewPost ? '<span class="chat-unread-badge" style="height:18px;font-size:10px;padding:0 7px">New</span>' : ''}
          ${isMine ? `<button class="more" data-edit-post="${escapeHtml(post.id)}" style="font-size:12px">Edit</button><button class="more" data-delete-post="${escapeHtml(post.id)}" style="color:#c93b3b;font-size:12px">Delete</button>` : ''}
        </span>
      </div>
      ${post.text ? `<p style="margin:12px 0;font-size:14px;white-space:pre-wrap">${escapeHtml(post.text)}</p>` : ''}
      ${
        hasVideo && post.videoUrl
          ? (() => {
              const resolvedStreamUrl = resolveVideoStreamUrl(post.videoUrl, post.videoDriveFileId);
              const serverVideoId = extractServerVideoId(post.videoUrl) ?? '';
              const posterAttr = isValidMediaImageUrl(post.videoPosterDataUrl)
                ? ` poster="${escapeHtml(post.videoPosterDataUrl)}"`
                : '';
              return `<div class="video-post-frame" data-video-frame data-video-post-id="${escapeHtml(post.id)}" data-video-url="${escapeHtml(resolvedStreamUrl)}" data-video-id="${escapeHtml(serverVideoId)}" data-video-drive-id="${escapeHtml(post.videoDriveFileId || '')}">
               <video class="video-post-player" controls muted playsinline webkit-playsinline x5-playsinline="true" x5-video-player-type="h5" preload="metadata"${posterAttr} src="${escapeHtml(resolvedStreamUrl)}"></video>
               <button type="button" class="video-mute-btn" data-video-mute aria-label="Unmute video" aria-pressed="true" title="Sound off — tap to unmute">🔇</button>
               <span class="video-heart-burst" aria-hidden="true">♥</span>
               <div class="video-status-banner" hidden></div>
             </div>
             ${metaParts ? `<div class="video-meta-row"><span>${escapeHtml(metaParts)}</span></div>` : ''}`;
            })()
          : ''
      }
      ${
        hasImage && post.imageDataUrl
          ? `<div class="post-image-frame">
               <img src="${escapeHtml(post.imageDataUrl)}" alt="Post photo" loading="lazy" data-lightbox-img="${escapeHtml(post.imageDataUrl)}" data-lightbox-caption="${escapeHtml(post.authorName)} (@${escapeHtml(post.authorUsername)})">
             </div>`
          : ''
      }
      <div style="display:flex;justify-content:space-between;align-items:center;color:#7b8780;font-size:11px;margin-top:8px">
        <span>${escapeHtml(formatTime(post.createdAt))}</span>
      </div>
      <div class="post-actions-bar">
        <button type="button" class="post-action-btn ${likedByMe ? 'liked' : ''}" data-like-post="${escapeHtml(post.id)}" aria-label="Like post">${likedByMe ? '♥' : '♡'} <span>${likeCount}</span></button>
        <button type="button" class="post-action-btn" data-comment-post="${escapeHtml(post.id)}" aria-label="Comments">💬 <span>${commentsCount}</span></button>
        <button type="button" class="post-action-btn" data-share-post="${escapeHtml(post.id)}" aria-label="Share post">Share</button>
        ${currentUser ? `<button type="button" class="post-action-btn" data-save-post-task="${escapeHtml(post.id)}" style="margin-left:auto">+ Save to Tasks</button>` : ''}
      </div>
    </article>`;
}

function getPostsListSignature(posts: PostRecord[], extraKey = ''): string {
  const rows = posts.map((p) => {
    const authorProf =
      publicProfiles.find((x) => x.uid === p.authorUid) ??
      (p.authorUid === currentUser?.uid ? publicProfile : null);
    const photo = getMemberPhotoUrl(p.authorUid, authorProf?.photoUrl);
    const eng = postEngagementMap.get(p.id);
    const likedFlag = currentUser && eng?.likeUids.includes(currentUser.uid) ? 1 : 0;
    return `${p.id}|${p.text}|${p.visibility}|${p.videoUrl ?? ''}|${p.videoDriveFileId ?? ''}|${p.videoPosterDataUrl ? 1 : 0}|${p.imageDataUrl ? p.imageDataUrl.length : 0}|${p.updatedAt?.seconds ?? ''}|${photo}|${eng?.likeUids.length ?? -1}:${likedFlag}:${eng?.commentsCount ?? -1}`;
  });
  return `${currentUser?.uid ?? ''}|${extraKey}|${rows.join(';;')}`;
}

function hasActiveVideoPlayback(container: HTMLElement): boolean {
  const videos = container.querySelectorAll<HTMLVideoElement>('video');
  return shouldPreserveVideoPlayback(
    Array.from(videos).map((v) => ({
      paused: v.paused,
      ended: v.ended,
      currentTime: v.currentTime,
      readyState: v.readyState,
      engaged: v.dataset.videoEngaged === '1',
    }))
  );
}

function openEditPostModal(post: PostRecord): void {
  if (!publicProfile) return;
  const hasVideo = isValidVideoStreamUrl(post.videoUrl);
  const hasImage = !hasVideo && isValidMediaImageUrl(post.imageDataUrl);
  openModal(`
    <h2>Edit Post</h2>
    <form id="edit-post-form" style="text-align:left;margin-top:14px">
      <textarea id="edit-post-text" maxlength="${POST_MAX}" rows="4" placeholder="${hasVideo || hasImage ? 'Optional caption...' : ''}" style="width:100%;border:1px solid #d8dedb;border-radius:10px;padding:10px;font:inherit;margin-bottom:10px">${escapeHtml(post.text)}</textarea>
      <select id="edit-post-vis" style="width:100%;border:1px solid #d8dedb;border-radius:10px;padding:8px 10px;font:inherit;margin-bottom:14px">
        <option value="public" ${post.visibility === 'public' ? 'selected' : ''}>${escapeHtml(t('publicOpt'))}</option>
        <option value="followers" ${post.visibility === 'followers' ? 'selected' : ''}>${escapeHtml(t('followersOpt'))}</option>
      </select>
      <button class="btn primary" type="submit" style="width:100%">Save changes</button>
    </form>
  `);
  document.getElementById('edit-post-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!publicProfile) return;
    const textEl = document.getElementById('edit-post-text') as HTMLTextAreaElement;
    const visEl = document.getElementById('edit-post-vis') as HTMLSelectElement;
    const clean = textEl.value.trim();
    if (!clean && !hasVideo && !hasImage) {
      toast('Post cannot be empty');
      return;
    }
    const vis = visEl.value === 'followers' ? 'followers' : 'public';
    await updatePost(post.id, publicProfile, clean, vis, post);
    closeModal();
    toast('Post updated');
  });
}

function openPostCommentsModal(post: PostRecord): void {
  if (!currentUser || !publicProfile) {
    requireSignedInModal('view and reply to comments');
    return;
  }
  if (activeCommentsUnsub) {
    activeCommentsUnsub();
    activeCommentsUnsub = null;
  }
  openModal(`
    <h2 style="text-align:left">Comments</h2>
    <div style="text-align:left;font-size:12px;color:#66746c;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(post.authorName)}: ${escapeHtml(post.text || 'Media post')}</div>
    <div id="post-comments-list" class="comments-list">
      <div class="empty" style="padding:18px"><p>Loading comments...</p></div>
    </div>
    <form id="post-comment-form" class="comment-form">
      <input id="post-comment-input" maxlength="${COMMENT_MAX}" placeholder="Write a comment..." autocomplete="off">
      <button type="submit" class="btn primary" style="padding:9px 14px;flex:none">Post</button>
    </form>
  `);

  const listEl = document.getElementById('post-comments-list');
  activeCommentsUnsub = subscribePostComments(
    post.id,
    (comments: PostCommentRecord[]) => {
      const existingEng = postEngagementMap.get(post.id);
      postEngagementMap.set(post.id, {
        likeUids: existingEng?.likeUids ?? [],
        commentsCount: comments.length,
      });
      if (activeTab === 'Timeline') {
        renderTimelineListOnly(searchInputEl.value);
      } else if (activeTab === 'Account' && activeAccountSubtab === 'Profile') {
        renderProfilePostsOnly();
      }
      if (!listEl) return;
      if (!comments.length) {
        listEl.innerHTML = '<div class="empty" style="padding:18px"><p>No comments yet. Start the conversation!</p></div>';
        return;
      }
      listEl.innerHTML = comments
        .filter((c) => !isBlockedUid(c.authorUid))
        .map((c) => {
          const isMine = c.authorUid === currentUser?.uid;
          return `
            <div class="comment-item">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <b style="font-size:12px">${escapeHtml(c.authorName)} <span class="handle-short">@${escapeHtml(c.authorUsername)}</span></b>
                <span style="display:flex;align-items:center;gap:8px">
                  <span style="font-size:11px;color:#7a8780">${escapeHtml(formatTime(c.createdAt))}</span>
                  ${isMine ? `<button type="button" class="more" data-delete-comment="${escapeHtml(c.id)}" style="color:#c93b3b;font-size:11px">Delete</button>` : ''}
                </span>
              </div>
              <div style="font-size:13px;color:#222c27;margin-top:4px;white-space:pre-wrap">${escapeHtml(c.text)}</div>
            </div>`;
        })
        .join('');

      listEl.querySelectorAll<HTMLButtonElement>('[data-delete-comment]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const commentId = btn.dataset.deleteComment;
          if (!commentId) return;
          btn.disabled = true;
          try {
            await deletePostComment(post.id, commentId);
            toast('Comment deleted');
          } catch (err) {
            btn.disabled = false;
            toast(err instanceof Error ? err.message : 'Unable to delete comment');
          }
        });
      });
    },
    () => {
      if (listEl) {
        listEl.innerHTML = '<div class="empty" style="padding:18px"><p>Could not load comments.</p></div>';
      }
    }
  );

  document.getElementById('post-comment-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!publicProfile) return;
    const input = document.getElementById('post-comment-input') as HTMLInputElement | null;
    const btn = document.querySelector<HTMLButtonElement>('#post-comment-form button[type="submit"]');
    const text = input?.value.trim() ?? '';
    if (!text) return;
    if (btn) btn.disabled = true;
    try {
      await addPostComment(post, publicProfile, text);
      if (input) input.value = '';
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not add comment');
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

function bindPostCardActions(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>('[data-post-author]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const authorUid = btn.dataset.postAuthor;
      if (authorUid) openPersonModal(authorUid);
    });
  });
  container.querySelectorAll<HTMLElement>('[data-lightbox-img]').forEach((img) => {
    img.addEventListener('click', () => {
      const src = img.dataset.lightboxImg;
      if (src) openImageLightboxModal(src, img.dataset.lightboxCaption || 'Shared Photo');
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-like-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!currentUser || !publicProfile) {
        requireSignedInModal('like Timeline posts');
        return;
      }
      const id = btn.dataset.likePost;
      const post = postsList.find((p) => p.id === id);
      if (!post) return;
      const cur = postEngagementMap.get(post.id) ?? { likeUids: [], commentsCount: 0 };
      const currentlyLiked = cur.likeUids.includes(currentUser.uid);
      const nextLikeUids = currentlyLiked
        ? cur.likeUids.filter((u) => u !== currentUser?.uid)
        : [...cur.likeUids, currentUser.uid];
      postEngagementMap.set(post.id, { ...cur, likeUids: nextLikeUids });
      if (activeTab === 'Timeline') renderTimelineListOnly(searchInputEl.value);
      else if (activeTab === 'Account' && activeAccountSubtab === 'Profile') renderProfilePostsOnly();
      try {
        await togglePostLike(post, publicProfile, currentlyLiked);
      } catch (err) {
        postEngagementMap.set(post.id, cur);
        if (activeTab === 'Timeline') renderTimelineListOnly(searchInputEl.value);
        else if (activeTab === 'Account' && activeAccountSubtab === 'Profile') renderProfilePostsOnly();
        toast(err instanceof Error ? err.message : 'Could not update like');
      }
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-comment-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.commentPost;
      const post = postsList.find((p) => p.id === id);
      if (post) openPostCommentsModal(post);
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-edit-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.editPost;
      const post = postsList.find((p) => p.id === id);
      if (post) openEditPostModal(post);
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-delete-post]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.deletePost;
      if (!id || btn.disabled) return;
      const post = postsList.find((p) => p.id === id);
      if (post && currentUser && post.authorUid !== currentUser.uid) {
        toast('You can only delete your own posts.');
        return;
      }
      const serverVideoId = extractServerVideoId(post?.videoUrl);
      btn.disabled = true;
      btn.textContent = 'Deleting...';
      try {
        await deletePost(id, currentUser?.uid);
        publicPostsCache = publicPostsCache.filter((p) => p.id !== id);
        myPostsCache = myPostsCache.filter((p) => p.id !== id);
        followerPostsCache = followerPostsCache.filter((p) => p.id !== id);
        rebuildMergedPosts();
        if (activeTab === 'Timeline') {
          renderTimelineListOnly(searchInputEl.value);
        } else if (activeTab === 'Account' && activeAccountSubtab === 'Profile') {
          renderProfilePostsOnly();
        }
        if (serverVideoId) {
          void deleteServerVideoById(serverVideoId);
        }
        toast('Post deleted');
      } catch {
        btn.disabled = false;
        btn.textContent = 'Delete';
        toast('Could not delete post right now. Please try again.');
      }
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-share-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.sharePost;
      const post = postsList.find((p) => p.id === id);
      if (!post) return;
      const postUrl = buildDeepLinkUrl('post', post.id);
      const snippet = (post.text || `Post by @${post.authorUsername}`).slice(0, 110);
      void shareOrCopyDeepLink(
        postUrl,
        `${post.authorName} on Bitacorner`,
        `${snippet} — @${post.authorUsername} on Bitacorner`
      );
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-save-post-task]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.savePostTask;
      const post = postsList.find((p) => p.id === id);
      if (!post) return;
      const taskTitle = (post.text || `Post by @${post.authorUsername}`).slice(0, 120);
      ensureWorkspaceConnected(
        'Connect Google Workspace to save Timeline posts to Google Tasks.',
        () => {
          openWorkspaceConfirmModal({
            title: 'Save Post to Google Tasks?',
            message: `Save "${taskTitle}" to your default Google Tasks list?`,
            confirmLabel: 'Save Task',
            onConfirm: async () => {
              const lists = await listTaskLists();
              if (!lists.length) {
                throw new Error('No Google Tasks list found.');
              }
              await createTask(lists[0].id, {
                title: taskTitle,
                notes: `Saved from @${post.authorUsername} on Bitacorner`,
              });
              toast('Saved to Google Tasks');
            },
          });
        }
      );
    });
  });

  const prevObserver = (window as unknown as { __bitacornerVideoIo?: IntersectionObserver }).__bitacornerVideoIo;
  if (prevObserver) prevObserver.disconnect();

  const videoFrames = Array.from(container.querySelectorAll<HTMLElement>('[data-video-frame]'));
  const manualPausedVideos = new WeakSet<HTMLVideoElement>();
  const videoAutoplayActive = new WeakSet<HTMLVideoElement>();

  const updateMuteBtn = (btn: HTMLButtonElement | null, videoEl: HTMLVideoElement) => {
    if (!btn) return;
    const isMuted = videoEl.muted || videoEl.volume === 0;
    btn.textContent = isMuted ? '🔇' : '🔊';
    btn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
    btn.setAttribute('aria-label', isMuted ? 'Unmute video' : 'Mute video');
    btn.title = isMuted ? 'Sound off — tap to unmute' : 'Sound on — tap to mute';
    btn.classList.toggle('is-unmuted', !isMuted);
  };

  videoFrames.forEach((frame) => {
    const videoEl = frame.querySelector<HTMLVideoElement>('video');
    const bannerEl = frame.querySelector<HTMLElement>('.video-status-banner');
    const muteBtn = frame.querySelector<HTMLButtonElement>('[data-video-mute]');
    const burstEl = frame.querySelector<HTMLElement>('.video-heart-burst');
    const postId = frame.dataset.videoPostId || '';
    const baseUrl = frame.dataset.videoUrl || '';
    const videoId = frame.dataset.videoId || '';
    const driveFileId = frame.dataset.videoDriveId || undefined;
    if (!videoEl || !bannerEl || !baseUrl) return;

    updateMuteBtn(muteBtn, videoEl);

    muteBtn?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willUnmute = videoEl.muted || videoEl.volume === 0;
      if (willUnmute) {
        document.querySelectorAll<HTMLVideoElement>('[data-video-frame] video').forEach((other) => {
          if (other !== videoEl) {
            other.muted = true;
            const otherBtn = other.closest('[data-video-frame]')?.querySelector<HTMLButtonElement>('[data-video-mute]') ?? null;
            updateMuteBtn(otherBtn, other);
          }
        });
        videoEl.muted = false;
        if (videoEl.volume === 0) videoEl.volume = 1;
      } else {
        videoEl.muted = true;
      }
      updateMuteBtn(muteBtn, videoEl);
    });

    videoEl.addEventListener('volumechange', () => {
      updateMuteBtn(muteBtn, videoEl);
    });

    // Double-tap heart burst (likes post if not already liked)
    let lastTapAt = 0;
    const triggerDoubleTapHeart = () => {
      if (burstEl) {
        burstEl.classList.remove('is-burst');
        void burstEl.offsetWidth;
        burstEl.classList.add('is-burst');
        window.setTimeout(() => burstEl.classList.remove('is-burst'), 760);
      }
      if (!postId) return;
      const likeBtn = frame.closest('article')?.querySelector<HTMLButtonElement>(`[data-like-post="${postId}"]`);
      if (likeBtn && !likeBtn.classList.contains('liked')) {
        likeBtn.click();
      }
    };
    videoEl.addEventListener('touchend', () => {
      const now = Date.now();
      if (now - lastTapAt > 0 && now - lastTapAt < 300) {
        triggerDoubleTapHeart();
        lastTapAt = 0;
      } else {
        lastTapAt = now;
      }
    });
    videoEl.addEventListener('dblclick', () => {
      triggerDoubleTapHeart();
    });

    let stallTimer: number | null = null;
    let handlingError = false;

    const clearStallTimer = () => {
      if (stallTimer !== null) {
        window.clearTimeout(stallTimer);
        stallTimer = null;
      }
    };

    const showBanner = (message: string, includeRetry: boolean) => {
      bannerEl.hidden = false;
      bannerEl.innerHTML = `
        <span>${escapeHtml(message)}</span>
        <span class="video-status-actions">
          ${includeRetry ? '<button type="button" class="video-status-btn primary" data-video-retry>Retry</button>' : ''}
          <a class="video-status-btn" href="${escapeHtml(baseUrl)}" target="_blank" rel="noopener noreferrer">Open Video</a>
        </span>`;
      bannerEl.querySelector<HTMLButtonElement>('[data-video-retry]')?.addEventListener('click', () => {
        const nextAttempt = Number(videoEl.dataset.retryAttempt || '0') + 1;
        videoEl.dataset.retryAttempt = String(nextAttempt);
        videoEl.dataset.videoEngaged = '1';
        bannerEl.hidden = false;
        bannerEl.innerHTML = '<span>Waking video stream &amp; retrying...</span>';
        void warmBackendHealth(true).then(() => {
          videoEl.src = buildVideoRetryUrl(baseUrl, nextAttempt);
          videoEl.load();
          void videoEl.play().catch(() => undefined);
        });
      });
    };

    const hideBanner = () => {
      clearStallTimer();
      bannerEl.hidden = true;
      bannerEl.innerHTML = '';
    };

    videoEl.addEventListener('play', () => {
      manualPausedVideos.delete(videoEl);
      videoEl.dataset.videoEngaged = '1';
      void warmBackendHealth();
    });
    videoEl.addEventListener('pause', () => {
      if (!videoAutoplayActive.has(videoEl) && !videoEl.ended) {
        manualPausedVideos.add(videoEl);
      }
      videoAutoplayActive.delete(videoEl);
    });
    videoEl.addEventListener('seeking', () => {
      videoEl.dataset.videoEngaged = '1';
    });
    let lastWaitingTime = -1;
    videoEl.addEventListener('playing', hideBanner);
    videoEl.addEventListener('canplay', () => {
      if (!handlingError) hideBanner();
    });
    videoEl.addEventListener('timeupdate', () => {
      if (!handlingError && !bannerEl.hidden && !videoEl.paused && videoEl.readyState >= 3) {
        hideBanner();
      }
    });
    videoEl.addEventListener('ended', () => {
      videoEl.dataset.videoEngaged = '0';
      clearStallTimer();
    });

    const onSlowBuffer = () => {
      clearStallTimer();
      if (videoEl.paused || videoEl.ended) return;
      lastWaitingTime = videoEl.currentTime;
      stallTimer = window.setTimeout(() => {
        if (
          !videoEl.paused &&
          !videoEl.ended &&
          videoEl.readyState < 3 &&
          Math.abs(videoEl.currentTime - lastWaitingTime) < 0.05
        ) {
          void warmBackendHealth();
          showBanner('Slow connection — still loading video...', true);
        }
      }, 6000);
    };
    videoEl.addEventListener('waiting', onSlowBuffer);

    videoEl.addEventListener('error', () => {
      if (handlingError) return;
      handlingError = true;
      clearStallTimer();
      void (async () => {
        try {
          const mediaErrorCode = videoEl.error?.code;
          const info = videoId ? await fetchServerVideoInfo(videoId, driveFileId) : undefined;
          const attempt = Number(videoEl.dataset.retryAttempt || '0');
          if (attempt === 0 && info?.exists !== false && info?.httpStatus !== 404) {
            videoEl.dataset.retryAttempt = '1';
            showBanner('Waking video server...', false);
            await warmBackendHealth(true);
            videoEl.src = buildVideoRetryUrl(baseUrl, 1);
            videoEl.load();
            return;
          }
          const diagnosis = classifyVideoError({
            mediaErrorCode,
            httpStatus: info?.httpStatus,
            exists: info?.exists,
          });
          showBanner(diagnosis.message, diagnosis.canRetry);
        } finally {
          handlingError = false;
        }
      })();
    });
  });

  if (typeof IntersectionObserver !== 'undefined' && videoFrames.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        const mode = getVideoFeedPlaybackMode();
        for (const entry of entries) {
          const frame = entry.target as HTMLElement;
          const videoEl = frame.querySelector<HTMLVideoElement>('video');
          if (!videoEl) continue;
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            if (videoEl.preload !== 'auto') videoEl.preload = 'auto';
            if (mode === 'autoplay' && videoEl.paused && !videoEl.ended && !manualPausedVideos.has(videoEl)) {
              videoEl.muted = true;
              const muteBtn = frame.querySelector<HTMLButtonElement>('[data-video-mute]');
              updateMuteBtn(muteBtn, videoEl);
              void videoEl.play().catch(() => undefined);
            }
          } else if (!entry.isIntersecting || entry.intersectionRatio < 0.35) {
            if (!videoEl.paused) {
              videoAutoplayActive.add(videoEl);
              videoEl.pause();
            }
            if (videoEl.preload === 'auto') videoEl.preload = 'metadata';
          }
        }
      },
      { threshold: [0.35, 0.6] }
    );
    videoFrames.forEach((f) => observer.observe(f));
    (window as unknown as { __bitacornerVideoIo?: IntersectionObserver }).__bitacornerVideoIo = observer;
  }
}

function getVisibleMeetups(): MeetupRecord[] {
  return meetupsList.filter((m) => {
    if (isBlockedUid(m.hostUid)) return false;
    if (m.visibility === 'public') return true;
    if (!currentUser) return false;
    if (m.hostUid === currentUser.uid) return true;
    return followingList.some((f) => f.targetUid === m.hostUid);
  });
}

function formatMeetupDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function renderMeetupCardHtml(meetup: MeetupRecord): string {
  const isMine = meetup.hostUid === currentUser?.uid;
  const hostProf =
    publicProfiles.find((p) => p.uid === meetup.hostUid) ??
    (isMine ? publicProfile : null);
  const rsvps = meetupRsvpsMap.get(meetup.id) ?? [];
  const goingCount = rsvps.filter((r) => r.status === 'going').length;
  const interestedCount = rsvps.filter((r) => r.status === 'interested').length;
  const myRsvp = currentUser ? rsvps.find((r) => r.uid === currentUser?.uid)?.status : undefined;
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${meetup.lat},${meetup.lng}`)}`;

  return `
    <article class="meetup-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
        <span class="meetup-badge">Meetup Event${meetup.visibility === 'followers' ? ' · Followers' : ''}</span>
        ${isMine ? `<button type="button" class="more" data-meetup-delete="${escapeHtml(meetup.id)}" style="color:#c93b3b;font-size:12px">Delete</button>` : ''}
      </div>
      <h3 style="margin:0 0 6px;font-size:16px">${escapeHtml(meetup.title)}</h3>
      <button type="button" data-meetup-host="${escapeHtml(meetup.hostUid)}" style="border:0;background:none;padding:0;font:inherit;font-size:12px;color:#4a5850;cursor:pointer;display:inline-flex;align-items:center;gap:6px;margin-bottom:8px">
        <span class="avatar-inline">${avatarHtml(meetup.hostName, getMemberPhotoUrl(meetup.hostUid, hostProf?.photoUrl))}</span>
        <span>Hosted by <b>${escapeHtml(meetup.hostName)}</b> @${escapeHtml(meetup.hostUsername)}</span>
      </button>
      ${meetup.description ? `<p style="margin:0 0 8px;font-size:13px;color:#27332d;white-space:pre-wrap">${escapeHtml(meetup.description)}</p>` : ''}
      <div class="meetup-meta">
        <div><b>When:</b> ${escapeHtml(formatMeetupDateTime(meetup.startsAtIso))}</div>
        <div><b>Where:</b> ${escapeHtml(meetup.locationName)}${meetup.locationAddress ? ` — ${escapeHtml(meetup.locationAddress)}` : ''}</div>
        <div><b>RSVPs:</b> ${goingCount} going · ${interestedCount} interested</div>
      </div>
      <div class="meetup-actions">
        <button type="button" class="btn ${myRsvp === 'going' ? 'primary' : ''}" data-meetup-rsvp="going" data-meetup-id="${escapeHtml(meetup.id)}" style="padding:6px 11px;font-size:12px">Going (${goingCount})</button>
        <button type="button" class="btn ${myRsvp === 'interested' ? 'primary' : ''}" data-meetup-rsvp="interested" data-meetup-id="${escapeHtml(meetup.id)}" style="padding:6px 11px;font-size:12px">Interested (${interestedCount})</button>
        <a class="btn" href="${escapeHtml(mapUrl)}" target="_blank" rel="noopener noreferrer" style="padding:6px 11px;font-size:12px;text-decoration:none">Open Map</a>
        <button type="button" class="btn primary" data-meetup-join-room="${escapeHtml(meetup.id)}" style="padding:6px 11px;font-size:12px">Join Video Room</button>
        <button type="button" class="btn" data-meetup-calendar="${escapeHtml(meetup.id)}" style="padding:6px 11px;font-size:12px">+ Google Calendar</button>
      </div>
    </article>`;
}

function bindMeetupCardActions(container: HTMLElement): void {
  container.querySelectorAll<HTMLElement>('[data-meetup-host]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.meetupHost;
      if (uid) openPersonModal(uid);
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-meetup-rsvp]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!currentUser || !publicProfile) {
        requireSignedInModal('RSVP to meetups');
        return;
      }
      const meetupId = btn.dataset.meetupId;
      const status = btn.dataset.meetupRsvp as 'going' | 'interested' | undefined;
      if (!meetupId || !status) return;
      const curList = meetupRsvpsMap.get(meetupId) ?? [];
      const existing = curList.find((r) => r.uid === currentUser?.uid);
      const nextList = existing?.status === status
        ? curList.filter((r) => r.uid !== currentUser?.uid)
        : [
            ...curList.filter((r) => r.uid !== currentUser?.uid),
            {
              meetupId,
              uid: currentUser.uid,
              name: publicProfile.name,
              username: publicProfile.username,
              status,
            },
          ];
      meetupRsvpsMap.set(meetupId, nextList);
      renderTimelineListOnly(searchInputEl.value);
      try {
        if (existing?.status === status) {
          await removeMeetupRsvp(meetupId, currentUser.uid);
          toast('RSVP removed');
        } else {
          await upsertMeetupRsvp(meetupId, publicProfile, status);
          toast(status === 'going' ? 'Marked Going' : 'Marked Interested');
        }
      } catch (err) {
        meetupRsvpsMap.set(meetupId, curList);
        renderTimelineListOnly(searchInputEl.value);
        toast(err instanceof Error ? err.message : 'Unable to save RSVP');
      }
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-meetup-join-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const meetupId = btn.dataset.meetupJoinRoom;
      const meetup = meetupsList.find((m) => m.id === meetupId);
      if (!meetup) return;
      const cleanId = meetup.id.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 24) || 'event';
      const roomId = `meetup-${cleanId}`.slice(0, 48);
      void meetingRoomManager.open(roomId, { title: meetup.title });
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-meetup-calendar]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const meetupId = btn.dataset.meetupCalendar;
      const meetup = meetupsList.find((m) => m.id === meetupId);
      if (!meetup) return;
      ensureWorkspaceConnected(
        'Connect Google Workspace to add this meetup to your Google Calendar.',
        () => {
          openWorkspaceConfirmModal({
            title: 'Add to Google Calendar?',
            message: `Add "${meetup.title}" at ${meetup.locationName} to your primary Google Calendar?`,
            confirmLabel: 'Add Event',
            onConfirm: async () => {
              const startMs = Date.parse(meetup.startsAtIso);
              const validStart = Number.isFinite(startMs) ? startMs : Date.now() + 3600_000;
              const endMs = validStart + 3600_000;
              await createCalendarEvent({
                summary: meetup.title,
                location: meetup.locationAddress
                  ? `${meetup.locationName} (${meetup.locationAddress})`
                  : meetup.locationName,
                description: [
                  meetup.description,
                  `Hosted by @${meetup.hostUsername} on Bitacorner`,
                ]
                  .filter(Boolean)
                  .join('\n\n'),
                startLocal: new Date(validStart).toISOString(),
                endLocal: new Date(endMs).toISOString(),
              });
              toast('Added to Google Calendar');
            },
          });
        }
      );
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-meetup-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const meetupId = btn.dataset.meetupDelete;
      if (!meetupId) return;
      try {
        await deleteMeetup(meetupId);
        toast('Meetup deleted');
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Unable to delete meetup');
      }
    });
  });
}

function openHostMeetupModal(): void {
  if (!currentUser || !publicProfile) {
    requireSignedInModal('host a meetup event');
    return;
  }
  const tomorrow = new Date(Date.now() + 24 * 3600_000);
  tomorrow.setHours(18, 0, 0, 0);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const defaultLocal = `${tomorrow.getFullYear()}-${pad2(tomorrow.getMonth() + 1)}-${pad2(tomorrow.getDate())}T${pad2(tomorrow.getHours())}:00`;

  let selectedPlace: SelectedMapPlace | null = null;
  openModal(`
    <h2>Host Meetup Event</h2>
    <p>Pin a Google Maps venue and invite your Bitacorner community.</p>
    <form id="host-meetup-form" style="text-align:left;margin-top:12px">
      <input id="meetup-title-input" maxlength="${MEETUP_TITLE_MAX}" placeholder="Meetup title (e.g. Kampala Founders Coffee)" required style="width:100%;border:1px solid #d8dedb;border-radius:10px;padding:10px;font:inherit;margin-bottom:8px">
      <div style="display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap">
        <input id="meetup-start-input" type="datetime-local" value="${defaultLocal}" required style="flex:1;min-width:170px;border:1px solid #d8dedb;border-radius:10px;padding:8px 10px;font:inherit">
        <select id="meetup-vis-select" aria-label="Meetup visibility" style="border:1px solid #d8dedb;border-radius:10px;padding:8px 10px;font:inherit;background:#fff">
          <option value="public">${escapeHtml(t('publicOpt'))}</option>
          <option value="followers">${escapeHtml(t('followersOpt'))}</option>
        </select>
      </div>
      <textarea id="meetup-desc-input" maxlength="${MEETUP_DESC_MAX}" rows="2" placeholder="Optional details, agenda, or dress code..." style="width:100%;border:1px solid #d8dedb;border-radius:10px;padding:10px;font:inherit;margin-bottom:8px"></textarea>
      <div id="meetup-modal-ac-host" style="margin-bottom:8px"></div>
      <div id="meetup-modal-map" style="height:200px;width:100%;border-radius:12px;overflow:hidden;border:1px solid #e2e7e4;background:#eef3f0"></div>
      <div id="meetup-place-preview" style="font-size:12px;color:#5c6a63;margin:8px 0 12px">Search and select a meetup venue above.</div>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button type="button" class="btn" id="meetup-cancel-btn">Cancel</button>
        <button type="submit" class="btn primary" id="meetup-create-btn">Publish Meetup</button>
      </div>
    </form>
  `);

  document.getElementById('meetup-cancel-btn')?.addEventListener('click', closeModal);

  const mapContainer = document.getElementById('meetup-modal-map');
  const acHost = document.getElementById('meetup-modal-ac-host');
  const previewEl = document.getElementById('meetup-place-preview');
  if (mapContainer && acHost) {
    void mountInteractiveMap({
      mapContainer,
      autocompleteHost: acHost,
      onPlaceSelected: (place) => {
        selectedPlace = place;
        if (previewEl) {
          previewEl.textContent = place.formattedAddress
            ? `${place.displayName} — ${place.formattedAddress}`
            : place.displayName;
        }
      },
      onQuotaOrError: (msg) => {
        if (previewEl) previewEl.textContent = msg;
      },
    }).catch((err) => {
      if (previewEl) {
        previewEl.textContent = err instanceof Error ? err.message : 'Unable to load interactive map.';
      }
    });
  }

  document.getElementById('host-meetup-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!publicProfile) return;
    const titleEl = document.getElementById('meetup-title-input') as HTMLInputElement;
    const startEl = document.getElementById('meetup-start-input') as HTMLInputElement;
    const visEl = document.getElementById('meetup-vis-select') as HTMLSelectElement;
    const descEl = document.getElementById('meetup-desc-input') as HTMLTextAreaElement;
    const createBtn = document.getElementById('meetup-create-btn') as HTMLButtonElement | null;

    if (!selectedPlace) {
      toast('Search and select a Google Maps venue first');
      return;
    }
    const startDate = new Date(startEl.value);
    if (Number.isNaN(startDate.getTime())) {
      toast('Enter a valid date and time');
      return;
    }

    if (createBtn) createBtn.disabled = true;
    try {
      await createMeetup(publicProfile, {
        title: titleEl.value.trim(),
        description: descEl.value.trim(),
        startsAtIso: startDate.toISOString(),
        locationName: selectedPlace.displayName,
        locationAddress: selectedPlace.formattedAddress,
        lat: selectedPlace.lat,
        lng: selectedPlace.lng,
        visibility: visEl.value === 'followers' ? 'followers' : 'public',
      });
      closeModal();
      activeFeedFilter = 'meetups';
      if (activeTab === 'Timeline') {
        void renderTimeline(searchInputEl.value, true);
      }
      toast('Meetup event published!');
    } catch (err) {
      if (createBtn) createBtn.disabled = false;
      toast(err instanceof Error ? err.message : 'Could not publish meetup');
    }
  });
}

function getVisibleLiveStreams(): LiveStreamRecord[] {
  return liveStreamsList.filter((s) => {
    if (isBlockedUid(s.hostUid)) return false;
    if (s.visibility === 'public') return true;
    if (!currentUser) return false;
    if (s.hostUid === currentUser.uid) return true;
    return followingList.some((f) => f.targetUid === s.hostUid);
  });
}

function getLiveStreamsSignature(streams: LiveStreamRecord[]): string {
  return streams
    .map((s) => `${s.id}:${s.status}:${s.title}:${s.category}:${s.streamUrl || ''}:${s.updatedAt?.seconds ?? 0}`)
    .join('|');
}

function renderLiveStreamCardHtml(stream: LiveStreamRecord): string {
  const isHost = stream.hostUid === currentUser?.uid;
  const parsed = parseLiveStreamSource(stream.streamUrl);
  const statusLabel = getLiveStreamStatusLabel(stream.status);
  const startText =
    stream.status === 'scheduled' && stream.startsAtIso
      ? ` · ${formatMeetupDateTime(stream.startsAtIso)}`
      : '';
  const sourceText = parsed.kind !== 'none' ? ` · ${parsed.label}` : '';
  return `
    <article class="live-stream-card is-${escapeHtml(stream.status)}" data-live-card="${escapeHtml(stream.id)}">
      <div class="live-stream-card-head">
        <span class="live-stream-state-text">
          <span class="live-stream-dot is-${escapeHtml(stream.status)}" aria-hidden="true"></span>
          ${escapeHtml(statusLabel)}
        </span>
        <span class="live-stream-meta">${escapeHtml(stream.category)}${escapeHtml(sourceText)}${escapeHtml(startText)}</span>
      </div>
      <h3 class="live-stream-title">${escapeHtml(stream.title)}</h3>
      ${stream.description ? `<p class="live-stream-desc">${escapeHtml(stream.description)}</p>` : ''}
      <div class="live-stream-footer">
        <span class="live-stream-host">Host: ${escapeHtml(stream.hostName)} <span class="handle-short">@${escapeHtml(stream.hostUsername)}</span></span>
        <div class="live-stream-actions">
          <button type="button" class="btn" data-copy-live-link="${escapeHtml(stream.id)}">Copy Link</button>
          <button type="button" class="btn primary" data-open-live="${escapeHtml(stream.id)}">${stream.status === 'live' ? (isHost ? 'Open Studio' : 'Join Live') : stream.status === 'scheduled' ? 'Open Room' : 'View Chat'}</button>
        </div>
      </div>
    </article>`;
}

function bindLiveStreamCardActions(container: HTMLElement): void {
  container.querySelectorAll<HTMLButtonElement>('[data-copy-live-link]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.copyLiveLink;
      if (!id) return;
      const stream = liveStreamsList.find((s) => s.id === id);
      const url = buildLiveStreamJoinUrl(window.location.origin, id);
      await shareOrCopyDeepLink(
        url,
        stream?.title || 'Bitacorner Live Stream',
        `Join live on Bitacorner: ${stream?.title || 'Live room'}`,
        'Live room link copied — send it to members to join'
      );
    });
  });
  container.querySelectorAll<HTMLButtonElement>('[data-open-live]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.openLive;
      if (!id) return;
      if (!currentUser || !publicProfile) {
        requireSignedInModal('join live streams');
        return;
      }
      openLiveStreamRoomModal(id);
    });
  });
}

function openGoLiveModal(): void {
  if (!currentUser || !publicProfile) {
    requireSignedInModal('start a live stream');
    return;
  }
  const host = publicProfile;
  const categoryOptions = LIVE_STREAM_CATEGORIES.map(
    (cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`
  ).join('');
  const defaultLater = new Date(Date.now() + 3600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const defaultLocal = `${defaultLater.getFullYear()}-${pad(defaultLater.getMonth() + 1)}-${pad(defaultLater.getDate())}T${pad(defaultLater.getHours())}:${pad(defaultLater.getMinutes())}`;

  openModal(`
    <h2 style="margin:0 0 6px;font-size:18px">Start or Schedule a Live Stream</h2>
    <p style="margin:0 0 14px;color:var(--muted);font-size:13px">Host classes, student study rooms, tutorials, workshops, or community Q&amp;A with live chat.</p>
    <form id="go-live-form" class="form-stack">
      <label class="field-label">Title
        <input id="live-title-input" type="text" required minlength="2" maxlength="${LIVE_STREAM_TITLE_MAX}" placeholder="e.g. Organic Chemistry Revision or Coding Lab">
      </label>
      <label class="field-label">Category
        <select id="live-category-input">${categoryOptions}</select>
      </label>
      <label class="field-label">Description (optional)
        <textarea id="live-desc-input" rows="2" maxlength="${LIVE_STREAM_DESC_MAX}" placeholder="Topics, syllabus, or instructions for viewers"></textarea>
      </label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <label class="field-label">When
          <select id="live-status-input">
            <option value="live">Go Live Now</option>
            <option value="scheduled">Schedule for Later</option>
          </select>
        </label>
        <label class="field-label">Visibility
          <select id="live-visibility-input">
            <option value="public">Public</option>
            <option value="followers">Followers only</option>
          </select>
        </label>
      </div>
      <label class="field-label" id="live-starts-wrap" hidden>Start Date &amp; Time
        <input id="live-starts-input" type="datetime-local" value="${defaultLocal}">
      </label>
      <label class="field-label">Built-in Video Room (optional)
        <div class="live-url-row">
          <input id="live-url-input" type="url" readonly maxlength="${LIVE_STREAM_URL_MAX}" placeholder="Tap Create Video Room to attach a Bitacorner room">
          <button type="button" class="btn primary" id="live-gen-room-btn">Create Video Room</button>
        </div>
        <span style="font-size:11px;color:var(--muted);font-weight:400">All live video rooms run directly inside Bitacorner (video, audio, screen share &amp; chat — no external links like Zoom, Google Meet, or Jitsi).</span>
      </label>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
        <button type="button" class="btn" id="live-cancel-btn">Cancel</button>
        <button type="submit" class="btn primary" id="live-create-btn">Go Live &amp; Create Link</button>
      </div>
    </form>`);

  const statusSel = document.getElementById('live-status-input') as HTMLSelectElement | null;
  const startsWrap = document.getElementById('live-starts-wrap');
  const createBtn = document.getElementById('live-create-btn') as HTMLButtonElement | null;
  const genRoomBtn = document.getElementById('live-gen-room-btn') as HTMLButtonElement | null;
  statusSel?.addEventListener('change', () => {
    const isSched = statusSel.value === 'scheduled';
    if (startsWrap) startsWrap.hidden = !isSched;
    if (createBtn) createBtn.textContent = isSched ? 'Schedule & Create Link' : 'Go Live & Create Link';
  });
  genRoomBtn?.addEventListener('click', () => {
    const urlInput = document.getElementById('live-url-input') as HTMLInputElement | null;
    const titleEl = document.getElementById('live-title-input') as HTMLInputElement | null;
    if (!urlInput) return;
    const meeting = createInstantMeeting(titleEl?.value.trim() || '');
    urlInput.value = meeting.url;
    toast('Built-in Bitacorner video room link attached');
  });
  document.getElementById('live-cancel-btn')?.addEventListener('click', closeModal);

  document.getElementById('go-live-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const titleEl = document.getElementById('live-title-input') as HTMLInputElement;
    const catEl = document.getElementById('live-category-input') as HTMLSelectElement;
    const descEl = document.getElementById('live-desc-input') as HTMLTextAreaElement;
    const visEl = document.getElementById('live-visibility-input') as HTMLSelectElement;
    const urlEl = document.getElementById('live-url-input') as HTMLInputElement;
    const startsEl = document.getElementById('live-starts-input') as HTMLInputElement;
    const statusVal = statusSel?.value === 'scheduled' ? 'scheduled' : 'live';
    const rawUrl = urlEl.value.trim();

    if (rawUrl && !isValidLiveStreamHttpsUrl(rawUrl)) {
      toast('Only built-in Bitacorner video room links are supported — tap Create Video Room.');
      return;
    }

    let startsAtIso = '';
    if (statusVal === 'scheduled' && startsEl.value) {
      const d = new Date(startsEl.value);
      if (!Number.isNaN(d.getTime())) startsAtIso = d.toISOString();
    }

    if (createBtn) createBtn.disabled = true;
    try {
      const cleanTitle = titleEl.value.trim();
      const cleanDesc = descEl.value.trim();
      const cleanCat = catEl.value as LiveStreamCategory;
      const cleanVis = visEl.value === 'followers' ? 'followers' : 'public';
      const streamId = await createLiveStream(host, {
        title: cleanTitle,
        description: cleanDesc,
        category: cleanCat,
        streamUrl: rawUrl || undefined,
        startsAtIso: startsAtIso || undefined,
        status: statusVal,
        visibility: cleanVis,
      });
      if (!liveStreamsList.some((s) => s.id === streamId)) {
        const nowSec = Math.floor(Date.now() / 1000);
        liveStreamsList = sortLiveStreams([
          {
            id: streamId,
            hostUid: host.uid,
            hostName: host.name,
            hostUsername: host.username,
            title: cleanTitle,
            description: cleanDesc,
            category: cleanCat,
            streamUrl: rawUrl || undefined,
            startsAtIso: startsAtIso || undefined,
            status: statusVal,
            visibility: cleanVis,
            createdAt: { seconds: nowSec, nanoseconds: 0 } as LiveStreamRecord['createdAt'],
            updatedAt: { seconds: nowSec, nanoseconds: 0 } as LiveStreamRecord['updatedAt'],
          },
          ...liveStreamsList,
        ]);
      }
      toast(statusVal === 'live' ? 'Live room created — share the link below' : 'Live stream scheduled — share the link below');
      activeFeedFilter = 'live';
      renderTimelineListOnly(searchInputEl.value);
      openLiveStreamRoomModal(streamId);
    } catch (err) {
      if (createBtn) createBtn.disabled = false;
      toast(err instanceof Error ? err.message : 'Could not start live stream');
    }
  });
}

function openLiveStreamRoomModal(streamId: string): void {
  if (!currentUser || !publicProfile) {
    requireSignedInModal('join live streams');
    return;
  }
  const stream = liveStreamsList.find((s) => s.id === streamId);
  if (!stream) {
    toast('Live stream room not found');
    return;
  }

  cleanupActiveLiveRoom();
  activeLiveRoomStreamId = streamId;
  const me = publicProfile;
  const isHost = stream.hostUid === me.uid;
  const parsed = parseLiveStreamSource(stream.streamUrl);
  const sourceDetails = getStreamSourceDetails(parsed);

  let stageHtml = '';
  if (parsed.kind === 'bitacorner') {
    stageHtml = `
      <div class="live-stage-placeholder">
        <div class="live-stage-badge">Built-in Video Room</div>
        <div class="live-stage-title">${escapeHtml(sourceDetails.heading)}</div>
        <p>${escapeHtml(sourceDetails.helperText)}</p>
        <div class="live-stage-actions">
          <button type="button" class="btn primary" id="live-btn-join-native-room">${escapeHtml(sourceDetails.ctaLabel)}</button>
          <button type="button" class="btn live-stage-secondary-btn" id="live-btn-copy-video-url">Copy Room Link</button>
        </div>
      </div>`;
  } else {
    stageHtml = `
      <div class="live-stage-placeholder" id="live-stage-placeholder">
        <div class="live-stage-title">${isHost ? 'Host Broadcast Studio' : 'Live Q&amp;A Room Open'}</div>
        <p>${isHost ? 'Tap Create Video Room to launch built-in group video, audio, and screen sharing right inside Bitacorner — or start camera preview below.' : 'Live chat and student questions are open right now. When the host starts the Bitacorner video room, it appears here.'}</p>
      </div>`;
  }

  openModal(`
    <div class="live-room-shell">
      <div class="live-room-top">
        <div>
          <div class="live-stream-state-text">
            <span class="live-stream-dot is-${escapeHtml(stream.status)}" aria-hidden="true"></span>
            <span id="live-room-status-label">${escapeHtml(getLiveStreamStatusLabel(stream.status))}</span>
            <span aria-hidden="true">·</span>
            <span>${escapeHtml(stream.category)}</span>
            <span aria-hidden="true">·</span>
            <span id="live-room-viewer-count">1 watching</span>
            <span id="live-room-elapsed" class="live-room-elapsed" hidden>00:00</span>
          </div>
          <h2 class="live-room-title">${escapeHtml(stream.title)}</h2>
          <div class="live-room-host">Hosted by ${escapeHtml(stream.hostName)} <span class="handle-short">@${escapeHtml(stream.hostUsername)}</span></div>
        </div>
        <button type="button" class="icon-btn" id="live-room-close" aria-label="Leave live room">✕</button>
      </div>

      <div class="live-invite-bar">
        <span class="live-invite-label">${isHost ? 'Share this link so members can join directly' : 'Room Join Link'}</span>
        <div class="live-invite-row">
          <input type="text" class="live-invite-input" id="live-room-share-url" readonly value="${escapeHtml(buildLiveStreamJoinUrl(window.location.origin, stream.id))}" aria-label="Live stream join link">
          <button type="button" class="btn primary" id="live-btn-copy-link">Copy Link</button>
          <button type="button" class="btn" id="live-btn-share-link">Share</button>
        </div>
      </div>

      <div class="live-stage" id="live-stage">
        ${stageHtml}
        <video id="live-host-preview" class="live-stage-video" muted autoplay playsinline hidden></video>
      </div>

      ${
        isHost
          ? `<div class="live-studio-controls">
               <button type="button" class="btn" id="live-btn-camera">Start Camera</button>
               <button type="button" class="btn" id="live-btn-screen">Share Screen</button>
               <button type="button" class="btn" id="live-btn-mute" hidden>Mute Mic</button>
               <button type="button" class="btn" id="live-btn-stop-media" hidden>Stop Preview</button>
               <button type="button" class="btn primary" id="live-btn-gen-room">${parsed.kind === 'bitacorner' ? 'New Video Room' : 'Create Video Room'}</button>
               ${stream.status === 'scheduled' ? '<button type="button" class="btn primary" id="live-btn-start-now">Start Live</button>' : ''}
               ${stream.status !== 'ended' ? '<button type="button" class="btn live-end-btn" id="live-btn-end">End Stream</button>' : ''}
               <button type="button" class="more" id="live-btn-delete" style="color:#c93b3b;margin-left:auto">Delete</button>
             </div>`
          : parsed.kind === 'bitacorner'
            ? `<div class="live-viewer-bar">
                 <button type="button" class="btn primary" id="live-btn-join-native-room-bar">${escapeHtml(sourceDetails.ctaLabel)}</button>
                 <button type="button" class="btn" id="live-btn-copy-video-url-bar">Copy Room Link</button>
               </div>`
            : ''
      }

      ${stream.description ? `<p class="live-room-desc">${escapeHtml(stream.description)}</p>` : ''}

      <div class="live-chat-panel">
        <div class="live-chat-head">
          <span>Live Chat &amp; Student Q&amp;A</span>
          <span id="live-chat-count" class="live-chat-count">0 messages</span>
        </div>
        <div class="live-chat-list" id="live-chat-list">
          <div class="live-chat-empty">No messages yet. Say hello or ask a question!</div>
        </div>
        <form id="live-chat-form" class="live-chat-form">
          <label class="live-q-toggle" title="Highlight as a student question">
            <input type="checkbox" id="live-chat-is-question">
            <span>Question</span>
          </label>
          <input id="live-chat-input" type="text" maxlength="${LIVE_STREAM_MSG_MAX}" placeholder="Write a message or question…" autocomplete="off">
          <button type="submit" class="btn primary" id="live-chat-send">Send</button>
        </form>
      </div>
    </div>`);

  document.getElementById('live-room-close')?.addEventListener('click', closeModal);

  void joinLiveStreamViewer(streamId, me).catch(() => undefined);

  activeLiveViewersUnsub = subscribeLiveStreamViewers(streamId, (viewers: LiveStreamViewerRecord[]) => {
    const countEl = document.getElementById('live-room-viewer-count');
    if (countEl) {
      const n = Math.max(1, viewers.length);
      countEl.textContent = `${n} watching`;
    }
  });

  const renderLiveMessages = (msgs: LiveStreamMessageRecord[]) => {
    const listEl = document.getElementById('live-chat-list');
    const countEl = document.getElementById('live-chat-count');
    if (countEl) {
      const qCount = msgs.filter((m) => m.kind === 'question').length;
      countEl.textContent = qCount > 0 ? `${msgs.length} messages · ${qCount} Q` : `${msgs.length} messages`;
    }
    if (!listEl) return;
    if (!msgs.length) {
      listEl.innerHTML = '<div class="live-chat-empty">No messages yet. Say hello or ask a question!</div>';
      return;
    }
    listEl.innerHTML = msgs
      .map((m) => {
        const canDel = m.authorUid === me.uid || isHost;
        const isQ = m.kind === 'question';
        return `<div class="live-chat-msg ${isQ ? 'is-question' : ''}">
          <div class="live-chat-msg-head">
            <span><b>${escapeHtml(m.authorName)}</b> <span class="handle-short">@${escapeHtml(m.authorUsername)}</span>${isQ ? ' · <strong class="live-q-tag">Question</strong>' : ''}</span>
            ${canDel ? `<button type="button" class="live-chat-del" data-del-live-msg="${escapeHtml(m.id)}" aria-label="Delete message">✕</button>` : ''}
          </div>
          <div class="live-chat-msg-text">${escapeHtml(m.text)}</div>
        </div>`;
      })
      .join('');
    listEl.querySelectorAll<HTMLButtonElement>('[data-del-live-msg]').forEach((delBtn) => {
      delBtn.addEventListener('click', () => {
        const mid = delBtn.dataset.delLiveMsg;
        if (mid) void deleteLiveStreamMessage(streamId, mid);
      });
    });
    listEl.scrollTop = listEl.scrollHeight;
  };

  activeLiveMessagesUnsub = subscribeLiveStreamMessages(streamId, renderLiveMessages);

  document.getElementById('live-chat-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const input = document.getElementById('live-chat-input') as HTMLInputElement | null;
    const isQEl = document.getElementById('live-chat-is-question') as HTMLInputElement | null;
    const text = input?.value.trim() || '';
    if (!text) return;
    if (input) input.value = '';
    try {
      await sendLiveStreamMessage(streamId, me, text, isQEl?.checked ? 'question' : 'chat');
      if (isQEl) isQEl.checked = false;
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not send message');
    }
  });

  const shareUrl = buildLiveStreamJoinUrl(window.location.origin, streamId);
  document.getElementById('live-room-share-url')?.addEventListener('focus', (ev) => {
    (ev.currentTarget as HTMLInputElement).select();
  });
  document.getElementById('live-btn-copy-link')?.addEventListener('click', async () => {
    const copied = await copyTextUniversal(shareUrl);
    toast(copied ? 'Join link copied — send it to members to enter' : shareUrl);
  });
  document.getElementById('live-btn-share-link')?.addEventListener('click', async () => {
    await shareOrCopyDeepLink(
      shareUrl,
      stream.title,
      `Join my live stream on Bitacorner: ${stream.title}`,
      'Join link copied — send it to members to enter'
    );
  });
  if (parsed.kind === 'bitacorner') {
    const joinNativeRoom = () => {
      closeModal();
      void meetingRoomManager.open(parsed.roomId, { title: stream.title });
    };
    document.getElementById('live-btn-join-native-room')?.addEventListener('click', joinNativeRoom);
    document.getElementById('live-btn-join-native-room-bar')?.addEventListener('click', joinNativeRoom);
  }
  if (parsed.kind !== 'none') {
    const copyVideoHandler = async () => {
      const copied = await copyTextUniversal(parsed.openUrl);
      toast(copied ? `${sourceDetails.heading} link copied` : parsed.openUrl);
    };
    document.getElementById('live-btn-copy-video-url')?.addEventListener('click', copyVideoHandler);
    document.getElementById('live-btn-copy-video-url-bar')?.addEventListener('click', copyVideoHandler);
  }

  if (isHost) {
    const previewEl = document.getElementById('live-host-preview') as HTMLVideoElement | null;
    const placeholderEl = document.getElementById('live-stage-placeholder');
    const muteBtn = document.getElementById('live-btn-mute') as HTMLButtonElement | null;
    const stopBtn = document.getElementById('live-btn-stop-media') as HTMLButtonElement | null;
    const elapsedEl = document.getElementById('live-room-elapsed');

    const attachLocalStream = (mediaStream: MediaStream) => {
      stopLocalBroadcastMedia();
      activeLocalBroadcastStream = mediaStream;
      if (previewEl) {
        previewEl.srcObject = mediaStream;
        previewEl.hidden = false;
      }
      if (placeholderEl) placeholderEl.hidden = true;
      if (muteBtn) {
        muteBtn.hidden = mediaStream.getAudioTracks().length === 0;
        muteBtn.textContent = 'Mute Mic';
      }
      if (stopBtn) stopBtn.hidden = false;
      const startedMs = Date.now();
      if (elapsedEl) {
        elapsedEl.hidden = false;
        elapsedEl.textContent = '00:00';
      }
      activeLiveElapsedTimer = window.setInterval(() => {
        if (elapsedEl) elapsedEl.textContent = formatLiveElapsed((Date.now() - startedMs) / 1000);
      }, 1000);
      mediaStream.getTracks().forEach((t) => {
        t.addEventListener('ended', () => {
          if (activeLocalBroadcastStream === mediaStream) {
            stopLocalBroadcastMedia();
            if (previewEl) {
              previewEl.srcObject = null;
              previewEl.hidden = true;
            }
            if (placeholderEl) placeholderEl.hidden = false;
            if (muteBtn) muteBtn.hidden = true;
            if (stopBtn) stopBtn.hidden = true;
            if (elapsedEl) elapsedEl.hidden = true;
          }
        });
      });
    };

    document.getElementById('live-btn-camera')?.addEventListener('click', async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        toast('Camera not supported in this browser');
        return;
      }
      try {
        const ms = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        attachLocalStream(ms);
        toast('Camera preview active — tap Create Video Room to meet inside Bitacorner');
      } catch {
        toast('Camera or mic permission denied');
      }
    });

    document.getElementById('live-btn-screen')?.addEventListener('click', async () => {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        toast('Screen sharing is not supported on this device — try desktop Chrome, Edge, or Firefox.');
        return;
      }
      try {
        let ms: MediaStream;
        try {
          ms = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        } catch (audioErr) {
          const audioErrName =
            audioErr && typeof audioErr === 'object' ? String((audioErr as { name?: unknown }).name || '') : '';
          if (
            audioErrName === 'NotSupportedError' ||
            audioErrName === 'OverconstrainedError' ||
            audioErrName === 'TypeError'
          ) {
            ms = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
          } else {
            throw audioErr;
          }
        }
        attachLocalStream(ms);
        toast('Screen preview active');
      } catch (err) {
        const name = err && typeof err === 'object' ? String((err as { name?: unknown }).name || '') : '';
        const msg = err && typeof err === 'object' ? String((err as { message?: unknown }).message || '').toLowerCase() : '';
        if (msg.includes('permissions policy') || msg.includes('feature policy') || msg.includes('disallowed')) {
          toast('Screen sharing is blocked inside this preview frame — open Bitacorner in its own browser tab.');
        } else if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
          toast('Screen sharing was blocked — allow screen recording in your browser or system settings.');
        } else if (name === 'AbortError') {
          toast('Screen sharing cancelled');
        } else {
          toast('Screen sharing is not supported on this browser or device.');
        }
      }
    });

    muteBtn?.addEventListener('click', () => {
      const audioTracks = activeLocalBroadcastStream?.getAudioTracks() || [];
      if (!audioTracks.length) return;
      const nextEnabled = !audioTracks[0].enabled;
      audioTracks.forEach((t) => (t.enabled = nextEnabled));
      muteBtn.textContent = nextEnabled ? 'Mute Mic' : 'Unmute Mic';
    });

    stopBtn?.addEventListener('click', () => {
      stopLocalBroadcastMedia();
      if (previewEl) {
        previewEl.srcObject = null;
        previewEl.hidden = true;
      }
      if (placeholderEl) placeholderEl.hidden = false;
      if (muteBtn) muteBtn.hidden = true;
      stopBtn.hidden = true;
      if (elapsedEl) elapsedEl.hidden = true;
    });

    const hostGenRoomBtn = document.getElementById('live-btn-gen-room') as HTMLButtonElement | null;
    hostGenRoomBtn?.addEventListener('click', async () => {
      hostGenRoomBtn.disabled = true;
      hostGenRoomBtn.textContent = 'Creating…';
      try {
        const meeting = createInstantMeeting(stream.title);
        await updateLiveStream(streamId, { streamUrl: meeting.url });
        const refreshed = liveStreamsList.find((s) => s.id === streamId);
        if (refreshed) refreshed.streamUrl = meeting.url;
        toast('Bitacorner video room ready');
        openLiveStreamRoomModal(streamId);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Could not create video room');
        hostGenRoomBtn.disabled = false;
        hostGenRoomBtn.textContent = 'Create Video Room';
      }
    });

    document.getElementById('live-btn-start-now')?.addEventListener('click', async () => {
      try {
        await updateLiveStream(streamId, { status: 'live' });
        toast('Stream is now live');
        const label = document.getElementById('live-room-status-label');
        if (label) label.textContent = 'LIVE';
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Could not start stream');
      }
    });

    document.getElementById('live-btn-end')?.addEventListener('click', async () => {
      try {
        await updateLiveStream(streamId, { status: 'ended' });
        stopLocalBroadcastMedia();
        toast('Live stream ended');
        closeModal();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Could not end stream');
      }
    });

    document.getElementById('live-btn-delete')?.addEventListener('click', async () => {
      try {
        await deleteLiveStream(streamId);
        toast('Live stream removed');
        closeModal();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Could not delete stream');
      }
    });
  }
}

function getTimelineCounts(): { all: number; pub: number; fol: number; mine: number; meetups: number; live: number } {
  const visible = postsList.filter((p) => !isBlockedUid(p.authorUid));
  const visibleMeetups = getVisibleMeetups();
  const visibleLive = getVisibleLiveStreams();
  return {
    all: visible.length,
    pub: visible.filter((p) => p.visibility === 'public').length,
    fol: visible.filter((p) => p.visibility === 'followers').length,
    mine: visible.filter((p) => p.authorUid === currentUser?.uid).length,
    meetups: visibleMeetups.length,
    live: visibleLive.length,
  };
}

function updateTimelineFilterLabels(): void {
  const counts = getTimelineCounts();
  const labels: Record<'all' | 'public' | 'followers' | 'mine' | 'meetups' | 'live', string> = {
    all: `All (${counts.all})`,
    live: `Live (${counts.live})`,
    public: `${t('publicOpt')} (${counts.pub})`,
    followers: `${t('followersOpt')} (${counts.fol})`,
    mine: `Mine (${counts.mine})`,
    meetups: `Meetups (${counts.meetups})`,
  };
  contentEl.querySelectorAll<HTMLButtonElement>('[data-feed-filter]').forEach((btn) => {
    const key = btn.dataset.feedFilter as keyof typeof labels | undefined;
    if (key && labels[key]) btn.textContent = labels[key];
  });
}

function getMeetupsSignature(meetups: MeetupRecord[]): string {
  return meetups
    .map((m) => {
      const rsvps = meetupRsvpsMap.get(m.id) ?? [];
      const myStatus = currentUser ? rsvps.find((r) => r.uid === currentUser?.uid)?.status ?? '' : '';
      return `${m.id}|${m.title}|${m.startsAtIso}|${m.meetUri ?? ''}|${rsvps.length}:${myStatus}`;
    })
    .join(';;');
}

function renderTimelineListOnly(queryText = ''): void {
  const listEl = document.getElementById('timeline-feed-list');
  if (!listEl) return;
  updateTimelineFilterLabels();
  if (activeTab === 'Timeline') markTimelineSeen();
  const q = queryText.trim().toLowerCase();

  const filteredMeetups = getVisibleMeetups().filter(
    (m) =>
      !q ||
      `${m.title} ${m.description} ${m.locationName} ${m.hostName} ${m.hostUsername}`
        .toLowerCase()
        .includes(q)
  );

  const filteredLiveStreams = getVisibleLiveStreams().filter(
    (s) =>
      !q ||
      `${s.title} ${s.description} ${s.category} ${s.hostName} ${s.hostUsername}`
        .toLowerCase()
        .includes(q)
  );

  const filtered =
    activeFeedFilter === 'meetups' || activeFeedFilter === 'live'
      ? []
      : postsList
          .filter((p) => !isBlockedUid(p.authorUid))
          .filter((p) => {
            if (activeFeedFilter === 'public') return p.visibility === 'public';
            if (activeFeedFilter === 'followers') return p.visibility === 'followers';
            if (activeFeedFilter === 'mine') return p.authorUid === currentUser?.uid;
            return true;
          })
          .filter((p) => !q || `${p.authorName} ${p.authorUsername} ${p.text}`.toLowerCase().includes(q));

  void ensurePostEngagementsLoaded(filtered);
  if (activeFeedFilter === 'meetups' || activeFeedFilter === 'all') {
    void ensureMeetupRsvpsLoaded(filteredMeetups);
  }

  const activeLiveOnly = filteredLiveStreams.filter((s) => s.status === 'live');
  const showLiveHere = activeFeedFilter === 'live' || (activeFeedFilter === 'all' && activeLiveOnly.length > 0);
  const showMeetupsHere = activeFeedFilter === 'meetups' || (activeFeedFilter === 'all' && filteredMeetups.length > 0);
  const liveSig = showLiveHere ? getLiveStreamsSignature(activeFeedFilter === 'live' ? filteredLiveStreams : activeLiveOnly) : '';
  const meetupsSig = showMeetupsHere ? getMeetupsSignature(filteredMeetups) : '';
  const nextSig = `${getPostsListSignature(filtered, `${activeFeedFilter}:${q}:${timelineVisitPrevSec}`)}::M:${meetupsSig}::L:${liveSig}`;
  if (listEl.dataset.sig === nextSig) return;
  if (hasActiveVideoPlayback(listEl)) return;
  listEl.dataset.sig = nextSig;

  if (activeFeedFilter === 'live') {
    listEl.innerHTML = filteredLiveStreams.length
      ? filteredLiveStreams.map((s) => renderLiveStreamCardHtml(s)).join('')
      : `<div class="empty"><div class="empty-icon"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg></div><h2>${currentUser ? 'No live streams yet' : 'Sign in to watch &amp; host live streams'}</h2><p>${currentUser ? 'Tap Go Live to start a student study session, class, workshop, or creator Q&amp;A.' : 'Live classes, study rooms, and creator broadcasts appear after signing in with Google.'}</p></div>`;
    bindLiveStreamCardActions(listEl);
    return;
  }

  if (activeFeedFilter === 'meetups') {
    listEl.innerHTML = filteredMeetups.length
      ? filteredMeetups.map((m) => renderMeetupCardHtml(m)).join('')
      : `<div class="empty"><div class="empty-icon"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></div><h2>${currentUser ? 'No meetup events yet' : 'Sign in to view Meetups'}</h2><p>${currentUser ? 'Tap + Meetup to pin a Google Maps venue and invite friends.' : 'Meetup events load after signing in with Google.'}</p></div>`;
    bindMeetupCardActions(listEl);
    return;
  }

  const liveHtml = showLiveHere
    ? activeLiveOnly.slice(0, 2).map((s) => renderLiveStreamCardHtml(s)).join('')
    : '';
  const meetupsHtml = showMeetupsHere
    ? filteredMeetups.slice(0, 3).map((m) => renderMeetupCardHtml(m)).join('')
    : '';
  const postsHtml = filtered.map((p) => renderPostCardHtml(p, true)).join('');

  listEl.innerHTML =
    liveHtml || meetupsHtml || postsHtml
      ? `${liveHtml}${meetupsHtml}${postsHtml}`
      : `<div class="empty"><div class="empty-icon"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/></svg></div><h2>${currentUser ? 'No posts yet' : 'Sign in to view Timeline'}</h2><p>${currentUser ? 'Share a public or followers-only update, photo, or video.' : 'Timeline posts load after signing in with Google.'}</p></div>`;

  bindLiveStreamCardActions(listEl);
  bindMeetupCardActions(listEl);
  bindPostCardActions(listEl);
}

async function renderTimeline(queryText = '', skipFetch = false): Promise<void> {
  void warmBackendHealth();
  if (currentUser && !skipFetch) {
    followerPostsCache = await fetchFollowerFeedPosts(currentUser.uid, followingList);
    rebuildMergedPosts();
  }
  const counts = getTimelineCounts();

  const feedMode = getVideoFeedPlaybackMode();
  contentEl.innerHTML = `
    <h2 style="font-size:19px;margin:2px 0 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">${escapeHtml(t('timelineTitle'))}
      <span style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn live-go-btn" id="timeline-go-live-btn"><span class="live-stream-dot is-live" aria-hidden="true"></span>Go Live</button>
        <button type="button" class="btn ${feedMode === 'autoplay' ? 'is-active' : ''}" id="timeline-autoplay-toggle" aria-pressed="${feedMode === 'autoplay' ? 'true' : 'false'}" title="Toggle video Auto-Play or Data Saver">${feedMode === 'autoplay' ? 'Auto-Play' : 'Data Saver'}</button>
        <button type="button" class="btn" id="timeline-host-meetup-btn" style="padding:6px 11px;font-size:12px">+ Meetup</button>
        <button class="icon-btn" id="timeline-refresh" aria-label="Refresh">
          <svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
        </button>
      </span>
    </h2>
    <div class="profile-tabs" style="margin-bottom:14px;gap:16px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch">
      <button class="${activeFeedFilter === 'all' ? 'selected' : ''}" data-feed-filter="all">All (${counts.all})</button>
      <button class="${activeFeedFilter === 'live' ? 'selected' : ''}" data-feed-filter="live">Live (${counts.live})</button>
      <button class="${activeFeedFilter === 'public' ? 'selected' : ''}" data-feed-filter="public">${escapeHtml(t('publicOpt'))} (${counts.pub})</button>
      <button class="${activeFeedFilter === 'followers' ? 'selected' : ''}" data-feed-filter="followers">${escapeHtml(t('followersOpt'))} (${counts.fol})</button>
      <button class="${activeFeedFilter === 'mine' ? 'selected' : ''}" data-feed-filter="mine">Mine (${counts.mine})</button>
      <button class="${activeFeedFilter === 'meetups' ? 'selected' : ''}" data-feed-filter="meetups">Meetups (${counts.meetups})</button>
    </div>
    <form id="post-form" class="post-composer-card">
      <input id="post-input" placeholder="${currentUser ? escapeHtml(t('postPlaceholder')) : 'Sign in with Google to post...'}" maxlength="${POST_MAX}" style="width:100%;border:1px solid var(--line);border-radius:12px;background:var(--surface-soft);padding:13px 14px;font:inherit;outline:0">
      <input id="post-photo-camera-input" type="file" accept="image/*" capture="environment" style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0">
      <input id="post-photo-input" type="file" accept="image/*" style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0">
      <input id="post-video-camera-input" type="file" accept="video/mp4,video/quicktime,video/webm,video/x-m4v,video/3gpp,video/*" capture="environment" style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0">
      <input id="post-video-input" type="file" accept="video/mp4,video/quicktime,video/webm,video/x-m4v,video/3gpp,video/*" style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0">
      <div id="post-photo-selected" style="display:none"></div>
      <div id="post-video-selected" style="display:none"></div>
      <div id="post-video-progress" style="display:none;margin-top:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#26312b">
          <span id="post-video-progress-label">${escapeHtml(t('uploadingVideo'))}</span>
          <button type="button" class="more" id="post-video-cancel-btn" style="color:#c93b3b;font-size:12px">${escapeHtml(t('cancelUploadBtn'))}</button>
        </div>
        <div class="video-progress-track"><div id="post-video-progress-fill" class="video-progress-fill"></div></div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <select id="post-visibility" aria-label="Post visibility" style="border:1px solid #d8dedb;border-radius:9px;padding:6px 10px;background:#fff;font:inherit;font-size:12px">
            <option value="public">${escapeHtml(t('publicOpt'))}</option>
            <option value="followers">${escapeHtml(t('followersOpt'))}</option>
          </select>
          <button type="button" class="btn" id="post-photo-pick-btn" style="padding:6px 11px;font-size:12px;display:inline-flex;align-items:center;gap:5px;cursor:pointer">
            <svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            Photo
          </button>
          <button type="button" class="btn" id="post-video-pick-btn" style="padding:6px 11px;font-size:12px;display:inline-flex;align-items:center;gap:5px;cursor:pointer">
            <svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
            ${escapeHtml(t('addVideoBtn'))}
          </button>
        </div>
        <button class="btn primary" id="post-submit-btn" type="submit">${escapeHtml(t('postButton'))}</button>
      </div>
      <div style="font-size:11px;color:#78847d;margin-top:5px">${escapeHtml(t('videoLimitBadge'))}</div>
    </form>
    <div id="timeline-feed-list"></div>`;

  renderTimelineListOnly(queryText);

  let selectedPhotoDataUrl: string | null = null;
  let selectedVideo: ProbedVideoInfo | null = null;
  let selectedPreviewUrl: string | null = null;
  let activeUploadController: AbortController | null = null;

  const photoCameraInputEl = document.getElementById('post-photo-camera-input') as HTMLInputElement | null;
  const photoInputEl = document.getElementById('post-photo-input') as HTMLInputElement | null;
  const photoSelectedEl = document.getElementById('post-photo-selected');
  const videoCameraInputEl = document.getElementById('post-video-camera-input') as HTMLInputElement | null;
  const videoInputEl = document.getElementById('post-video-input') as HTMLInputElement | null;
  const videoSelectedEl = document.getElementById('post-video-selected');
  const videoProgressEl = document.getElementById('post-video-progress');
  const videoProgressLabelEl = document.getElementById('post-video-progress-label');
  const videoProgressFillEl = document.getElementById('post-video-progress-fill');
  const submitBtn = document.getElementById('post-submit-btn') as HTMLButtonElement | null;
  const videoPickLabel = document.getElementById('post-video-pick-btn');
  const photoPickLabel = document.getElementById('post-photo-pick-btn');

  photoPickLabel?.addEventListener('click', () => {
    if (!currentUser || !publicProfile) {
      requireSignedInModal('attach a photo');
      return;
    }
    openMediaSourceChooser({
      title: 'Add Photo',
      cameraLabel: 'Take Photo',
      galleryLabel: 'Choose from Gallery',
      cameraInputId: 'post-photo-camera-input',
      galleryInputId: 'post-photo-input',
      kind: 'photo',
    });
  });

  videoPickLabel?.addEventListener('click', () => {
    if (!currentUser || !publicProfile) {
      requireSignedInModal('upload a video');
      return;
    }
    openMediaSourceChooser({
      title: 'Add Video',
      cameraLabel: 'Record Video',
      galleryLabel: 'Choose from Gallery',
      cameraInputId: 'post-video-camera-input',
      galleryInputId: 'post-video-input',
      kind: 'video',
    });
  });

  const clearSelectedPhoto = () => {
    selectedPhotoDataUrl = null;
    if (photoInputEl) photoInputEl.value = '';
    if (photoCameraInputEl) photoCameraInputEl.value = '';
    if (photoSelectedEl) {
      photoSelectedEl.style.display = 'none';
      photoSelectedEl.innerHTML = '';
    }
  };

  const clearSelectedVideo = (resetInput = true) => {
    selectedVideo = null;
    if (selectedPreviewUrl) {
      URL.revokeObjectURL(selectedPreviewUrl);
      selectedPreviewUrl = null;
    }
    if (resetInput && videoInputEl) videoInputEl.value = '';
    if (resetInput && videoCameraInputEl) videoCameraInputEl.value = '';
    if (videoSelectedEl) {
      videoSelectedEl.style.display = 'none';
      videoSelectedEl.innerHTML = '';
    }
  };

  const handlePostPhotoInput = async (inputEl: HTMLInputElement | null) => {
    const file = inputEl?.files?.[0];
    if (!file || !inputEl) return;
    if (!currentUser || !publicProfile) {
      inputEl.value = '';
      requireSignedInModal('attach a photo');
      return;
    }
    try {
      const dataUrl = await compressMediaImageFile(file);
      clearSelectedVideo();
      selectedPhotoDataUrl = dataUrl;
      if (photoSelectedEl) {
        photoSelectedEl.style.display = 'block';
        photoSelectedEl.innerHTML = `
          <div class="video-picker-chip">
            <div style="font-weight:750;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:250px">${escapeHtml(file.name)}</div>
            <button type="button" class="more" id="post-photo-remove-btn" style="color:#c93b3b;font-size:12px;flex:none">Remove</button>
          </div>
          <img class="post-image-preview" src="${escapeHtml(dataUrl)}" alt="Photo preview">`;
        document.getElementById('post-photo-remove-btn')?.addEventListener('click', clearSelectedPhoto);
      }
    } catch (err) {
      clearSelectedPhoto();
      toast(err instanceof Error ? err.message : 'Unable to attach photo');
    }
  };

  const handlePostVideoInput = async (inputEl: HTMLInputElement | null) => {
    const file = inputEl?.files?.[0];
    if (!file || !inputEl) return;
    if (!currentUser || !publicProfile) {
      inputEl.value = '';
      requireSignedInModal('upload a video');
      return;
    }
    try {
      const probed = await validateAndProbeVideo(file);
      clearSelectedPhoto();
      clearSelectedVideo(false);
      selectedVideo = probed;
      selectedPreviewUrl = URL.createObjectURL(probed.file);
      const durText = probed.durationSec > 0 ? ` · ${formatVideoDuration(probed.durationSec)}` : '';
      const codecHint = getCodecCompatibilityHint(file.name, probed.mimeType || file.type);
      if (videoSelectedEl) {
        videoSelectedEl.style.display = 'block';
        videoSelectedEl.innerHTML = `
          <div class="video-picker-chip">
            <div style="min-width:0">
              <div style="font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:250px">${escapeHtml(file.name)}</div>
              <div style="color:#65726b;font-size:11px">${escapeHtml(formatBytesHuman(file.size))}${escapeHtml(durText)}</div>
            </div>
            <button type="button" class="more" id="post-video-remove-btn" style="color:#c93b3b;font-size:12px;flex:none">${escapeHtml(t('removeVideoBtn'))}</button>
          </div>
          ${codecHint ? `<div class="video-codec-hint">${escapeHtml(codecHint)}</div>` : ''}
          <div class="video-post-frame" style="margin-top:6px">
            <video class="video-post-player" style="max-height:240px" controls muted playsinline preload="metadata"${isValidMediaImageUrl(probed.posterDataUrl) ? ` poster="${escapeHtml(probed.posterDataUrl)}"` : ''} src="${escapeHtml(selectedPreviewUrl)}"></video>
          </div>`;
        document.getElementById('post-video-remove-btn')?.addEventListener('click', () => clearSelectedVideo(true));
      }
    } catch (err) {
      clearSelectedVideo(true);
      toast(err instanceof Error ? err.message : t('videoTooLargeOrLong'));
    }
  };

  photoCameraInputEl?.addEventListener('change', () => {
    void handlePostPhotoInput(photoCameraInputEl);
  });
  photoInputEl?.addEventListener('change', () => {
    void handlePostPhotoInput(photoInputEl);
  });
  videoCameraInputEl?.addEventListener('change', () => {
    void handlePostVideoInput(videoCameraInputEl);
  });
  videoInputEl?.addEventListener('change', () => {
    void handlePostVideoInput(videoInputEl);
  });

  document.getElementById('post-video-cancel-btn')?.addEventListener('click', () => {
    activeUploadController?.abort();
  });

  document.getElementById('timeline-autoplay-toggle')?.addEventListener('click', (ev) => {
    const btn = ev.currentTarget as HTMLButtonElement;
    const nextMode = getVideoFeedPlaybackMode() === 'autoplay' ? 'saver' : 'autoplay';
    setVideoFeedPlaybackMode(nextMode);
    const isAuto = nextMode === 'autoplay';
    btn.classList.toggle('is-active', isAuto);
    btn.setAttribute('aria-pressed', isAuto ? 'true' : 'false');
    btn.textContent = isAuto ? 'Auto-Play' : 'Data Saver';
    if (!isAuto) {
      contentEl.querySelectorAll<HTMLVideoElement>('[data-video-frame] video').forEach((v) => {
        if (!v.paused) v.pause();
      });
      toast('Data Saver on — videos play when you tap');
    } else {
      toast('Auto-Play on — visible videos start muted');
    }
  });

  document.getElementById('timeline-go-live-btn')?.addEventListener('click', () => {
    openGoLiveModal();
  });

  document.getElementById('timeline-host-meetup-btn')?.addEventListener('click', () => {
    openHostMeetupModal();
  });

  document.getElementById('timeline-refresh')?.addEventListener('click', () => {
    void renderTimeline(searchInputEl.value);
  });

  contentEl.querySelectorAll<HTMLButtonElement>('[data-feed-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFeedFilter = (btn.dataset.feedFilter as typeof activeFeedFilter) || 'all';
      contentEl.querySelectorAll<HTMLButtonElement>('[data-feed-filter]').forEach((b) => {
        b.classList.toggle('selected', b.dataset.feedFilter === activeFeedFilter);
      });
      renderTimelineListOnly(searchInputEl.value);
    });
  });

  document.getElementById('post-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser || !publicProfile) {
      requireSignedInModal('publish a post');
      return;
    }
    const input = document.getElementById('post-input') as HTMLInputElement;
    const visSelect = document.getElementById('post-visibility') as HTMLSelectElement;
    const text = input.value.trim();
    if (!text && !selectedVideo && !selectedPhotoDataUrl) {
      toast('Write something or attach a photo or video first');
      return;
    }

    const visibility = visSelect.value === 'followers' ? 'followers' : 'public';
    if (submitBtn) submitBtn.disabled = true;
    if (videoPickLabel) videoPickLabel.style.pointerEvents = 'none';
    if (photoPickLabel) photoPickLabel.style.pointerEvents = 'none';

    try {
      if (selectedVideo) {
        activeUploadController = new AbortController();
        if (videoProgressEl) videoProgressEl.style.display = 'block';
        if (videoProgressFillEl) videoProgressFillEl.style.width = '0%';
        if (videoProgressLabelEl) {
          videoProgressLabelEl.textContent = `${t('uploadingVideo')} 0% (0 B / ${formatBytesHuman(selectedVideo.file.size)})`;
        }

        const uploaded = await uploadVideoChunked(selectedVideo, {
          signal: activeUploadController.signal,
          onProgress: ({ uploadedBytes, totalBytes, percent, bytesPerSec, etaLabel }) => {
            if (videoProgressFillEl) videoProgressFillEl.style.width = `${percent}%`;
            if (videoProgressLabelEl) {
              const speed = bytesPerSec ? formatUploadSpeed(bytesPerSec) : '';
              videoProgressLabelEl.textContent = `${t('uploadingVideo')} ${percent}%${speed ? ` · ${speed}` : ''}${etaLabel ? ` · ${etaLabel}` : ''} (${formatBytesHuman(uploadedBytes)} / ${formatBytesHuman(totalBytes)})`;
            }
          },
        });

        await createPost(publicProfile, text, visibility, {
          videoUrl:
            uploaded.r2PublicUrl && uploaded.r2PublicUrl.startsWith('https://')
              ? uploaded.r2PublicUrl
              : uploaded.streamUrl,
          videoMime: uploaded.mimeType,
          videoSize: uploaded.size,
          videoDurationSec: uploaded.durationSec,
          videoPosterDataUrl: selectedVideo.posterDataUrl,
          videoDriveFileId: uploaded.driveFileId,
        });
        input.value = '';
        clearSelectedVideo();
        toast(t('videoReadyToast'));
      } else if (selectedPhotoDataUrl) {
        await createPost(publicProfile, text, visibility, null, selectedPhotoDataUrl);
        input.value = '';
        clearSelectedPhoto();
        toast(visibility === 'followers' ? 'Followers-only photo published' : 'Photo post published');
      } else {
        await createPost(publicProfile, text, visibility);
        input.value = '';
        toast(visibility === 'followers' ? 'Followers-only post published' : 'Post published');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        toast(t('videoUploadCancelled'));
      } else {
        console.error('Post/media publish error:', err);
        let displayMsg = err instanceof Error ? err.message : 'Could not publish post';
        if (displayMsg.startsWith('{')) {
          try {
            const parsed = JSON.parse(displayMsg) as {
              error?: string;
              operationType?: string;
              path?: string;
            };
            if (parsed.error) {
              displayMsg = parsed.path
                ? `${parsed.error} (${parsed.operationType || 'write'} ${parsed.path})`
                : parsed.error;
            }
          } catch {
            // Keep raw message if JSON parsing fails
          }
        }
        toast(displayMsg);
      }
    } finally {
      activeUploadController = null;
      if (videoProgressEl) videoProgressEl.style.display = 'none';
      if (submitBtn) submitBtn.disabled = false;
      if (videoPickLabel) videoPickLabel.style.pointerEvents = '';
      if (photoPickLabel) photoPickLabel.style.pointerEvents = '';
    }
  });
}

function openCreateGroupModal(): void {
  if (!currentUser || !publicProfile) {
    requireSignedInModal('create a group chat');
    return;
  }
  const candidates = publicProfiles.filter(
    (p) => p.uid !== currentUser?.uid && !isBlockedUid(p.uid)
  );
  if (!candidates.length) {
    toast('No other members available to add yet');
    return;
  }

  openModal(`
    <h2>${escapeHtml(t('newGroup'))}</h2>
    <p>Create a persistent group chat (up to 20 members).</p>
    <form id="group-create-form" style="text-align:left;margin-top:14px">
      <input id="group-title-input" maxlength="60" placeholder="Group name (e.g. Design Guild)" required style="width:100%;padding:10px 12px;border:1px solid #d8dedb;border-radius:10px;font:inherit;margin-bottom:12px">
      <div style="max-height:200px;overflow:auto;border:1px solid #edf0ee;border-radius:10px;padding:8px">
        ${candidates
          .map(
            (c) => `
            <label style="display:flex;align-items:center;gap:8px;padding:6px 4px;font-size:13px;cursor:pointer">
              <input type="checkbox" name="group-member" value="${escapeHtml(c.uid)}">
              <span><b>${escapeHtml(c.name)}</b> <span class="handle-short">@${escapeHtml(c.username)}</span></span>
            </label>`
          )
          .join('')}
      </div>
      <button class="btn primary" type="submit" style="width:100%;margin-top:14px">Create Group Chat</button>
    </form>
  `);

  document.getElementById('group-create-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!publicProfile || !currentUser) return;
    const titleInput = document.getElementById('group-title-input') as HTMLInputElement;
    const selectedUids = Array.from(
      document.querySelectorAll<HTMLInputElement>('input[name="group-member"]:checked')
    ).map((el) => el.value);

    const members = candidates.filter((c) => selectedUids.includes(c.uid)).slice(0, 19);
    if (!members.length) {
      toast('Select at least one member');
      return;
    }
    const chatId = await createGroupChat(publicProfile, titleInput.value, members);
    chatsList = await fetchMyChats(currentUser.uid);
    activeChat = chatsList.find((c) => c.id === chatId) ?? null;
    closeModal();
    await renderMessages();
    toast('Group chat created');
  });
}

function getChatDisplayTitle(chat: ChatRecord): string {
  if (chat.isGroup) return chat.title;
  if (chat.title && chat.title.includes(' & ') && privateProfile?.name) {
    const parts = chat.title.split(' & ');
    if (parts.length === 2) {
      return parts[0] === privateProfile.name ? parts[1] : parts[0];
    }
  }
  return chat.title || 'Conversation';
}

const CHAT_STICKER_LIST: Array<{ code: string; emoji: string; label: string }> = [
  { code: '[Sticker]Hello!', emoji: '👋', label: 'Hello!' },
  { code: '[Sticker]Thank you!', emoji: '🙏', label: 'Thank you!' },
  { code: '[Sticker]On my way!', emoji: '🏃', label: 'On my way!' },
  { code: '[Sticker]Great job!', emoji: '🎉', label: 'Great job!' },
  { code: '[Sticker]Let us talk!', emoji: '💬', label: "Let's talk!" },
  { code: '[Sticker]Deal!', emoji: '🤝', label: 'Deal!' },
];

const CHAT_QUICK_EMOJIS = ['👍', '❤️', '😂', '🔥', '🙏', '🎉', '👏', '🤝', '💡', '✨', '💯', '😍'];

type ChatPrefFlagKind = 'pinned' | 'muted' | 'archived' | 'locked' | 'unread';

function getChatPrefSet(kind: ChatPrefFlagKind, uid: string | undefined): Set<string> {
  if (!uid) return new Set();
  try {
    const raw = localStorage.getItem(`bitacorner_chat_${kind}_${uid}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveChatPrefSet(kind: ChatPrefFlagKind, uid: string | undefined, set: Set<string>): void {
  if (!uid) return;
  try {
    localStorage.setItem(`bitacorner_chat_${kind}_${uid}`, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota errors
  }
}

function toggleChatPrefFlag(kind: ChatPrefFlagKind, uid: string | undefined, chatId: string): boolean {
  if (!uid) return false;
  const set = getChatPrefSet(kind, uid);
  let nextState = false;
  if (set.has(chatId)) {
    set.delete(chatId);
    nextState = false;
  } else {
    set.add(chatId);
    nextState = true;
  }
  saveChatPrefSet(kind, uid, set);
  return nextState;
}

function isGhostModeEnabled(uid: string | undefined): boolean {
  if (!uid) return false;
  try {
    return localStorage.getItem(`bitacorner_chat_ghost_${uid}`) === '1';
  } catch {
    return false;
  }
}

function setGhostModeEnabled(uid: string | undefined, enabled: boolean): void {
  if (!uid) return;
  try {
    localStorage.setItem(`bitacorner_chat_ghost_${uid}`, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota errors
  }
}

interface ChatVaultPinConfig {
  salt: string;
  hash: string;
}

function getChatVaultPinConfig(uid: string | undefined): ChatVaultPinConfig | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(`bitacorner_chat_vault_${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ChatVaultPinConfig>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string' && parsed.salt && parsed.hash) {
      return { salt: parsed.salt, hash: parsed.hash };
    }
  } catch {
    // Ignore malformed vault config
  }
  return null;
}

function setChatVaultPinConfig(uid: string | undefined, pin: string): void {
  if (!uid || !isValidVaultPin(pin)) return;
  const salt = `${uid.slice(0, 8)}-${Date.now().toString(36)}`;
  const hash = hashVaultPin(pin, salt);
  try {
    localStorage.setItem(`bitacorner_chat_vault_${uid}`, JSON.stringify({ salt, hash }));
  } catch {
    // Ignore storage quota errors
  }
}

function getStoredRecord<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function setStoredRecord<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function getChatWallpaper(uid: string | undefined, chatId: string): ChatWallpaperId {
  if (!uid) return 'default';
  const map = getStoredRecord<Record<string, ChatWallpaperId>>(`bc_chat_wp_${uid}`, {});
  const val = map[chatId];
  return CHAT_WALLPAPERS.some((w) => w.id === val) ? val : 'default';
}

function setChatWallpaper(uid: string | undefined, chatId: string, wp: ChatWallpaperId): void {
  if (!uid) return;
  const map = getStoredRecord<Record<string, ChatWallpaperId>>(`bc_chat_wp_${uid}`, {});
  map[chatId] = wp;
  setStoredRecord(`bc_chat_wp_${uid}`, map);
}

function getChatTone(uid: string | undefined, chatId: string): ChatToneId {
  if (!uid) return 'default';
  const map = getStoredRecord<Record<string, ChatToneId>>(`bc_chat_tone_${uid}`, {});
  const val = map[chatId];
  return CHAT_TONES.some((t) => t.id === val) ? val : 'default';
}

function setChatTone(uid: string | undefined, chatId: string, tone: ChatToneId): void {
  if (!uid) return;
  const map = getStoredRecord<Record<string, ChatToneId>>(`bc_chat_tone_${uid}`, {});
  map[chatId] = tone;
  setStoredRecord(`bc_chat_tone_${uid}`, map);
}

function playChatAlertTone(toneId: ChatToneId): void {
  const spec = getChatToneSpec(toneId);
  if (spec.id === 'silent') return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && spec.vibratePattern.length) {
      navigator.vibrate(spec.vibratePattern);
    }
  } catch {
    // Ignore vibration unsupported errors
  }
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx || !spec.frequencies.length) return;
    const ctx = new AudioCtx();
    const startAt = ctx.currentTime;
    spec.frequencies.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt + idx * 0.11);
      gain.gain.setValueAtTime(0.001, startAt + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, startAt + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + idx * 0.11 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt + idx * 0.11);
      osc.stop(startAt + idx * 0.11 + 0.13);
    });
    window.setTimeout(() => void ctx.close().catch(() => {}), 800);
  } catch {
    // Ignore AudioContext restrictions prior to gesture
  }
}

function getMsgFlagSet(kind: 'starred' | 'hidden', uid: string | undefined, chatId: string): Set<string> {
  if (!uid) return new Set();
  const arr = getStoredRecord<string[]>(`bc_msg_${kind}_${uid}_${chatId}`, []);
  return Array.isArray(arr) ? new Set(arr.filter((v): v is string => typeof v === 'string')) : new Set();
}

function setMsgFlagSet(kind: 'starred' | 'hidden', uid: string | undefined, chatId: string, set: Set<string>): void {
  if (!uid) return;
  setStoredRecord(`bc_msg_${kind}_${uid}_${chatId}`, Array.from(set));
}

function getMsgReactionsMap(uid: string | undefined, chatId: string): Record<string, string[]> {
  if (!uid) return {};
  return getStoredRecord<Record<string, string[]>>(`bc_msg_react_${uid}_${chatId}`, {});
}

function toggleMsgReaction(uid: string | undefined, chatId: string, msgId: string, emoji: string): string[] {
  if (!uid) return [];
  const map = getMsgReactionsMap(uid, chatId);
  const current = Array.isArray(map[msgId]) ? [...map[msgId]] : [];
  const idx = current.indexOf(emoji);
  if (idx >= 0) {
    current.splice(idx, 1);
  } else {
    current.push(emoji);
  }
  if (current.length) {
    map[msgId] = current;
  } else {
    delete map[msgId];
  }
  setStoredRecord(`bc_msg_react_${uid}_${chatId}`, map);
  return current;
}

function getVoiceFxMap(uid: string | undefined, chatId: string): Record<string, VoiceEffectId> {
  if (!uid) return {};
  return getStoredRecord<Record<string, VoiceEffectId>>(`bc_msg_vfx_${uid}_${chatId}`, {});
}

function setVoiceFx(uid: string | undefined, chatId: string, msgId: string, fx: VoiceEffectId): void {
  if (!uid) return;
  const map = getVoiceFxMap(uid, chatId);
  map[msgId] = fx;
  setStoredRecord(`bc_msg_vfx_${uid}_${chatId}`, map);
}

function getScheduledMessagesQueue(uid: string | undefined): ScheduledChatMessage[] {
  if (!uid) return [];
  const list = getStoredRecord<ScheduledChatMessage[]>(`bc_chat_sched_${uid}`, []);
  return Array.isArray(list) ? list : [];
}

function saveScheduledMessagesQueue(uid: string | undefined, list: ScheduledChatMessage[]): void {
  if (!uid) return;
  setStoredRecord(`bc_chat_sched_${uid}`, list);
}

function getAutoReplyRule(uid: string | undefined): AutoReplyRule {
  if (!uid) {
    return { enabled: false, message: DEFAULT_AUTO_REPLY_MESSAGE, scope: 'direct', enabledAtMs: 0 };
  }
  const saved = getStoredRecord<Partial<AutoReplyRule>>(`bc_chat_autoreply_${uid}`, {});
  return {
    enabled: Boolean(saved.enabled),
    message: typeof saved.message === 'string' && saved.message.trim() ? saved.message : DEFAULT_AUTO_REPLY_MESSAGE,
    scope: saved.scope === 'all' ? 'all' : 'direct',
    enabledAtMs: typeof saved.enabledAtMs === 'number' ? saved.enabledAtMs : 0,
  };
}

function saveAutoReplyRule(uid: string | undefined, rule: AutoReplyRule): void {
  if (!uid) return;
  setStoredRecord(`bc_chat_autoreply_${uid}`, rule);
}

function exportChatHistoryFile(chat: ChatRecord, messages: ChatMessageRecord[]): void {
  const title = getChatDisplayTitle(chat);
  const content = formatChatExportText(
    title,
    messages.map((m) => ({
      senderUsername: m.senderUsername,
      text: m.text,
      createdLabel: `${formatMessageDayLabel(m.createdAt)} ${formatTime(m.createdAt)}`,
      hasImage: isValidMediaImageUrl(m.imageDataUrl),
      hasAudio: isValidMediaAudioUrl(m.audioDataUrl),
      audioDurationSec: m.audioDurationSec,
    }))
  );
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'chat';
  a.href = url;
  a.download = `bitacorner-${safeName}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(`Exported ${messages.length} messages`);
}

function applyAudioEffectToElement(audioEl: HTMLAudioElement, fxId: VoiceEffectId): void {
  const spec = getVoiceEffectSpec(fxId);
  audioEl.playbackRate = spec.playbackRate;
  (audioEl as HTMLAudioElement & { preservesPitch?: boolean; webkitPreservesPitch?: boolean; mozPreservesPitch?: boolean }).preservesPitch = spec.preservesPitch;
  (audioEl as HTMLAudioElement & { webkitPreservesPitch?: boolean }).webkitPreservesPitch = spec.preservesPitch;
  (audioEl as HTMLAudioElement & { mozPreservesPitch?: boolean }).mozPreservesPitch = spec.preservesPitch;
}

function attachLongPressHandler(el: HTMLElement, onLongPress: () => void): void {
  let pressTimer: number | null = null;
  let moved = false;
  const clear = () => {
    if (pressTimer !== null) {
      window.clearTimeout(pressTimer);
      pressTimer = null;
    }
  };
  el.addEventListener('touchstart', () => {
    moved = false;
    clear();
    pressTimer = window.setTimeout(() => {
      if (!moved) {
        onLongPress();
      }
    }, 550);
  }, { passive: true });
  el.addEventListener('touchmove', () => {
    moved = true;
    clear();
  }, { passive: true });
  el.addEventListener('touchend', clear, { passive: true });
  el.addEventListener('touchcancel', clear, { passive: true });
}

function handleIncomingChatMessageEffects(chat: ChatRecord, msgs: ChatMessageRecord[]): void {
  if (!currentUser || !publicProfile) return;
  const latest = msgs.reduce<ChatMessageRecord | null>((acc, m) => {
    if (!acc) return m;
    return getTimestampMs(m.createdAt) >= getTimestampMs(acc.createdAt) ? m : acc;
  }, null);
  if (!latest || latest.id.startsWith('pending-') || latest.pending) return;
  if (latest.senderUid === currentUser.uid) return;
  const isNew = !seenIncomingAlertMsgIds.has(latest.id);
  seenIncomingAlertMsgIds.add(latest.id);
  const latestMs = getTimestampMs(latest.createdAt);
  if (isNew && latestMs >= inboxSessionBootMs - 2000) {
    const muted = getChatPrefSet('muted', currentUser.uid).has(chat.id);
    if (!muted && !isGhostModeEnabled(currentUser.uid) && activeChat?.id !== chat.id) {
      playChatAlertTone(getChatTone(currentUser.uid, chat.id));
    }
  }
  const rule = getAutoReplyRule(currentUser.uid);
  if (
    shouldTriggerAutoReply(rule, {
      chatId: chat.id,
      isGroup: chat.isGroup,
      latestIncomingId: latest.id,
      latestIncomingMs: latestMs,
      repliedMessageIds: autoRepliedMessageIds,
      lastAutoReplyAtMsByChat,
      nowMs: Date.now(),
      isSelf: latest.senderUid === currentUser.uid,
    })
  ) {
    autoRepliedMessageIds.add(latest.id);
    lastAutoReplyAtMsByChat[chat.id] = Date.now();
    void sendChatMessage(chat, publicProfile, rule.message.trim()).then(() => {
      toast(`Auto-reply sent to ${getChatDisplayTitle(chat)}`);
    }).catch(() => {});
  }
}

async function processDueScheduledMessages(): Promise<void> {
  if (!currentUser || !publicProfile || scheduledFlushInProgress) return;
  const queue = getScheduledMessagesQueue(currentUser.uid);
  if (!queue.length) return;
  const nowMs = Date.now();
  const due = getDueScheduledMessages(queue, nowMs);
  if (!due.length) return;
  scheduledFlushInProgress = true;
  try {
    const remaining = queue.filter((item) => !due.some((d) => d.id === item.id));
    saveScheduledMessagesQueue(currentUser.uid, remaining);
    let sentCount = 0;
    for (const item of due) {
      const targetChat = chatsList.find((c) => c.id === item.chatId);
      if (!targetChat) continue;
      try {
        await sendChatMessage(targetChat, publicProfile, item.text);
        targetChat.lastMessage = item.text.slice(0, REQUEST_MESSAGE_MAX);
        sentCount += 1;
      } catch {
        // Restore failed item so user can retry from queue
        const latestQueue = getScheduledMessagesQueue(currentUser.uid);
        saveScheduledMessagesQueue(currentUser.uid, [...latestQueue, { ...item, sendAtMs: nowMs + 60_000 }]);
      }
    }
    if (sentCount > 0) {
      toast(sentCount === 1 ? 'Scheduled message sent' : `${sentCount} scheduled messages sent`);
      lastInboxRenderSignature = '';
      if (activeTab === 'Chat' && !activeChat) {
        void renderMessages(searchInputEl.value, true);
      }
    }
  } finally {
    scheduledFlushInProgress = false;
  }
}

const TYPING_STALE_MS = 8500;

function getChatDraftsMap(uid: string | undefined): Record<string, string> {
  if (!uid) return {};
  try {
    const raw = localStorage.getItem(`bc_chat_drafts_v1_${uid}`);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
  } catch {
    // Ignore malformed localStorage drafts
  }
  return {};
}

function getChatDraft(uid: string | undefined, chatId: string): string {
  const map = getChatDraftsMap(uid);
  const val = map[chatId];
  return typeof val === 'string' ? val : '';
}

function setChatDraft(uid: string | undefined, chatId: string, text: string): void {
  if (!uid) return;
  const map = getChatDraftsMap(uid);
  if (text.trim().length > 0) {
    map[chatId] = text;
  } else {
    delete map[chatId];
  }
  try {
    localStorage.setItem(`bc_chat_drafts_v1_${uid}`, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function getChatTypingStatus(
  chat: ChatRecord,
  selfUid?: string
): { label: string; isRecording: boolean } | null {
  const receipts = chatReceiptsMap.get(chat.id) ?? [];
  const now = Date.now();
  const active = receipts
    .filter((r) => {
      if (r.uid === selfUid) return false;
      if (r.typingActivity !== 'typing' && r.typingActivity !== 'recording') return false;
      const tsMs = getTimestampMs(r.typingAt);
      return tsMs > 0 && now - tsMs <= TYPING_STALE_MS;
    })
    .sort((a, b) => getTimestampMs(b.typingAt) - getTimestampMs(a.typingAt))[0];

  if (!active) return null;
  const isRecording = active.typingActivity === 'recording';
  if (!chat.isGroup) {
    return {
      label: isRecording ? 'recording voice...' : 'typing...',
      isRecording,
    };
  }
  const peer = publicProfiles.find((p) => p.uid === active.uid);
  const who = peer?.username ? `@${peer.username}` : 'Someone';
  return {
    label: isRecording ? `${who} is recording voice...` : `${who} is typing...`,
    isRecording,
  };
}

function renderTypingIndicatorHtml(label: string): string {
  return `<span class="chat-live-typing"><span class="chat-typing-dots" aria-hidden="true"><span></span><span></span><span></span></span>${escapeHtml(label)}</span>`;
}

function pushTypingHeartbeat(chatId: string, state: TypingActivityState): void {
  if (!currentUser) return;
  if (state !== 'idle' && isGhostModeEnabled(currentUser.uid)) return;
  const now = Date.now();
  if (
    lastTypingHeartbeat &&
    lastTypingHeartbeat.chatId === chatId &&
    lastTypingHeartbeat.state === state &&
    (state === 'idle' || now - lastTypingHeartbeat.atMs < 3000)
  ) {
    return;
  }
  lastTypingHeartbeat = { chatId, state, atMs: now };
  void setChatTypingActivity(chatId, currentUser.uid, state);
}

function normalizeRecordedAudioDataUrl(rawDataUrl: string): string {
  const commaIdx = rawDataUrl.indexOf(',');
  if (commaIdx < 0) return '';
  const header = rawDataUrl.slice(0, commaIdx).toLowerCase();
  const base64 = rawDataUrl.slice(commaIdx + 1).replace(/\s+/g, '');
  let subtype = 'webm';
  if (header.includes('audio/mp4') || header.includes('audio/aac') || header.includes('audio/x-m4a')) {
    subtype = 'mp4';
  } else if (header.includes('audio/ogg')) {
    subtype = 'ogg';
  } else if (header.includes('audio/mpeg') || header.includes('audio/mp3')) {
    subtype = 'mpeg';
  } else if (header.includes('audio/wav')) {
    subtype = 'wav';
  }
  return `data:audio/${subtype};base64,${base64}`;
}

function renderChatMessageContentHtml(
  text: string,
  imageDataUrl?: string,
  audioDataUrl?: string,
  audioDurationSec?: number,
  msgId?: string,
  activeVoiceFx: VoiceEffectId = 'normal'
): string {
  const parts: string[] = [];
  if (isValidMediaImageUrl(imageDataUrl)) {
    parts.push(
      `<img class="chat-photo" src="${escapeHtml(imageDataUrl!)}" alt="Chat photo" loading="lazy" data-lightbox-img="${escapeHtml(imageDataUrl!)}" data-lightbox-caption="Chat photo">`
    );
  }
  if (isValidMediaAudioUrl(audioDataUrl)) {
    const durLabel =
      typeof audioDurationSec === 'number' && audioDurationSec > 0
        ? formatVideoDuration(audioDurationSec)
        : 'Voice';
    const fxButtons = msgId
      ? VOICE_EFFECTS.map(
          (fx) =>
            `<button type="button" class="chat-voice-fx-btn ${activeVoiceFx === fx.id ? 'active' : ''}" data-voice-fx-msg="${escapeHtml(msgId)}" data-voice-fx-id="${fx.id}">${escapeHtml(fx.label)}</button>`
        ).join('')
      : '';
    parts.push(`
      <div class="chat-voice-card">
        <div class="chat-voice-head">
          <span>Voice Note</span>
          <span>${escapeHtml(durLabel)}</span>
        </div>
        <audio controls preload="metadata" data-voice-audio-id="${escapeHtml(msgId || '')}" data-voice-active-fx="${activeVoiceFx}" src="${escapeHtml(audioDataUrl!)}"></audio>
        <div class="chat-voice-controls">
          <div class="chat-voice-effects">${fxButtons}</div>
          <a class="chat-voice-dl" href="${escapeHtml(audioDataUrl!)}" download="bitacorner-voice-${escapeHtml(msgId || 'note')}.webm">Save</a>
        </div>
      </div>`);
  }
  const rawText = (text || '').trim();
  if (rawText) {
    const quoteParsed = parseQuotedMessageText(rawText);
    const fwdParsed = parseForwardedMessageText(quoteParsed.body);
    if (quoteParsed.quote) {
      parts.push(
        `<div class="chat-quote-card"><span class="chat-quote-sender">@${escapeHtml(quoteParsed.quote.sender)}</span><span class="chat-quote-snippet">${escapeHtml(quoteParsed.quote.snippet)}</span></div>`
      );
    }
    if (fwdParsed.forwardedFrom) {
      parts.push(`<div class="chat-forwarded-label">Forwarded from ${escapeHtml(fwdParsed.forwardedFrom)}</div>`);
    }
    const cleanText = fwdParsed.body;
    const bcMeetUrlMatch = cleanText.match(/https?:\/\/[^\s]*[?&]meet=[a-z0-9][a-z0-9-]{7,47}[^\s]*/i);
    const bcMeetRoomId = bcMeetUrlMatch ? extractMeetingRoomId(bcMeetUrlMatch[0]) : null;
    const bcMeetTitle = bcMeetUrlMatch ? extractMeetingTitleFromUrl(bcMeetUrlMatch[0]) : '';
    const placeMatch = cleanText.match(/^Meetup location:\s*(.+)$/);
    const driveMatch = cleanText.match(/^Drive file:\s*(.+?)\s*\|\s*(https:\/\/(?:drive|docs)\.google\.com\/[^\s]+)$/i);
    const matchedSticker = CHAT_STICKER_LIST.find((s) => s.code === cleanText);

    if (matchedSticker) {
      parts.push(`
        <div class="chat-sticker-card">
          <span style="font-size:24px;line-height:1">${matchedSticker.emoji}</span>
          <span>${escapeHtml(matchedSticker.label)}</span>
        </div>`);
    } else if (bcMeetRoomId) {
      parts.push(`
        <div class="chat-card">
          <div class="chat-card-title">${escapeHtml(bcMeetTitle || 'Bitacorner Meeting')}</div>
          <div class="chat-card-sub">Built-in video, audio, screen share &amp; chat — no sign-in needed.</div>
          <button type="button" class="chat-card-btn" data-join-bc-meet="${escapeHtml(bcMeetRoomId)}" data-join-bc-title="${escapeHtml(bcMeetTitle)}">Join Meeting</button>
        </div>`);
    } else if (placeMatch) {
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeMatch[1])}`;
      parts.push(`
        <div class="chat-card">
          <div class="chat-card-title">Meetup Location</div>
          <div class="chat-card-sub">${escapeHtml(placeMatch[1])}</div>
          <a class="chat-card-btn" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">Open in Maps</a>
        </div>`);
    } else if (driveMatch) {
      parts.push(`
        <div class="chat-card">
          <div class="chat-card-title">Google Drive File</div>
          <div class="chat-card-sub">${escapeHtml(driveMatch[1])}</div>
          <a class="chat-card-btn" href="${escapeHtml(driveMatch[2])}" target="_blank" rel="noopener noreferrer">Open File</a>
        </div>`);
    } else if (cleanText) {
      parts.push(`<div>${escapeHtml(cleanText)}</div>`);
    }
  }
  return parts.join('');
}

function formatMessageDayLabel(createdAt: Parameters<typeof getTimestampMs>[0]): string {
  const ms = getTimestampMs(createdAt);
  if (!ms) return 'Today';
  const msgDate = new Date(ms);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfMsg = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfMsg) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return msgDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: msgDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

function openNewDirectChatModal(): void {
  if (!currentUser || !publicProfile) {
    requireSignedInModal('start a private chat');
    return;
  }
  const candidates = publicProfiles
    .filter((p) => p.uid !== currentUser?.uid && !isBlockedUid(p.uid))
    .sort((a, b) => {
      const aFollow = isFollowingUid(a.uid) ? 1 : 0;
      const bFollow = isFollowingUid(b.uid) ? 1 : 0;
      if (aFollow !== bFollow) return bFollow - aFollow;
      const aOnline = getPresenceInfo(a).dotClass === 'online' ? 1 : 0;
      const bOnline = getPresenceInfo(b).dotClass === 'online' ? 1 : 0;
      if (aOnline !== bOnline) return bOnline - aOnline;
      return a.name.localeCompare(b.name);
    });

  if (!candidates.length) {
    toast('No other members available yet');
    return;
  }

  openModal(`
    <h2>New Private Chat</h2>
    <p>Pick a member to open a private 1-on-1 conversation.</p>
    <input id="new-chat-search-input" class="new-chat-search" placeholder="Search name, @username, or category...">
    <div id="new-chat-list" class="new-chat-list"></div>
  `);

  const searchInput = document.getElementById('new-chat-search-input') as HTMLInputElement | null;
  const listEl = document.getElementById('new-chat-list');

  const renderCandidates = (qText: string) => {
    if (!listEl) return;
    const cleanQ = qText.trim().toLowerCase();
    const matched = candidates.filter(
      (c) =>
        !cleanQ ||
        `${c.name} ${c.username} ${c.category || ''}`.toLowerCase().includes(cleanQ)
    );
    if (!matched.length) {
      listEl.innerHTML = `<p style="font-size:12px;color:var(--muted);text-align:center;padding:18px 8px">No matching members found.</p>`;
      return;
    }
    listEl.innerHTML = matched
      .slice(0, 40)
      .map((c) => {
        const photo = getMemberPhotoUrl(c.uid, c.photoUrl);
        return `
          <button type="button" class="new-chat-row" data-start-dm-uid="${escapeHtml(c.uid)}">
            <span style="display:flex;align-items:center;gap:10px;min-width:0">
              <span class="avatar-inline">${avatarHtml(c.name, photo)}</span>
              <span style="min-width:0">
                <b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(c.name)}</b>
                <small style="color:var(--muted)">@${escapeHtml(c.username)}${c.category ? ` · ${escapeHtml(c.category)}` : ''}</small>
              </span>
            </span>
            <span style="flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:2px">
              ${renderPresenceHtml(c)}
              <small style="color:var(--emerald-deep);font-weight:700">Message ›</small>
            </span>
          </button>`;
      })
      .join('');

    listEl.querySelectorAll<HTMLButtonElement>('[data-start-dm-uid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!currentUser || !publicProfile) return;
        const targetUid = btn.dataset.startDmUid;
        const target = candidates.find((p) => p.uid === targetUid);
        if (!target) return;
        btn.disabled = true;
        try {
          const chatId = await startOrOpenDirectChat(publicProfile, target);
          chatsList = await fetchMyChats(currentUser.uid);
          activeChat = chatsList.find((c) => c.id === chatId) ?? null;
          closeModal();
          await renderMessages();
        } catch (err) {
          btn.disabled = false;
          toast(err instanceof Error ? err.message : 'Could not open private chat');
        }
      });
    });
  };

  renderCandidates('');
  searchInput?.addEventListener('input', () => renderCandidates(searchInput.value));
}

async function renderMessages(queryText = '', skipFetch = false): Promise<void> {
  cleanupChatSubscription();

  if (activeChat && currentUser) {
    lastInboxRenderSignature = '';
    const chat = activeChat;
    const displayTitle = getChatDisplayTitle(chat);
    const peerProfile = getChatPeerProfile(chat);
    const isPinnedNow = getChatPrefSet('pinned', currentUser.uid).has(chat.id);
    const isMutedNow = getChatPrefSet('muted', currentUser.uid).has(chat.id);
    const activeWp = getChatWallpaper(currentUser.uid, chat.id);
    const initialDraft = getChatDraft(currentUser.uid, chat.id);
    const initialTyping = getChatTypingStatus(chat, currentUser.uid);
    let activeReplyRef: QuotedMessageRef | null = null;

    contentEl.innerHTML = `
      <div class="chat-thread-shell">
        <div class="chat-thread-header">
          <div class="chat-thread-header-top">
            <div class="chat-thread-peer">
              <button class="icon-btn chat-back-btn" id="chat-back-btn" aria-label="Back to messages">←</button>
              <span class="avatar-large chat-peer-avatar">${chat.isGroup ? 'G' : avatarHtml(displayTitle, getMemberPhotoUrl(peerProfile?.uid, peerProfile?.photoUrl))}</span>
              <div class="chat-peer-meta">
                ${
                  chat.isGroup
                    ? `<button type="button" id="chat-header-info" class="chat-header-info-btn">
                        <b class="chat-peer-name">${escapeHtml(displayTitle)}</b>
                        <div id="chat-group-subtitle" class="chat-peer-sub">${initialTyping ? renderTypingIndicatorHtml(initialTyping.label) : `${chat.participantIds.length} members · View ›`}</div>
                       </button>`
                    : `<button type="button" id="chat-header-info" class="chat-header-info-btn">
                        <b class="chat-peer-name">${escapeHtml(displayTitle)}</b>
                        <div id="chat-peer-status" class="chat-peer-status">${initialTyping ? renderTypingIndicatorHtml(initialTyping.label) : renderPresenceHtml(peerProfile)}</div>
                       </button>`
                }
              </div>
            </div>
            <div class="chat-thread-primary-actions">
              ${
                !chat.isGroup && peerProfile
                  ? `<button type="button" class="icon-btn chat-call-btn" id="chat-voice-call-btn" aria-label="Voice call ${escapeHtml(displayTitle)}" title="Voice call">
                       <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                     </button>
                     <button type="button" class="icon-btn chat-call-btn" id="chat-video-call-btn" aria-label="Video call ${escapeHtml(displayTitle)}" title="Video call">
                       <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
                     </button>`
                  : ''
              }
              <button type="button" class="icon-btn chat-more-icon-btn" id="chat-thread-more-btn" aria-label="Chat actions" title="More options">⋯</button>
            </div>
          </div>
          <div class="chat-thread-actions">
            <button type="button" class="btn btn-compact" id="chat-search-toggle-btn" title="Search conversation">Search</button>
            <button type="button" class="btn btn-compact" id="chat-create-meet-btn">+ Meet</button>
            <button type="button" class="btn btn-compact" id="chat-share-place-btn">+ Place</button>
            <button type="button" class="btn btn-compact" id="chat-share-drive-btn">+ Drive</button>
          </div>
        </div>
        ${isGhostModeEnabled(currentUser.uid) ? `<div class="inbox-ghost-banner"><span>Ghost Mode is ON · Read receipts and typing status hidden</span><button type="button" id="chat-thread-ghost-off">Turn off</button></div>` : ''}
        <div id="chat-thread-search-bar" class="chat-thread-search-bar" style="display:none">
          <input id="chat-thread-search-input" placeholder="Search messages in this chat...">
          <button type="button" class="btn btn-compact" id="chat-thread-search-clear">Close</button>
        </div>
        <div id="chat-messages-box" class="chat-thread ${activeWp !== 'default' ? `chat-wp-${activeWp}` : ''}">
          <div class="empty" style="padding:24px">Loading messages...</div>
        </div>
        <div class="chat-compose-wrap">
          <div id="chat-peer-typing-bar" class="chat-peer-typing-bar" style="display:${initialTyping ? 'flex' : 'none'}">${initialTyping ? renderTypingIndicatorHtml(initialTyping.label) : ''}</div>
          <div id="chat-reply-bar" class="chat-reply-bar" style="display:none">
            <div class="chat-reply-bar-text">
              <b id="chat-reply-bar-sender"></b>
              <span id="chat-reply-bar-snippet"></span>
            </div>
            <button type="button" class="btn btn-compact" id="chat-reply-cancel-btn" aria-label="Cancel reply">×</button>
          </div>
          <div id="chat-suggest-strip" class="chat-suggest-strip" aria-label="Smart chat suggestions"></div>
          <div id="chat-sticker-tray" class="chat-sticker-tray" style="display:none">
            <div class="chat-emoji-row">
              ${CHAT_QUICK_EMOJIS.map((em) => `<button type="button" class="chat-emoji-btn" data-quick-emoji="${em}">${em}</button>`).join('')}
            </div>
            <div class="chat-sticker-grid">
              ${CHAT_STICKER_LIST.map((st) => `<button type="button" class="chat-sticker-pick-btn" data-send-sticker="${escapeHtml(st.code)}">${st.emoji} ${escapeHtml(st.label)}</button>`).join('')}
            </div>
          </div>
          <div id="chat-recording-bar" class="chat-recording-bar" style="display:none">
            <span class="chat-recording-status"><span class="chat-recording-dot"></span> Recording <span id="chat-recording-timer">0:00</span></span>
            <span style="display:flex;gap:8px">
              <button type="button" class="btn btn-compact" id="chat-voice-cancel-btn">Cancel</button>
              <button type="button" class="btn btn-compact primary" id="chat-voice-send-btn">Send Voice</button>
            </span>
          </div>
          <form id="chat-send-form" class="chat-compose">
            <input id="chat-camera-input" type="file" accept="image/*" capture="environment" style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0">
            <input id="chat-photo-input" type="file" accept="image/*" style="position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0">
            <button type="button" class="btn" id="chat-sticker-toggle-btn" style="padding:8px 10px;font-size:14px;flex:none" title="Emojis & Stickers" aria-label="Emojis and Stickers">😊</button>
            <button type="button" class="btn" id="chat-photo-pick-btn" style="padding:8px 10px;font-size:13px;flex:none;cursor:pointer;display:inline-flex;align-items:center" title="Take photo or choose from gallery" aria-label="Take photo or choose from gallery">📷</button>
            <button type="button" class="btn" id="chat-voice-record-btn" style="padding:8px 10px;font-size:13px;flex:none" title="Record voice note" aria-label="Record voice note">🎙️</button>
            <input id="chat-msg-input" maxlength="${CHAT_MESSAGE_MAX}" value="${escapeHtml(initialDraft)}" placeholder="Message ${escapeHtml(displayTitle)}..." autocomplete="off">
            <button type="button" class="btn" id="chat-schedule-draft-btn" style="padding:8px 10px;font-size:13px;flex:none" title="Schedule message" aria-label="Schedule message">⏰</button>
            <button class="btn primary" type="submit">Send</button>
          </form>
          <div id="chat-char-count" class="chat-char-count" style="display:none"></div>
        </div>
      </div>`;

    const applyReplyRef = (ref: QuotedMessageRef | null) => {
      activeReplyRef = ref;
      const bar = document.getElementById('chat-reply-bar');
      const senderEl = document.getElementById('chat-reply-bar-sender');
      const snipEl = document.getElementById('chat-reply-bar-snippet');
      if (!bar || !senderEl || !snipEl) return;
      if (!ref) {
        bar.style.display = 'none';
        senderEl.textContent = '';
        snipEl.textContent = '';
        return;
      }
      senderEl.textContent = `Replying to @${ref.senderUsername}`;
      snipEl.textContent = parseQuotedMessageText(ref.text).body || 'Attachment';
      bar.style.display = 'flex';
      (document.getElementById('chat-msg-input') as HTMLInputElement | null)?.focus();
    };

    document.getElementById('chat-reply-cancel-btn')?.addEventListener('click', () => applyReplyRef(null));

    document.getElementById('chat-thread-ghost-off')?.addEventListener('click', () => {
      setGhostModeEnabled(currentUser?.uid, false);
      toast('Ghost Mode turned off');
      void renderMessages();
    });

    document.getElementById('chat-schedule-draft-btn')?.addEventListener('click', () => {
      const input = document.getElementById('chat-msg-input') as HTMLInputElement | null;
      openScheduleMessageModal(chat, input?.value.trim() || '', () => {
        if (input) {
          input.value = '';
          setChatDraft(currentUser?.uid, chat.id, '');
          input.dispatchEvent(new Event('input'));
        }
      });
    });

    const chatBoxEl = document.getElementById('chat-messages-box');
    if (chatBoxEl) {
      chatBoxEl.addEventListener('scroll', markScrollActivity, { passive: true });
      chatBoxEl.addEventListener('wheel', markScrollActivity, { passive: true });
      chatBoxEl.addEventListener('touchmove', markScrollActivity, { passive: true });
    }

    document.getElementById('chat-back-btn')?.addEventListener('click', () => {
      cleanupChatSubscription();
      activeChat = null;
      void renderMessages(searchInputEl.value);
    });

    const syncPinMuteMeta = () => {
      void isPinnedNow;
      void isMutedNow;
    };
    syncPinMuteMeta();

    document.getElementById('chat-thread-more-btn')?.addEventListener('click', () => {
      openThreadMenuModal(chat, () => liveMessages, () => {
        const box = document.getElementById('chat-messages-box');
        if (box) {
          const wp = getChatWallpaper(currentUser?.uid, chat.id);
          box.className = `chat-thread ${wp !== 'default' ? `chat-wp-${wp}` : ''}`;
        }
        renderChatThread(false);
      });
    });

    document.getElementById('chat-voice-call-btn')?.addEventListener('click', () => {
      if (!peerProfile) return;
      if (isBlockedUid(peerProfile.uid)) {
        toast('Unblock this user first');
        return;
      }
      void callManager.startOutgoingCall(peerProfile, 'audio', chat.id);
    });

    document.getElementById('chat-video-call-btn')?.addEventListener('click', () => {
      if (!peerProfile) return;
      if (isBlockedUid(peerProfile.uid)) {
        toast('Unblock this user first');
        return;
      }
      void callManager.startOutgoingCall(peerProfile, 'video', chat.id);
    });

    document.getElementById('chat-create-meet-btn')?.addEventListener('click', () => {
      if (!currentUser || !publicProfile) {
        openInstantMeetingModal({ initialTitle: displayTitle });
        return;
      }

      openInstantMeetingModal({
        initialTitle: displayTitle,
        sendToChatLabel: 'Send in Chat',
        onSendToChat: async (url, title) => {
          if (!publicProfile) return;
          const prefix = title ? `Meeting "${title}"` : 'Bitacorner Meeting';
          await sendChatMessage(chat, publicProfile, `${prefix} (join in app, no sign-in needed): ${url}`);
          toast('Meeting link shared in chat');
        },
      });
    });

    document.getElementById('chat-share-place-btn')?.addEventListener('click', () => {
      let chosenPlace: SelectedMapPlace | null = null;
      openModal(`
        <h2>Share Meetup Place</h2>
        <p style="margin-bottom:10px">Search a location or share your GPS spot in "${escapeHtml(displayTitle)}".</p>
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px">
          <div id="chat-modal-ac-host" style="flex:1;text-align:left"></div>
          <button type="button" class="btn btn-compact" id="chat-place-gps-btn" style="flex:none">My GPS</button>
        </div>
        <div id="chat-modal-map" style="height:230px;width:100%;border-radius:12px;overflow:hidden;border:1px solid var(--line);margin-top:6px;background:var(--surface-soft)"></div>
        <div id="chat-place-preview" style="margin-top:10px;font-size:12px;color:var(--muted)">Select a place from search or tap My GPS.</div>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:14px">
          <button type="button" class="btn" id="chat-place-cancel">Cancel</button>
          <button type="button" class="btn primary" id="chat-send-place-btn" disabled>Send Place</button>
        </div>
      `);

      const mapContainer = document.getElementById('chat-modal-map');
      const acHost = document.getElementById('chat-modal-ac-host');
      const previewEl = document.getElementById('chat-place-preview');
      const sendBtn = document.getElementById('chat-send-place-btn') as HTMLButtonElement | null;
      const gpsBtn = document.getElementById('chat-place-gps-btn') as HTMLButtonElement | null;

      document.getElementById('chat-place-cancel')?.addEventListener('click', closeModal);
      gpsBtn?.addEventListener('click', () => {
        if (!navigator.geolocation) {
          toast('GPS location unavailable on this device');
          return;
        }
        gpsBtn.disabled = true;
        gpsBtn.textContent = 'Locating...';
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = pos.coords.latitude.toFixed(5);
            const lng = pos.coords.longitude.toFixed(5);
            chosenPlace = {
              placeId: 'gps-current',
              displayName: `${lat}, ${lng}`,
              formattedAddress: 'Current GPS location',
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            };
            if (previewEl) previewEl.textContent = `Current GPS (${lat}, ${lng}) ready to send`;
            if (sendBtn) sendBtn.disabled = false;
            gpsBtn.disabled = false;
            gpsBtn.textContent = 'My GPS';
          },
          () => {
            gpsBtn.disabled = false;
            gpsBtn.textContent = 'My GPS';
            toast('Allow location permission to share your GPS');
          },
          { enableHighAccuracy: true, timeout: 10_000 }
        );
      });

      sendBtn?.addEventListener('click', async () => {
        if (!publicProfile || !chosenPlace) return;
        const summary = chosenPlace.formattedAddress
          ? `${chosenPlace.displayName} — ${chosenPlace.formattedAddress}`
          : chosenPlace.displayName;
        closeModal();
        try {
          await sendChatMessage(chat, publicProfile, `Meetup location: ${summary}`);
          toast('Location shared in chat');
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Unable to send location');
        }
      });

      if (mapContainer && acHost) {
        void mountInteractiveMap({
          mapContainer,
          autocompleteHost: acHost,
          onPlaceSelected: (place) => {
            chosenPlace = place;
            if (previewEl) {
              previewEl.textContent = place.formattedAddress
                ? `${place.displayName} — ${place.formattedAddress}`
                : place.displayName;
            }
            if (sendBtn) sendBtn.disabled = false;
          },
          onQuotaOrError: (msg) => {
            if (previewEl) previewEl.textContent = msg;
          },
        }).catch((err) => {
          if (previewEl) {
            previewEl.textContent =
              err instanceof Error ? err.message : 'Unable to load interactive map.';
          }
        });
      }
    });

    document.getElementById('chat-share-drive-btn')?.addEventListener('click', () => {
      ensureWorkspaceConnected(
        'Connect Google Workspace to browse and share a Google Drive file in chat.',
        async () => {
          openModal(`
            <h2>Share Google Drive File</h2>
            <p>Loading your recent Drive files...</p>
          `);
          let files: WorkspaceDriveFile[] = [];
          try {
            files = await listDriveFiles({ pageSize: 15 });
          } catch (err) {
            closeModal();
            toast(err instanceof Error ? err.message : 'Could not list Drive files');
            return;
          }
          if (!files.length) {
            openModal(`
              <h2>Share Google Drive File</h2>
              <p>No recent Google Drive files found.</p>
              <button type="button" class="btn primary" id="drive-empty-close" style="margin-top:12px">Close</button>
            `);
            document.getElementById('drive-empty-close')?.addEventListener('click', closeModal);
            return;
          }
          const rowsHtml = files
            .map(
              (f, idx) => `
              <div class="account-row" data-pick-drive-idx="${idx}">
                <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>${escapeHtml(f.name)}</b></span>
                <span class="arrow">Share ›</span>
              </div>`
            )
            .join('');
          openModal(`
            <h2>Share Google Drive File</h2>
            <p>Pick a file to share in "${escapeHtml(displayTitle)}".</p>
            <div style="text-align:left;max-height:280px;overflow:auto;margin-top:12px">${rowsHtml}</div>
          `);
          document.querySelectorAll<HTMLElement>('[data-pick-drive-idx]').forEach((row) => {
            row.addEventListener('click', () => {
              const idx = Number(row.dataset.pickDriveIdx);
              const picked = files[idx];
              if (!picked) return;
              const fileUrl =
                picked.webViewLink && /^https:\/\//i.test(picked.webViewLink)
                  ? picked.webViewLink
                  : `https://drive.google.com/file/d/${encodeURIComponent(picked.id)}/view`;
              openWorkspaceConfirmModal({
                title: 'Share Drive File in Chat?',
                message: `Send "${picked.name}" link to "${displayTitle}"?`,
                confirmLabel: 'Send Link',
                onConfirm: async () => {
                  if (!publicProfile) return;
                  await sendChatMessage(
                    chat,
                    publicProfile,
                    `Drive file: ${picked.name} | ${fileUrl}`
                  );
                  toast('Drive file shared in chat');
                },
              });
            });
          });
        }
      );
    });

    document.getElementById('chat-header-info')?.addEventListener('click', () => {
      if (!chat.isGroup) {
        if (peerProfile) openPersonModal(peerProfile.uid);
        return;
      }
      const memberRows = chat.participantIds
        .map((id) => {
          const prof = publicProfiles.find((p) => p.uid === id);
          const isMe = id === currentUser?.uid;
          const label = prof ? prof.name : isMe ? (privateProfile?.name || 'You') : 'Member';
          const handle = prof ? `@${prof.username}` : isMe && privateProfile ? `@${privateProfile.username}` : '';
          const photo = getMemberPhotoUrl(id, prof?.photoUrl ?? (isMe ? publicProfile?.photoUrl : ''));
          return `
            <div class="account-row" ${prof ? `data-group-member-uid="${escapeHtml(prof.uid)}"` : 'style="cursor:default"'}>
              <span style="display:inline-flex;align-items:center;gap:8px"><span class="avatar-inline">${avatarHtml(label, photo)}</span><span><b>${escapeHtml(label)}</b> <span class="handle-short">${escapeHtml(handle)}</span></span></span>
              <span>${prof ? renderPresenceHtml(prof) : isMe ? '<span class="price">You</span>' : ''}</span>
            </div>`;
        })
        .join('');
      openModal(`
        <h2>${escapeHtml(chat.title)}</h2>
        <p>${chat.participantIds.length} group members</p>
        <div style="text-align:left;max-height:260px;overflow:auto;margin-top:12px">${memberRows}</div>
      `);
      document.querySelectorAll<HTMLElement>('[data-group-member-uid]').forEach((row) => {
        row.addEventListener('click', () => {
          const uid = row.dataset.groupMemberUid;
          if (uid) openPersonModal(uid);
        });
      });
    });

    let liveMessages: ChatMessageRecord[] = [];
    let pendingMessages: ChatMessageRecord[] = [];
    let threadSearchFilter = '';
    let hasRenderedThreadOnce = false;
    let lastThreadRenderSignature = '';

    const renderChatThread = (scrollMode: boolean | 'force' = true) => {
      const box = document.getElementById('chat-messages-box');
      if (!box) return;
      const liveIds = new Set(liveMessages.map((m) => m.id));
      const hiddenSet = getMsgFlagSet('hidden', currentUser?.uid, chat.id);
      const starredSet = getMsgFlagSet('starred', currentUser?.uid, chat.id);
      const reactionsMap = getMsgReactionsMap(currentUser?.uid, chat.id);
      const voiceFxMap = getVoiceFxMap(currentUser?.uid, chat.id);

      const allMerged = [
        ...liveMessages,
        ...pendingMessages.filter((p) => !liveIds.has(p.id)),
      ].filter((m) => !hiddenSet.has(m.id));
      const cleanFilter = threadSearchFilter.trim().toLowerCase();
      const merged = cleanFilter
        ? allMerged.filter(
            (m) =>
              m.text.toLowerCase().includes(cleanFilter) ||
              m.senderUsername.toLowerCase().includes(cleanFilter)
          )
        : allMerged;

      const timeBucket = Math.floor(Date.now() / 30_000);
      const threadSignature = `${chat.id}|${cleanFilter}|${timeBucket}|${chat.lastMessage}|${Array.from(hiddenSet).join('.')}|${Array.from(starredSet).join('.')}|${merged
        .map(
          (m) =>
            `${m.id}:${m.senderUid === currentUser?.uid ? getMessageDeliveryStatus(m, chat.id) : ''}:${(reactionsMap[m.id] ?? []).join('')}:${voiceFxMap[m.id] ?? 'normal'}`
        )
        .join(',')}`;

      if (scrollMode === false && hasRenderedThreadOnce) {
        if (threadSignature === lastThreadRenderSignature) return;
        const hasPlayingAudio = Array.from(box.querySelectorAll('audio')).some((a) => !a.paused);
        if (hasPlayingAudio) return;
      }

      const prevScrollTop = box.scrollTop;
      const wasNearBottom =
        !hasRenderedThreadOnce ||
        box.scrollHeight - box.scrollTop - box.clientHeight < 100;

      if (!merged.length) {
        lastThreadRenderSignature = threadSignature;
        hasRenderedThreadOnce = true;
        if (cleanFilter) {
          box.innerHTML = `<div class="empty" style="padding:24px"><p>No messages match "${escapeHtml(threadSearchFilter)}".</p></div>`;
          return;
        }
        if (chat.lastMessage) {
          box.innerHTML = `<div class="bubble">${renderChatMessageContentHtml(chat.lastMessage)}<div class="bubble-meta"><span>${escapeHtml(displayTitle)} · ${escapeHtml(formatTime(chat.updatedAt))}</span></div></div>`;
        } else {
          const starters = chat.isGroup
            ? ['Hello everyone!', 'Who is available to connect today?', "Let's plan a group meetup"]
            : ['Hello! Nice to connect.', 'Are you available to talk today?', "Let's schedule a quick meetup"];
          box.innerHTML = `
            <div class="chat-starter-box">
              <p>Start your ${chat.isGroup ? 'group' : 'private'} conversation with ${escapeHtml(displayTitle)}</p>
              <div class="chat-starter-chips">
                ${starters.map((s) => `<button type="button" class="chat-starter-chip" data-starter-text="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join('')}
              </div>
            </div>`;
          box.querySelectorAll<HTMLButtonElement>('[data-starter-text]').forEach((chip) => {
            chip.addEventListener('click', () => {
              const input = document.getElementById('chat-msg-input') as HTMLInputElement | null;
              if (!input) return;
              input.value = chip.dataset.starterText || '';
              input.dispatchEvent(new Event('input'));
              input.focus();
            });
          });
        }
        return;
      }

      let lastDayLabel = '';
      box.innerHTML = merged
        .map((m) => {
          const dayLabel = formatMessageDayLabel(m.createdAt);
          const dayDividerHtml =
            dayLabel !== lastDayLabel
              ? `<div class="chat-day-divider"><span>${escapeHtml(dayLabel)}</span></div>`
              : '';
          lastDayLabel = dayLabel;

          const isMe = m.senderUid === currentUser?.uid;
          const isPending = m.id.startsWith('pending-');
          const isStarred = starredSet.has(m.id);
          const reacts = reactionsMap[m.id] ?? [];
          const activeFx = voiceFxMap[m.id] ?? 'normal';
          const tickHtml = isMe
            ? renderBubbleTickHtml(getMessageDeliveryStatus(m, chat.id))
            : '';
          const starHtml = isStarred ? `<span class="bubble-star-mark" title="Starred">★</span>` : '';
          const reactRowHtml = reacts.length
            ? `<div class="bubble-reactions-row">${reacts
                .map(
                  (em) =>
                    `<button type="button" class="bubble-reaction-btn" data-toggle-react-msg="${escapeHtml(m.id)}" data-toggle-react-emoji="${escapeHtml(em)}" aria-label="Remove reaction ${escapeHtml(em)}">${escapeHtml(em)}</button>`
                )
                .join('')}</div>`
            : '';
          const actionBtnHtml = !isPending
            ? `<button type="button" class="bubble-more-btn" data-msg-actions-id="${escapeHtml(m.id)}" aria-label="Message actions" title="Message actions">⋯</button>`
            : '';
          return `${dayDividerHtml}<div class="bubble-wrap ${isMe ? 'me' : ''}" data-bubble-msg-id="${escapeHtml(m.id)}"><div class="bubble ${isMe ? 'me' : ''}">${renderChatMessageContentHtml(m.text, m.imageDataUrl, m.audioDataUrl, m.audioDurationSec, m.id, activeFx)}<div class="bubble-meta"><span>@${escapeHtml(m.senderUsername)} · ${isPending ? 'Sending...' : escapeHtml(formatTime(m.createdAt))}${tickHtml}</span><span class="bubble-actions-inline">${starHtml}${actionBtnHtml}</span></div></div>${reactRowHtml}</div>`;
        })
        .join('');

      box.querySelectorAll<HTMLAudioElement>('audio[data-voice-audio-id]').forEach((audioEl) => {
        const fx = (audioEl.dataset.voiceActiveFx as VoiceEffectId) || 'normal';
        applyAudioEffectToElement(audioEl, fx);
        audioEl.addEventListener('play', () => applyAudioEffectToElement(audioEl, (audioEl.dataset.voiceActiveFx as VoiceEffectId) || 'normal'));
      });

      box.querySelectorAll<HTMLButtonElement>('[data-voice-fx-msg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const msgId = btn.dataset.voiceFxMsg;
          const fxId = btn.dataset.voiceFxId as VoiceEffectId;
          if (!msgId || !fxId) return;
          setVoiceFx(currentUser?.uid, chat.id, msgId, fxId);
          const audioEl = box.querySelector<HTMLAudioElement>(`audio[data-voice-audio-id="${msgId}"]`);
          if (audioEl) {
            audioEl.dataset.voiceActiveFx = fxId;
            applyAudioEffectToElement(audioEl, fxId);
          }
          box.querySelectorAll<HTMLButtonElement>(`[data-voice-fx-msg="${msgId}"]`).forEach((b) => {
            b.classList.toggle('active', b.dataset.voiceFxId === fxId);
          });
          toast(`Voice mode: ${getVoiceEffectSpec(fxId).label}`);
        });
      });

      box.querySelectorAll<HTMLElement>('[data-lightbox-img]').forEach((img) => {
        img.addEventListener('click', () => {
          const src = img.dataset.lightboxImg;
          if (src) openImageLightboxModal(src, img.dataset.lightboxCaption || 'Shared Photo');
        });
      });

      box.querySelectorAll<HTMLButtonElement>('[data-join-bc-meet]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.dataset.joinBcMeet;
          if (!rid) return;
          void meetingRoomManager.open(rid, { title: btn.dataset.joinBcTitle || '' });
        });
      });

      box.querySelectorAll<HTMLButtonElement>('[data-toggle-react-msg]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const msgId = btn.dataset.toggleReactMsg;
          const emoji = btn.dataset.toggleReactEmoji;
          if (!msgId || !emoji) return;
          toggleMsgReaction(currentUser?.uid, chat.id, msgId, emoji);
          renderChatThread(true);
        });
      });

      const openMsgMenuById = (msgId: string) => {
        const targetMsg = merged.find((x) => x.id === msgId);
        if (!targetMsg) return;
        openMessageActionsModal(chat, targetMsg, {
          onReply: (ref) => applyReplyRef(ref),
          onChanged: () => renderChatThread(true),
        });
      };

      box.querySelectorAll<HTMLButtonElement>('[data-msg-actions-id]').forEach((btn) => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const id = btn.dataset.msgActionsId;
          if (id) openMsgMenuById(id);
        });
      });

      box.querySelectorAll<HTMLElement>('[data-bubble-msg-id]').forEach((wrap) => {
        const id = wrap.dataset.bubbleMsgId;
        if (!id || id.startsWith('pending-')) return;
        wrap.addEventListener('contextmenu', (ev) => {
          ev.preventDefault();
          openMsgMenuById(id);
        });
        attachLongPressHandler(wrap, () => openMsgMenuById(id));
      });

      lastThreadRenderSignature = threadSignature;
      const shouldScrollBottom =
        !cleanFilter &&
        (scrollMode === 'force' ||
          (scrollMode === true && (wasNearBottom || !hasRenderedThreadOnce)));
      if (shouldScrollBottom) {
        box.scrollTop = box.scrollHeight;
      } else if (hasRenderedThreadOnce) {
        box.scrollTop = prevScrollTop;
      }
      hasRenderedThreadOnce = true;
      renderChatSuggestionsStrip();
    };

    const renderChatSuggestionsStrip = () => {
      const stripEl = document.getElementById('chat-suggest-strip');
      if (!stripEl) return;
      const inputEl = document.getElementById('chat-msg-input') as HTMLInputElement | null;
      const draftText = inputEl?.value ?? '';
      const incomingMsg = [...liveMessages]
        .reverse()
        .find((m) => m.senderUid !== currentUser?.uid && m.text.trim().length > 0);
      const participants: SuggestionProfileInput[] = chat.participantIds
        .map((uid) => publicProfiles.find((p) => p.uid === uid))
        .filter((p): p is PublicProfile => Boolean(p))
        .map(toSuggestionProfile);
      const suggestions = buildChatSuggestions({
        draftText,
        latestIncomingText: incomingMsg?.text || '',
        isGroup: chat.isGroup,
        participants,
        selfUid: currentUser?.uid,
      });
      if (!suggestions.length) {
        stripEl.style.display = 'none';
        stripEl.innerHTML = '';
        return;
      }
      stripEl.style.display = 'flex';
      stripEl.innerHTML = `
        <span class="chat-suggest-tag">Suggest</span>
        ${suggestions
          .map(
            (item) =>
              `<button type="button" class="chat-suggest-chip ${item.kind === 'action' ? 'is-action' : ''}" data-suggest-id="${escapeHtml(item.id)}">${escapeHtml(item.label)}</button>`
          )
          .join('')}`;

      stripEl.querySelectorAll<HTMLButtonElement>('[data-suggest-id]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const picked = suggestions.find((s) => s.id === chip.dataset.suggestId);
          if (!picked) return;
          if (picked.kind === 'action') {
            if (picked.action === 'place') {
              document.getElementById('chat-share-place-btn')?.click();
            } else if (picked.action === 'voice') {
              document.getElementById('chat-voice-record-btn')?.click();
            } else if (picked.action === 'meet') {
              document.getElementById('chat-create-meet-btn')?.click();
            }
            return;
          }
          if (picked.kind === 'sticker' && picked.text && publicProfile) {
            const stickerCode = picked.text;
            const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            pendingMessages.push({
              id: tempId,
              chatId: chat.id,
              senderUid: publicProfile.uid,
              senderUsername: publicProfile.username,
              text: stickerCode,
              createdAt: { seconds: Math.floor(Date.now() / 1000) },
            });
            renderChatThread(true);
            void sendChatMessage(chat, publicProfile, stickerCode)
              .then((createdId) => {
                chat.lastMessage = stickerCode.slice(0, REQUEST_MESSAGE_MAX);
                if (createdId) {
                  const liveIds = new Set(liveMessages.map((m) => m.id));
                  if (liveIds.has(createdId)) {
                    pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
                  } else {
                    pendingMessages = pendingMessages.map((p) =>
                      p.id === tempId ? { ...p, id: createdId } : p
                    );
                  }
                  renderChatThread(true);
                }
              })
              .catch(() => {
                pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
                renderChatThread(true);
                toast('Sticker could not be sent');
              });
            return;
          }
          if (inputEl && picked.text) {
            if (picked.kind === 'mention') {
              inputEl.value = inputEl.value.replace(/@[a-zA-Z0-9_.-]{0,24}$/, picked.text);
            } else {
              inputEl.value = picked.text;
            }
            inputEl.dispatchEvent(new Event('input'));
            inputEl.focus();
          }
        });
      });
    };

    const renderPeerTypingUi = () => {
      const typingInfo = getChatTypingStatus(chat, currentUser?.uid);
      if (chat.isGroup) {
        const grpSub = document.getElementById('chat-group-subtitle');
        if (grpSub) {
          grpSub.innerHTML = typingInfo
            ? renderTypingIndicatorHtml(typingInfo.label)
            : `${chat.participantIds.length} members · View ›`;
        }
      } else {
        const peer = getChatPeerProfile(chat);
        const hdr = document.getElementById('chat-peer-status');
        if (hdr) {
          hdr.innerHTML = typingInfo
            ? renderTypingIndicatorHtml(typingInfo.label)
            : renderPresenceHtml(peer);
        }
      }
      const typingBar = document.getElementById('chat-peer-typing-bar');
      if (typingBar) {
        if (typingInfo) {
          typingBar.style.display = 'flex';
          typingBar.innerHTML = renderTypingIndicatorHtml(typingInfo.label);
        } else {
          typingBar.style.display = 'none';
          typingBar.innerHTML = '';
        }
      }
    };

    refreshActiveChatTick = () => {
      renderPeerTypingUi();
      renderChatThread(false);
    };

    markChatAsRead(chat);

    chatMessagesUnsub = subscribeChatMessages(
      chat.id,
      (messages: ChatMessageRecord[]) => {
        liveMessages = messages;
        chatMessagesMap.set(chat.id, messages);
        markChatAsRead(chat);
        const liveIds = new Set(messages.map((m) => m.id));
        pendingMessages = pendingMessages.filter((p) => !liveIds.has(p.id));
        renderChatThread(true);
      },
      () => {
        const box = document.getElementById('chat-messages-box');
        if (box) {
          box.innerHTML = `<div class="empty" style="padding:24px"><p>Could not load messages. Please refresh or reopen the chat.</p></div>`;
        }
      }
    );

    const chatCameraInput = document.getElementById('chat-camera-input') as HTMLInputElement | null;
    const chatPhotoInput = document.getElementById('chat-photo-input') as HTMLInputElement | null;
    document.getElementById('chat-photo-pick-btn')?.addEventListener('click', () => {
      openMediaSourceChooser({
        title: 'Send Photo',
        cameraLabel: 'Take Photo',
        galleryLabel: 'Choose from Gallery',
        cameraInputId: 'chat-camera-input',
        galleryInputId: 'chat-photo-input',
        kind: 'photo',
      });
    });

    const handleChatPhotoSelected = async (inputEl: HTMLInputElement | null) => {
      const file = inputEl?.files?.[0];
      if (inputEl) inputEl.value = '';
      if (!file || !publicProfile) return;
      const input = document.getElementById('chat-msg-input') as HTMLInputElement | null;
      const caption = input?.value.trim() ?? '';
      let dataUrl: string;
      try {
        dataUrl = await compressMediaImageFile(file);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Unable to process photo');
        return;
      }
      if (input) input.value = '';
      const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const optimistic: ChatMessageRecord = {
        id: tempId,
        chatId: chat.id,
        senderUid: publicProfile.uid,
        senderUsername: publicProfile.username,
        text: caption,
        imageDataUrl: dataUrl,
        createdAt: { seconds: Math.floor(Date.now() / 1000) },
      };
      pendingMessages.push(optimistic);
      renderChatThread(true);
      try {
        const createdId = await sendChatMessage(chat, publicProfile, caption, dataUrl);
        chat.lastMessage = (caption || 'Photo').slice(0, REQUEST_MESSAGE_MAX);
        if (createdId) {
          const liveIds = new Set(liveMessages.map((m) => m.id));
          if (liveIds.has(createdId)) {
            pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
          } else {
            pendingMessages = pendingMessages.map((p) =>
              p.id === tempId ? { ...p, id: createdId } : p
            );
          }
          renderChatThread(true);
        }
      } catch (err) {
        pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
        renderChatThread(true);
        toast(err instanceof Error ? err.message : 'Photo could not be sent');
      }
    };
    chatCameraInput?.addEventListener('change', () => {
      void handleChatPhotoSelected(chatCameraInput);
    });
    chatPhotoInput?.addEventListener('change', () => {
      void handleChatPhotoSelected(chatPhotoInput);
    });

    const searchBar = document.getElementById('chat-thread-search-bar');
    const threadSearchInput = document.getElementById('chat-thread-search-input') as HTMLInputElement | null;
    document.getElementById('chat-search-toggle-btn')?.addEventListener('click', () => {
      if (!searchBar) return;
      const opening = searchBar.style.display === 'none';
      searchBar.style.display = opening ? 'flex' : 'none';
      if (opening) {
        threadSearchInput?.focus();
      } else {
        threadSearchFilter = '';
        if (threadSearchInput) threadSearchInput.value = '';
        renderChatThread('force');
      }
    });
    document.getElementById('chat-thread-search-clear')?.addEventListener('click', () => {
      if (searchBar) searchBar.style.display = 'none';
      threadSearchFilter = '';
      if (threadSearchInput) threadSearchInput.value = '';
      renderChatThread('force');
    });
    threadSearchInput?.addEventListener('input', () => {
      threadSearchFilter = threadSearchInput.value;
      renderChatThread(true);
    });

    const stickerTray = document.getElementById('chat-sticker-tray');
    document.getElementById('chat-sticker-toggle-btn')?.addEventListener('click', () => {
      if (!stickerTray) return;
      stickerTray.style.display = stickerTray.style.display === 'none' ? 'block' : 'none';
    });
    stickerTray?.querySelectorAll<HTMLButtonElement>('[data-quick-emoji]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById('chat-msg-input') as HTMLInputElement | null;
        if (!input) return;
        input.value = `${input.value}${btn.dataset.quickEmoji || ''}`.slice(0, CHAT_MESSAGE_MAX);
        input.dispatchEvent(new Event('input'));
        input.focus();
      });
    });
    stickerTray?.querySelectorAll<HTMLButtonElement>('[data-send-sticker]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!publicProfile) return;
        const code = btn.dataset.sendSticker || '';
        if (!code) return;
        stickerTray.style.display = 'none';
        const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const optimistic: ChatMessageRecord = {
          id: tempId,
          chatId: chat.id,
          senderUid: publicProfile.uid,
          senderUsername: publicProfile.username,
          text: code,
          createdAt: { seconds: Math.floor(Date.now() / 1000) },
        };
        pendingMessages.push(optimistic);
        renderChatThread(true);
        try {
          const createdId = await sendChatMessage(chat, publicProfile, code);
          chat.lastMessage = code.slice(0, REQUEST_MESSAGE_MAX);
          if (createdId) {
            const liveIds = new Set(liveMessages.map((m) => m.id));
            if (liveIds.has(createdId)) {
              pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
            } else {
              pendingMessages = pendingMessages.map((p) =>
                p.id === tempId ? { ...p, id: createdId } : p
              );
            }
            renderChatThread(true);
          }
        } catch {
          pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
          renderChatThread(true);
          toast('Sticker could not be sent');
        }
      });
    });

    const recordingBar = document.getElementById('chat-recording-bar');
    const recordingTimerEl = document.getElementById('chat-recording-timer');
    const voiceRecordBtn = document.getElementById('chat-voice-record-btn') as HTMLButtonElement | null;
    const voiceCancelBtn = document.getElementById('chat-voice-cancel-btn');
    const voiceSendBtn = document.getElementById('chat-voice-send-btn') as HTMLButtonElement | null;
    let activeRecorder: MediaRecorder | null = null;
    let activeStream: MediaStream | null = null;
    let recordingTickTimer: number | null = null;
    let recordingStartedAtMs = 0;
    let discardNextRecording = false;
    let recordedChunks: BlobPart[] = [];

    const stopRecordingResources = () => {
      if (recordingTickTimer !== null) {
        window.clearInterval(recordingTickTimer);
        recordingTickTimer = null;
      }
      if (activeStream) {
        activeStream.getTracks().forEach((tr) => tr.stop());
        activeStream = null;
      }
      activeRecorder = null;
      if (recordingBar) recordingBar.style.display = 'none';
      if (voiceRecordBtn) voiceRecordBtn.disabled = false;
      activeVoiceRecorderCleanup = null;
      const curInput = document.getElementById('chat-msg-input') as HTMLInputElement | null;
      pushTypingHeartbeat(chat.id, curInput?.value.trim() ? 'typing' : 'idle');
    };

    const finishAndSendRecording = () => {
      if (activeRecorder && activeRecorder.state !== 'inactive') {
        discardNextRecording = false;
        activeRecorder.stop();
      }
    };

    voiceCancelBtn?.addEventListener('click', () => {
      discardNextRecording = true;
      if (activeRecorder && activeRecorder.state !== 'inactive') {
        activeRecorder.stop();
      } else {
        stopRecordingResources();
      }
      toast('Voice note cancelled');
    });

    voiceSendBtn?.addEventListener('click', finishAndSendRecording);

    voiceRecordBtn?.addEventListener('click', async () => {
      if (!publicProfile) return;
      if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        toast('Voice recording is not supported on this browser');
        return;
      }
      if (activeRecorder && activeRecorder.state !== 'inactive') {
        finishAndSendRecording();
        return;
      }
      try {
        activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        toast('Allow microphone permission to record a voice note');
        return;
      }
      if (stickerTray) stickerTray.style.display = 'none';
      recordedChunks = [];
      discardNextRecording = false;
      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const chosenType = preferredTypes.find((mt) => MediaRecorder.isTypeSupported(mt));
      activeRecorder = chosenType
        ? new MediaRecorder(activeStream, { mimeType: chosenType, audioBitsPerSecond: 24_000 })
        : new MediaRecorder(activeStream, { audioBitsPerSecond: 24_000 });

      activeVoiceRecorderCleanup = () => {
        discardNextRecording = true;
        if (activeRecorder && activeRecorder.state !== 'inactive') {
          try {
            activeRecorder.stop();
          } catch {
            // Ignore recorder teardown errors
          }
        }
        stopRecordingResources();
      };

      recordingStartedAtMs = Date.now();
      pushTypingHeartbeat(chat.id, 'recording');
      if (recordingBar) recordingBar.style.display = 'flex';
      if (recordingTimerEl) recordingTimerEl.textContent = '0:00';
      if (voiceRecordBtn) voiceRecordBtn.disabled = true;

      recordingTickTimer = window.setInterval(() => {
        const elapsedSec = Math.max(0, Math.floor((Date.now() - recordingStartedAtMs) / 1000));
        if (recordingTimerEl) recordingTimerEl.textContent = formatVideoDuration(elapsedSec) || '0:00';
        if (elapsedSec >= 45) {
          finishAndSendRecording();
        }
      }, 400);

      activeRecorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
      };

      activeRecorder.onstop = async () => {
        const wasDiscarded = discardNextRecording;
        const durationSec = Math.min(
          120,
          Math.max(1, Math.round((Date.now() - recordingStartedAtMs) / 1000))
        );
        const firstChunkType =
          recordedChunks[0] instanceof Blob && recordedChunks[0].type ? recordedChunks[0].type : '';
        const blobType = activeRecorder?.mimeType || firstChunkType || chosenType || 'audio/webm';
        const blob = new Blob(recordedChunks, { type: blobType });
        stopRecordingResources();
        if (wasDiscarded || blob.size < 256 || !publicProfile) return;

        const rawDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
          reader.onerror = () => reject(new Error('Could not read voice recording'));
          reader.readAsDataURL(blob);
        }).catch(() => '');

        const cleanAudioUrl = normalizeRecordedAudioDataUrl(rawDataUrl);
        if (!isValidMediaAudioUrl(cleanAudioUrl)) {
          toast('Voice note was too long or unsupported format — try a shorter clip');
          return;
        }

        const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const optimistic: ChatMessageRecord = {
          id: tempId,
          chatId: chat.id,
          senderUid: publicProfile.uid,
          senderUsername: publicProfile.username,
          text: '',
          audioDataUrl: cleanAudioUrl,
          audioDurationSec: durationSec,
          createdAt: { seconds: Math.floor(Date.now() / 1000) },
        };
        pendingMessages.push(optimistic);
        renderChatThread(true);
        try {
          const createdId = await sendChatMessage(
            chat,
            publicProfile,
            '',
            null,
            cleanAudioUrl,
            durationSec
          );
          chat.lastMessage = `Voice note (${durationSec}s)`;
          if (createdId) {
            const liveIds = new Set(liveMessages.map((m) => m.id));
            if (liveIds.has(createdId)) {
              pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
            } else {
              pendingMessages = pendingMessages.map((p) =>
                p.id === tempId ? { ...p, id: createdId } : p
              );
            }
            renderChatThread(true);
          }
        } catch (err) {
          pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
          renderChatThread(true);
          toast(err instanceof Error ? err.message : 'Voice note could not be sent');
        }
      };

      activeRecorder.start(500);
    });

    const chatMsgInput = document.getElementById('chat-msg-input') as HTMLInputElement | null;
    const charCountEl = document.getElementById('chat-char-count');
    let typingIdleTimer: number | null = null;
    const clearTypingIdleTimer = () => {
      if (typingIdleTimer !== null) {
        window.clearTimeout(typingIdleTimer);
        typingIdleTimer = null;
      }
    };
    typingPublishCleanup = () => {
      clearTypingIdleTimer();
      pushTypingHeartbeat(chat.id, 'idle');
    };

    const syncCharCountUi = (len: number) => {
      if (!charCountEl) return;
      if (len >= 380) {
        charCountEl.style.display = 'block';
        charCountEl.textContent = `${len} / ${CHAT_MESSAGE_MAX}`;
        charCountEl.classList.toggle('warn', len >= CHAT_MESSAGE_MAX - 20);
      } else {
        charCountEl.style.display = 'none';
      }
    };

    chatMsgInput?.addEventListener('input', () => {
      renderChatSuggestionsStrip();
      const rawVal = chatMsgInput.value;
      setChatDraft(currentUser?.uid, chat.id, rawVal);
      syncCharCountUi(rawVal.length);
      clearTypingIdleTimer();
      if (rawVal.trim().length > 0) {
        pushTypingHeartbeat(chat.id, 'typing');
        typingIdleTimer = window.setTimeout(() => {
          pushTypingHeartbeat(chat.id, 'idle');
        }, 3500);
      } else {
        pushTypingHeartbeat(chat.id, 'idle');
      }
    });
    syncCharCountUi(initialDraft.length);
    renderChatSuggestionsStrip();
    renderPeerTypingUi();

    document.getElementById('chat-send-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!publicProfile) return;
      if (stickerTray) stickerTray.style.display = 'none';
      const input = document.getElementById('chat-msg-input') as HTMLInputElement;
      const submitBtn = document.querySelector<HTMLButtonElement>('#chat-send-form button[type="submit"]');
      const rawInputText = input.value.trim();
      if (!rawInputText) return;
      const text = activeReplyRef
        ? formatQuotedMessageText(activeReplyRef, rawInputText)
        : rawInputText;
      if (!text) return;

      clearTypingIdleTimer();
      pushTypingHeartbeat(chat.id, 'idle');
      setChatDraft(currentUser?.uid, chat.id, '');
      applyReplyRef(null);

      const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const optimistic: ChatMessageRecord = {
        id: tempId,
        chatId: chat.id,
        senderUid: publicProfile.uid,
        senderUsername: publicProfile.username,
        text,
        createdAt: { seconds: Math.floor(Date.now() / 1000) },
      };

      input.value = '';
      if (charCountEl) charCountEl.style.display = 'none';
      renderChatSuggestionsStrip();
      pendingMessages.push(optimistic);
      renderChatThread('force');
      if (submitBtn) submitBtn.disabled = true;

      try {
        const createdId = await sendChatMessage(chat, publicProfile, text);
        chat.lastMessage = text.slice(0, REQUEST_MESSAGE_MAX);
        if (createdId) {
          const liveIds = new Set(liveMessages.map((m) => m.id));
          if (liveIds.has(createdId)) {
            pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
          } else {
            pendingMessages = pendingMessages.map((p) =>
              p.id === tempId ? { ...p, id: createdId } : p
            );
          }
          renderChatThread(true);
        }
      } catch (err) {
        console.error('Failed to send message:', err);
        pendingMessages = pendingMessages.filter((p) => p.id !== tempId);
        renderChatThread(true);
        input.value = text;
        setChatDraft(currentUser?.uid, chat.id, text);
        input.dispatchEvent(new Event('input'));
        toast('Message could not be sent');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
    return;
  }

  if (currentUser && !skipFetch) {
    chatsList = await fetchMyChats(currentUser.uid);
    syncChatSummaryListeners();
  }
  const q = queryText.trim().toLowerCase();
  const pinnedSet = getChatPrefSet('pinned', currentUser?.uid);
  const mutedSet = getChatPrefSet('muted', currentUser?.uid);
  const archivedSet = getChatPrefSet('archived', currentUser?.uid);
  const lockedSet = getChatPrefSet('locked', currentUser?.uid);
  const ghostMode = isGhostModeEnabled(currentUser?.uid);
  const schedQueueCount = getPendingScheduledMessages(
    getScheduledMessagesQueue(currentUser?.uid),
    Date.now()
  ).length;
  const autoReplyOn = getAutoReplyRule(currentUser?.uid).enabled;

  const visibleChats = chatsList
    .filter((c) => {
      if (c.isGroup || !currentUser) return true;
      const peerUid = c.participantIds.find((id) => id !== currentUser?.uid);
      return !peerUid || !isBlockedUid(peerUid);
    })
    .sort((a, b) => {
      const aPinned = pinnedSet.has(a.id) ? 1 : 0;
      const bPinned = pinnedSet.has(b.id) ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      return (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0);
    });

  const mainInboxChats = visibleChats.filter((c) => !archivedSet.has(c.id) && !lockedSet.has(c.id));
  const archivedChats = visibleChats.filter((c) => archivedSet.has(c.id) && !lockedSet.has(c.id));
  const lockedChats = visibleChats.filter((c) => lockedSet.has(c.id));
  const directCount = mainInboxChats.filter((c) => !c.isGroup).length;
  const groupsCount = mainInboxChats.filter((c) => c.isGroup).length;
  const unreadChats = mainInboxChats.filter((c) => getChatCounts(c).unreadCount > 0);
  const unreadChatsCount = unreadChats.length;
  const isLockedTabBlocked = activeChatInboxFilter === 'locked' && lockedChats.length > 0 && !vaultUnlockedInSession;

  const filtered = (
    activeChatInboxFilter === 'archived'
      ? archivedChats
      : activeChatInboxFilter === 'locked'
      ? lockedChats
      : mainInboxChats
  )
    .filter((c) => {
      if (activeChatInboxFilter === 'direct') return !c.isGroup;
      if (activeChatInboxFilter === 'groups') return c.isGroup;
      if (activeChatInboxFilter === 'unread') return getChatCounts(c).unreadCount > 0;
      return true;
    })
    .filter((c) => {
      const title = getChatDisplayTitle(c);
      return !q || `${title} ${c.participantSummary} ${c.lastMessage}`.toLowerCase().includes(q);
    });

  const inboxTimeBucket = Math.floor(Date.now() / 30_000);
  const inboxSignature = `${activeChatInboxFilter}|${q}|${inboxTimeBucket}|${ghostMode ? 1 : 0}|${vaultUnlockedInSession ? 1 : 0}|${schedQueueCount}|${autoReplyOn ? 1 : 0}|${mainInboxChats.length}|${archivedChats.length}|${lockedChats.length}|${unreadChatsCount}|${filtered
    .map((c) => {
      const counts = getChatCounts(c);
      const typingLabel = getChatTypingStatus(c, currentUser?.uid)?.label ?? '';
      const draftVal = getChatDraft(currentUser?.uid, c.id).trim();
      const chatMsgs = chatMessagesMap.get(c.id) ?? [];
      const latestMsg = chatMsgs.reduce<ChatMessageRecord | null>((latest, m) => {
        if (!latest) return m;
        return getTimestampMs(m.createdAt) >= getTimestampMs(latest.createdAt) ? m : latest;
      }, null);
      const delivery =
        !typingLabel && !draftVal && latestMsg && latestMsg.senderUid === currentUser?.uid
          ? getMessageDeliveryStatus(latestMsg, c.id)
          : '';
      return `${c.id}:${c.updatedAt?.seconds ?? 0}:${counts.unreadCount}:${counts.totalMessages}:${pinnedSet.has(c.id) ? 1 : 0}:${mutedSet.has(c.id) ? 1 : 0}:${archivedSet.has(c.id) ? 1 : 0}:${lockedSet.has(c.id) ? 1 : 0}:${typingLabel}:${draftVal}:${delivery}:${c.lastMessage}`;
    })
    .join(';')}`;

  if (skipFetch && inboxSignature === lastInboxRenderSignature) {
    return;
  }

  const prevScrollY = window.scrollY;

  const emptySubtext =
    activeChatInboxFilter === 'unread'
      ? 'You are all caught up — no unread private messages.'
      : activeChatInboxFilter === 'archived'
      ? 'Archive quiet conversations from the ⋯ menu to keep your main inbox clean.'
      : activeChatInboxFilter === 'locked'
      ? 'Lock sensitive chats from the ⋯ menu to hide them behind your vault PIN.'
      : activeChatInboxFilter === 'groups'
      ? 'Create a Group Chat above to message up to 20 members together.'
      : currentUser
      ? 'Start a private 1-on-1 conversation with + New Chat or create a Group Chat.'
      : 'Sign in with Google to view and send private messages.';

  const vaultConfig = getChatVaultPinConfig(currentUser?.uid);
  const canBiometricUnlock = typeof window !== 'undefined' && 'PublicKeyCredential' in window;

  contentEl.innerHTML = `
    <div class="inbox-head">
      <div class="inbox-head-top">
        <h2>${escapeHtml(t('messagesTitle'))}</h2>
        <button class="icon-btn" id="messages-refresh" aria-label="Refresh">
          <svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
        </button>
      </div>
      <div class="inbox-head-actions">
        <button class="btn btn-compact primary" id="new-direct-chat-btn">+ New Chat</button>
        <button class="btn btn-compact" id="new-group-btn">+ ${escapeHtml(t('newGroup'))}</button>
        <button class="btn btn-compact inbox-toolbar-btn ${ghostMode ? 'is-active' : ''}" id="inbox-ghost-toggle" title="Hide read receipts, typing status, and chimes">${ghostMode ? 'Ghost On' : 'Ghost'}</button>
        <button class="btn btn-compact" id="inbox-tools-btn" title="Scheduler, Auto-Reply & Broadcast">Tools${schedQueueCount > 0 || autoReplyOn ? ` · ${schedQueueCount || 'AR'}` : ''}</button>
        ${
          unreadChatsCount > 0
            ? `<button class="btn btn-compact" id="inbox-mark-all-read">Mark all read</button>`
            : ''
        }
      </div>
    </div>
    ${ghostMode ? `<div class="inbox-ghost-banner"><span>Ghost Mode active · Read receipts, typing, and alert chimes are paused</span><button type="button" id="inbox-ghost-off">Turn off</button></div>` : ''}
    <div class="request-tabs inbox-filter-tabs" style="margin-bottom:10px">
      <button class="${activeChatInboxFilter === 'all' ? 'selected' : ''}" data-inbox-filter="all">All <span class="chat-meta-text">· ${mainInboxChats.length}</span></button>
      <button class="${activeChatInboxFilter === 'direct' ? 'selected' : ''}" data-inbox-filter="direct">Private <span class="chat-meta-text">· ${directCount}</span></button>
      <button class="${activeChatInboxFilter === 'groups' ? 'selected' : ''}" data-inbox-filter="groups">Groups <span class="chat-meta-text">· ${groupsCount}</span></button>
      <button class="${activeChatInboxFilter === 'unread' ? 'selected' : ''}" data-inbox-filter="unread">Unread ${unreadChatsCount > 0 ? `<span class="chat-unread-badge" style="height:18px;min-width:18px;font-size:10px">${unreadChatsCount}</span>` : `<span class="chat-meta-text">· 0</span>`}</button>
      <button class="${activeChatInboxFilter === 'archived' ? 'selected' : ''}" data-inbox-filter="archived">Archived <span class="chat-meta-text">· ${archivedChats.length}</span></button>
      <button class="${activeChatInboxFilter === 'locked' ? 'selected' : ''}" data-inbox-filter="locked">Locked <span class="chat-meta-text">· ${lockedChats.length}</span></button>
    </div>
    ${
      isLockedTabBlocked
        ? `<div class="chat-vault-card">
            <h3>Locked Chats Vault</h3>
            <p>${vaultConfig ? 'Enter your PIN to reveal hidden conversations.' : 'Set a 4–6 digit vault PIN to unlock and manage hidden chats.'}</p>
            <form id="vault-unlock-form" style="display:flex;flex-direction:column;align-items:center;gap:10px">
              <input id="vault-pin-entry" class="chat-pin-input" type="password" inputmode="numeric" maxlength="6" placeholder="••••" autocomplete="off" aria-label="Vault PIN">
              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
                <button type="submit" class="btn primary">${vaultConfig ? 'Unlock Vault' : 'Set PIN & Unlock'}</button>
                ${vaultConfig && canBiometricUnlock ? `<button type="button" class="btn" id="vault-bio-btn">Use Device Lock</button>` : ''}
              </div>
            </form>
          </div>`
        : filtered.length
        ? `<div class="chat-list-stack">${filtered
            .map((c) => {
              const title = getChatDisplayTitle(c);
              const peer = getChatPeerProfile(c);
              const isPinned = pinnedSet.has(c.id);
              const isMuted = mutedSet.has(c.id);
              const isArchived = archivedSet.has(c.id);
              const isLocked = lockedSet.has(c.id);
              const { unreadCount, totalMessages } = getChatCounts(c);
              const chatMsgs = chatMessagesMap.get(c.id) ?? [];
              const latestMsg = chatMsgs.reduce<ChatMessageRecord | null>((latest, m) => {
                if (!latest) return m;
                return getTimestampMs(m.createdAt) >= getTimestampMs(latest.createdAt) ? m : latest;
              }, null);
              const typingStatus = getChatTypingStatus(c, currentUser?.uid);
              const draftText = getChatDraft(currentUser?.uid, c.id).trim();
              const sentByMe = Boolean(latestMsg && latestMsg.senderUid === currentUser?.uid);
              const previewTickHtml =
                !typingStatus && !draftText && sentByMe
                  ? renderPreviewTickHtml(getMessageDeliveryStatus(latestMsg!, c.id))
                  : '';
              const previewPrefix = sentByMe
                ? 'You: '
                : c.isGroup && latestMsg?.senderUsername
                ? `@${latestMsg.senderUsername}: `
                : '';
              const previewClean = parseQuotedMessageText(c.lastMessage || '').body || c.lastMessage || 'Start chatting';
              const previewHtml = typingStatus
                ? renderTypingIndicatorHtml(typingStatus.label)
                : draftText
                ? `<span class="chat-draft-tag">Draft:</span>${escapeHtml(draftText)}`
                : `${previewTickHtml}${escapeHtml(previewPrefix)}${escapeHtml(previewClean)}`;
              const metaFlags = [
                isPinned ? 'Pinned' : '',
                isMuted ? 'Muted' : '',
                isArchived ? 'Archived' : '',
                isLocked ? 'Locked' : '',
                c.isGroup ? 'Group' : '',
              ].filter(Boolean);
              return `
                <div class="chat-row-shell" data-chat-shell-id="${escapeHtml(c.id)}">
                  <button class="chat-row-card ${unreadCount > 0 ? 'has-unread' : ''} ${isPinned ? 'is-pinned' : ''}" data-chat-id="${escapeHtml(c.id)}">
                    <span class="avatar-large" style="width:50px;height:50px;border-radius:50%;font-size:17px">${c.isGroup ? 'G' : avatarHtml(title, getMemberPhotoUrl(peer?.uid, peer?.photoUrl))}</span>
                    <span class="chat-row-main">
                      <span class="chat-row-top">
                        <span class="chat-row-title">${escapeHtml(title)}</span>
                        ${metaFlags.length ? `<span class="chat-meta-text">· ${escapeHtml(metaFlags.join(' · '))}</span>` : ''}
                        ${c.isGroup ? '' : renderPresenceHtml(peer)}
                      </span>
                      <div class="chat-row-preview">${previewHtml}</div>
                    </span>
                    <span class="chat-row-meta">
                      <small class="chat-row-time">${escapeHtml(formatTime(c.updatedAt))}</small>
                      <span style="display:flex;align-items:center;gap:6px">
                        ${unreadCount > 0 ? `<span class="chat-unread-badge">${unreadCount}</span>` : ''}
                        ${totalMessages > 0 ? `<span class="chat-meta-text">${totalMessages}</span>` : ''}
                      </span>
                    </span>
                  </button>
                  <button type="button" class="chat-row-more-btn" data-chat-more-id="${escapeHtml(c.id)}" aria-label="Actions for ${escapeHtml(title)}" title="More actions">⋯</button>
                </div>`;
            })
            .join('')}</div>`
        : `<div class="empty"><div class="empty-icon"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg></div><h2>${activeChatInboxFilter === 'all' ? 'No conversations yet' : 'Nothing here yet'}</h2><p>${emptySubtext}</p></div>`
    }`;

  lastInboxRenderSignature = inboxSignature;
  if (skipFetch && prevScrollY > 0) {
    window.scrollTo({ top: prevScrollY, behavior: 'instant' as ScrollBehavior });
  }

  document.getElementById('new-direct-chat-btn')?.addEventListener('click', openNewDirectChatModal);
  document.getElementById('new-group-btn')?.addEventListener('click', openCreateGroupModal);
  document.getElementById('inbox-ghost-toggle')?.addEventListener('click', () => {
    if (!currentUser?.uid) {
      toast('Sign in with Google to use Ghost Mode');
      return;
    }
    const next = !isGhostModeEnabled(currentUser.uid);
    setGhostModeEnabled(currentUser.uid, next);
    toast(next ? 'Ghost Mode ON · Read receipts & typing hidden' : 'Ghost Mode turned off');
    lastInboxRenderSignature = '';
    void renderMessages(searchInputEl.value, true);
  });
  document.getElementById('inbox-ghost-off')?.addEventListener('click', () => {
    if (!currentUser?.uid) {
      toast('Sign in with Google to use Ghost Mode');
      return;
    }
    setGhostModeEnabled(currentUser.uid, false);
    toast('Ghost Mode turned off');
    lastInboxRenderSignature = '';
    void renderMessages(searchInputEl.value, true);
  });
  document.getElementById('inbox-tools-btn')?.addEventListener('click', () => {
    if (!currentUser?.uid) {
      toast('Sign in with Google to use Inbox Power Tools');
      return;
    }
    openInboxPowerToolsModal('scheduled');
  });
  document.getElementById('inbox-mark-all-read')?.addEventListener('click', () => {
    unreadChats.forEach((c) => markChatAsRead(c));
    toast('All conversations marked read');
    lastInboxRenderSignature = '';
    void renderMessages(searchInputEl.value, true);
  });
  document.getElementById('messages-refresh')?.addEventListener('click', () => {
    lastInboxRenderSignature = '';
    void renderMessages(searchInputEl.value);
  });

  document.getElementById('vault-unlock-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const pinInput = document.getElementById('vault-pin-entry') as HTMLInputElement | null;
    const pin = pinInput?.value.trim() || '';
    if (!isValidVaultPin(pin)) {
      toast('Enter a 4–6 digit PIN');
      return;
    }
    const existingCfg = getChatVaultPinConfig(currentUser?.uid);
    if (!existingCfg) {
      setChatVaultPinConfig(currentUser?.uid, pin);
      vaultUnlockedInSession = true;
      toast('Vault PIN created and unlocked');
      lastInboxRenderSignature = '';
      void renderMessages(searchInputEl.value, true);
      return;
    }
    if (verifyVaultPin(pin, existingCfg.salt, existingCfg.hash)) {
      vaultUnlockedInSession = true;
      toast('Vault unlocked');
      lastInboxRenderSignature = '';
      void renderMessages(searchInputEl.value, true);
    } else {
      toast('Incorrect vault PIN');
      if (pinInput) pinInput.value = '';
    }
  });

  document.getElementById('vault-bio-btn')?.addEventListener('click', async () => {
    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);
      const cred = await navigator.credentials.get({
        publicKey: {
          challenge,
          timeout: 30000,
          userVerification: 'preferred',
        },
      });
      if (cred) {
        vaultUnlockedInSession = true;
        toast('Vault unlocked');
        lastInboxRenderSignature = '';
        void renderMessages(searchInputEl.value, true);
      }
    } catch {
      toast('Use your Vault PIN to unlock on this browser');
    }
  });

  contentEl.querySelectorAll<HTMLButtonElement>('[data-inbox-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.inboxFilter as 'all' | 'direct' | 'groups' | 'unread' | 'archived' | 'locked';
      if (!next || next === activeChatInboxFilter) return;
      if (next !== 'locked' && activeChatInboxFilter === 'locked') {
        vaultUnlockedInSession = false;
      }
      activeChatInboxFilter = next;
      lastInboxRenderSignature = '';
      void renderMessages(searchInputEl.value, true);
    });
  });

  contentEl.querySelectorAll<HTMLButtonElement>('[data-chat-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = chatsList.find((x) => x.id === btn.dataset.chatId) ?? null;
      if (found) {
        markChatAsRead(found);
        activeChat = found;
        lastInboxRenderSignature = '';
        void renderMessages();
      }
    });
  });

  const openRowMenu = (chatId: string) => {
    const found = chatsList.find((x) => x.id === chatId);
    if (found) {
      openChatRowActionsModal(found);
    }
  };

  contentEl.querySelectorAll<HTMLButtonElement>('[data-chat-more-id]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.chatMoreId;
      if (id) openRowMenu(id);
    });
  });

  contentEl.querySelectorAll<HTMLElement>('[data-chat-shell-id]').forEach((shell) => {
    const id = shell.dataset.chatShellId;
    if (!id) return;
    shell.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      openRowMenu(id);
    });
    attachLongPressHandler(shell, () => openRowMenu(id));
  });
}

function openVaultPinSetupModal(onDone: () => void): void {
  const existing = getChatVaultPinConfig(currentUser?.uid);
  openModal(`
    <h2>${existing ? 'Verify or Update Vault PIN' : 'Create Vault PIN'}</h2>
    <p>Protect locked chats with a 4–6 digit PIN on this device.</p>
    <form id="setup-vault-pin-form" style="display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:12px">
      <input id="setup-vault-pin-input" class="chat-pin-input" type="password" inputmode="numeric" maxlength="6" placeholder="••••" autocomplete="off" aria-label="4 to 6 digit PIN">
      <div style="display:flex;gap:8px">
        <button type="button" class="btn" id="setup-vault-cancel">Cancel</button>
        <button type="submit" class="btn primary">Save PIN</button>
      </div>
    </form>
  `);
  document.getElementById('setup-vault-cancel')?.addEventListener('click', closeModal);
  document.getElementById('setup-vault-pin-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = (document.getElementById('setup-vault-pin-input') as HTMLInputElement | null)?.value.trim() || '';
    if (!isValidVaultPin(val)) {
      toast('Enter a 4–6 digit PIN');
      return;
    }
    setChatVaultPinConfig(currentUser?.uid, val);
    vaultUnlockedInSession = true;
    closeModal();
    onDone();
  });
}

function openChatAppearanceModal(chat: ChatRecord, onChanged?: () => void): void {
  const uid = currentUser?.uid;
  const currentWp = getChatWallpaper(uid, chat.id);
  const currentTone = getChatTone(uid, chat.id);
  openModal(`
    <h2>Chat Theme & Tone</h2>
    <p>${escapeHtml(getChatDisplayTitle(chat))}</p>
    <div style="text-align:left;margin-top:10px">
      <div class="chat-field-label">Wallpaper Theme</div>
      <div class="chat-wp-swatches">
        ${CHAT_WALLPAPERS.map(
          (w) =>
            `<button type="button" class="chat-wp-swatch ${currentWp === w.id ? 'active' : ''}" data-pick-wp="${w.id}"><span class="chat-wp-dot" style="background:${w.swatch}"></span><span>${escapeHtml(w.label)}</span></button>`
        ).join('')}
      </div>
      <div class="chat-field-label" style="margin-top:14px">Alert Tone & Vibration</div>
      <div class="chat-action-list">
        ${CHAT_TONES.map(
          (tone) =>
            `<button type="button" class="chat-action-item" data-pick-tone="${tone.id}"><span>${escapeHtml(tone.label)} <span class="chat-meta-text">· ${escapeHtml(tone.description)}</span></span><span>${currentTone === tone.id ? 'Active' : 'Select'}</span></button>`
        ).join('')}
      </div>
    </div>
    <div style="margin-top:14px">
      <button type="button" class="btn" id="appearance-done-btn">Done</button>
    </div>
  `);
  document.getElementById('appearance-done-btn')?.addEventListener('click', closeModal);
  document.querySelectorAll<HTMLButtonElement>('[data-pick-wp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const wp = btn.dataset.pickWp as ChatWallpaperId;
      setChatWallpaper(uid, chat.id, wp);
      document.querySelectorAll<HTMLButtonElement>('[data-pick-wp]').forEach((b) => {
        b.classList.toggle('active', b.dataset.pickWp === wp);
      });
      onChanged?.();
      toast(`Wallpaper set to ${CHAT_WALLPAPERS.find((w) => w.id === wp)?.label || wp}`);
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-pick-tone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const toneId = btn.dataset.pickTone as ChatToneId;
      setChatTone(uid, chat.id, toneId);
      playChatAlertTone(toneId);
      openChatAppearanceModal(chat, onChanged);
      toast(`Alert tone: ${getChatToneSpec(toneId).label}`);
    });
  });
}

function openChatRowActionsModal(chat: ChatRecord): void {
  const uid = currentUser?.uid;
  if (!uid) return;
  const title = getChatDisplayTitle(chat);
  const pinned = getChatPrefSet('pinned', uid).has(chat.id);
  const muted = getChatPrefSet('muted', uid).has(chat.id);
  const archived = getChatPrefSet('archived', uid).has(chat.id);
  const locked = getChatPrefSet('locked', uid).has(chat.id);
  const isUnread = getChatCounts(chat).unreadCount > 0;
  const refresh = () => {
    lastInboxRenderSignature = '';
    syncTabBadges();
    void renderMessages(searchInputEl.value, true);
  };

  openModal(`
    <h2>${escapeHtml(title)}</h2>
    <div class="chat-action-list">
      <button type="button" class="chat-action-item" id="row-act-pin"><span>${pinned ? 'Unpin from top' : 'Pin to top'}</span><span>${pinned ? 'On' : ''}</span></button>
      <button type="button" class="chat-action-item" id="row-act-mute"><span>${muted ? 'Unmute alerts' : 'Mute alerts'}</span><span>${muted ? 'Muted' : ''}</span></button>
      <button type="button" class="chat-action-item" id="row-act-unread"><span>${isUnread ? 'Mark as read' : 'Mark as unread'}</span><span></span></button>
      <button type="button" class="chat-action-item" id="row-act-archive"><span>${archived ? 'Unarchive conversation' : 'Archive conversation'}</span><span></span></button>
      <button type="button" class="chat-action-item" id="row-act-lock"><span>${locked ? 'Unlock & unhide chat' : 'Lock & hide in Vault'}</span><span></span></button>
      <button type="button" class="chat-action-item" id="row-act-theme"><span>Wallpaper & custom tone</span><span>›</span></button>
      <button type="button" class="chat-action-item" id="row-act-schedule"><span>Schedule message</span><span>›</span></button>
      <button type="button" class="chat-action-item" id="row-act-export"><span>Export chat (.txt)</span><span>›</span></button>
    </div>
    <div style="margin-top:12px">
      <button type="button" class="btn" id="row-act-close">Close</button>
    </div>
  `);

  document.getElementById('row-act-close')?.addEventListener('click', closeModal);
  document.getElementById('row-act-pin')?.addEventListener('click', () => {
    const next = toggleChatPrefFlag('pinned', uid, chat.id);
    toast(next ? 'Conversation pinned' : 'Conversation unpinned');
    closeModal();
    refresh();
  });
  document.getElementById('row-act-mute')?.addEventListener('click', () => {
    const next = toggleChatPrefFlag('muted', uid, chat.id);
    toast(next ? 'Conversation muted' : 'Conversation unmuted');
    closeModal();
    refresh();
  });
  document.getElementById('row-act-unread')?.addEventListener('click', () => {
    if (isUnread) {
      markChatAsRead(chat);
      toast('Marked as read');
    } else {
      const set = getChatPrefSet('unread', uid);
      set.add(chat.id);
      saveChatPrefSet('unread', uid, set);
      toast('Marked as unread');
    }
    closeModal();
    refresh();
  });
  document.getElementById('row-act-archive')?.addEventListener('click', () => {
    const next = toggleChatPrefFlag('archived', uid, chat.id);
    toast(next ? 'Moved to Archived' : 'Moved back to inbox');
    closeModal();
    refresh();
  });
  document.getElementById('row-act-lock')?.addEventListener('click', () => {
    if (!locked && !getChatVaultPinConfig(uid)) {
      openVaultPinSetupModal(() => {
        const set = getChatPrefSet('locked', uid);
        set.add(chat.id);
        saveChatPrefSet('locked', uid, set);
        toast('Chat locked in Vault');
        refresh();
      });
      return;
    }
    const next = toggleChatPrefFlag('locked', uid, chat.id);
    toast(next ? 'Chat hidden in Locked Vault' : 'Chat unlocked');
    closeModal();
    refresh();
  });
  document.getElementById('row-act-theme')?.addEventListener('click', () => {
    openChatAppearanceModal(chat);
  });
  document.getElementById('row-act-schedule')?.addEventListener('click', () => {
    openScheduleMessageModal(chat, '');
  });
  document.getElementById('row-act-export')?.addEventListener('click', () => {
    const msgs = chatMessagesMap.get(chat.id) ?? [];
    exportChatHistoryFile(chat, msgs);
    closeModal();
  });
}

function openThreadMenuModal(
  chat: ChatRecord,
  getMessages: () => ChatMessageRecord[],
  onAppearanceChanged: () => void
): void {
  const uid = currentUser?.uid;
  if (!uid) return;
  const pinned = getChatPrefSet('pinned', uid).has(chat.id);
  const muted = getChatPrefSet('muted', uid).has(chat.id);
  const archived = getChatPrefSet('archived', uid).has(chat.id);
  const locked = getChatPrefSet('locked', uid).has(chat.id);
  const starredCount = getMsgFlagSet('starred', uid, chat.id).size;
  const hiddenCount = getMsgFlagSet('hidden', uid, chat.id).size;

  openModal(`
    <h2>${escapeHtml(getChatDisplayTitle(chat))}</h2>
    <div class="chat-action-list">
      <button type="button" class="chat-action-item" id="thr-act-starred"><span>Starred messages</span><span class="chat-meta-text">${starredCount}</span></button>
      <button type="button" class="chat-action-item" id="thr-act-hidden"><span>Hidden / Deleted messages</span><span class="chat-meta-text">${hiddenCount}</span></button>
      <button type="button" class="chat-action-item" id="thr-act-theme"><span>Wallpaper & alert tone</span><span>›</span></button>
      <button type="button" class="chat-action-item" id="thr-act-schedule"><span>Schedule message</span><span>›</span></button>
      <button type="button" class="chat-action-item" id="thr-act-pin"><span>${pinned ? 'Unpin conversation' : 'Pin conversation'}</span><span>${pinned ? 'On' : ''}</span></button>
      <button type="button" class="chat-action-item" id="thr-act-mute"><span>${muted ? 'Unmute conversation' : 'Mute conversation'}</span><span>${muted ? 'Muted' : ''}</span></button>
      <button type="button" class="chat-action-item" id="thr-act-unread"><span>Mark unread & exit</span><span>›</span></button>
      <button type="button" class="chat-action-item" id="thr-act-archive"><span>${archived ? 'Unarchive conversation' : 'Archive conversation'}</span><span></span></button>
      <button type="button" class="chat-action-item" id="thr-act-lock"><span>${locked ? 'Unlock from Vault' : 'Lock in Vault'}</span><span></span></button>
      <button type="button" class="chat-action-item" id="thr-act-export"><span>Export chat (.txt)</span><span>›</span></button>
    </div>
    <div style="margin-top:12px">
      <button type="button" class="btn" id="thr-act-close">Close</button>
    </div>
  `);

  document.getElementById('thr-act-close')?.addEventListener('click', closeModal);
  document.getElementById('thr-act-starred')?.addEventListener('click', () => {
    openStarredMessagesModal(chat, getMessages(), onAppearanceChanged);
  });
  document.getElementById('thr-act-hidden')?.addEventListener('click', () => {
    openHiddenMessagesModal(chat, getMessages(), onAppearanceChanged);
  });
  document.getElementById('thr-act-theme')?.addEventListener('click', () => {
    openChatAppearanceModal(chat, onAppearanceChanged);
  });
  document.getElementById('thr-act-schedule')?.addEventListener('click', () => {
    const input = document.getElementById('chat-msg-input') as HTMLInputElement | null;
    openScheduleMessageModal(chat, input?.value.trim() || '');
  });
  document.getElementById('thr-act-pin')?.addEventListener('click', () => {
    const next = toggleChatPrefFlag('pinned', uid, chat.id);
    toast(next ? 'Conversation pinned' : 'Conversation unpinned');
    closeModal();
  });
  document.getElementById('thr-act-mute')?.addEventListener('click', () => {
    const next = toggleChatPrefFlag('muted', uid, chat.id);
    toast(next ? 'Conversation muted' : 'Conversation unmuted');
    closeModal();
  });
  document.getElementById('thr-act-unread')?.addEventListener('click', () => {
    const set = getChatPrefSet('unread', uid);
    set.add(chat.id);
    saveChatPrefSet('unread', uid, set);
    cleanupChatSubscription();
    activeChat = null;
    closeModal();
    lastInboxRenderSignature = '';
    void renderMessages(searchInputEl.value, true);
    toast('Marked as unread');
  });
  document.getElementById('thr-act-archive')?.addEventListener('click', () => {
    const next = toggleChatPrefFlag('archived', uid, chat.id);
    toast(next ? 'Conversation archived' : 'Conversation unarchived');
    closeModal();
  });
  document.getElementById('thr-act-lock')?.addEventListener('click', () => {
    if (!locked && !getChatVaultPinConfig(uid)) {
      openVaultPinSetupModal(() => {
        const set = getChatPrefSet('locked', uid);
        set.add(chat.id);
        saveChatPrefSet('locked', uid, set);
        toast('Chat locked in Vault');
      });
      return;
    }
    const next = toggleChatPrefFlag('locked', uid, chat.id);
    toast(next ? 'Chat hidden in Locked Vault' : 'Chat unlocked');
    closeModal();
  });
  document.getElementById('thr-act-export')?.addEventListener('click', () => {
    exportChatHistoryFile(chat, getMessages());
    closeModal();
  });
}

function openMessageActionsModal(
  chat: ChatRecord,
  msg: ChatMessageRecord,
  cbs: { onReply: (ref: QuotedMessageRef) => void; onChanged: () => void }
): void {
  const uid = currentUser?.uid;
  if (!uid) return;
  const starredSet = getMsgFlagSet('starred', uid, chat.id);
  const isStarred = starredSet.has(msg.id);
  const activeReactions = new Set(getMsgReactionsMap(uid, chat.id)[msg.id] ?? []);
  const cleanCopyText = parseQuotedMessageText(msg.text || '').body || msg.text || '';

  openModal(`
    <h2>Message Actions</h2>
    <p style="font-size:12px;color:var(--muted);margin-bottom:6px">@${escapeHtml(msg.senderUsername)} · ${escapeHtml(formatTime(msg.createdAt))}</p>
    <div class="chat-reaction-strip">
      ${CHAT_REACTION_EMOJIS.map(
        (em) =>
          `<button type="button" class="chat-reaction-pick ${activeReactions.has(em) ? 'active' : ''}" data-pick-react="${escapeHtml(em)}" aria-label="React with ${escapeHtml(em)}">${em}</button>`
      ).join('')}
    </div>
    <div class="chat-action-list">
      <button type="button" class="chat-action-item" id="msg-act-reply"><span>Reply with quote</span><span>↩</span></button>
      <button type="button" class="chat-action-item" id="msg-act-forward"><span>Forward to another chat</span><span>↪</span></button>
      <button type="button" class="chat-action-item" id="msg-act-star"><span>${isStarred ? 'Remove star' : 'Star message'}</span><span>${isStarred ? '★' : '☆'}</span></button>
      ${cleanCopyText.trim() ? `<button type="button" class="chat-action-item" id="msg-act-copy"><span>Copy text</span><span>Copy</span></button>` : ''}
      ${isValidMediaImageUrl(msg.imageDataUrl) ? `<a class="chat-action-item" style="text-decoration:none" href="${escapeHtml(msg.imageDataUrl!)}" download="bitacorner-photo-${escapeHtml(msg.id)}.jpg"><span>Save photo</span><span>↓</span></a>` : ''}
      <button type="button" class="chat-action-item danger" id="msg-act-hide"><span>Delete for me (recoverable)</span><span>Hide</span></button>
    </div>
    <div style="margin-top:12px">
      <button type="button" class="btn" id="msg-act-close">Close</button>
    </div>
  `);

  document.getElementById('msg-act-close')?.addEventListener('click', closeModal);
  document.querySelectorAll<HTMLButtonElement>('[data-pick-react]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const em = btn.dataset.pickReact;
      if (!em) return;
      toggleMsgReaction(uid, chat.id, msg.id, em);
      closeModal();
      cbs.onChanged();
    });
  });
  document.getElementById('msg-act-reply')?.addEventListener('click', () => {
    closeModal();
    cbs.onReply({
      senderUsername: msg.senderUsername,
      text: cleanCopyText || (msg.imageDataUrl ? 'Photo' : msg.audioDataUrl ? 'Voice note' : 'Message'),
    });
  });
  document.getElementById('msg-act-forward')?.addEventListener('click', () => {
    openForwardMessageModal(msg);
  });
  document.getElementById('msg-act-star')?.addEventListener('click', () => {
    const next = getMsgFlagSet('starred', uid, chat.id);
    if (next.has(msg.id)) {
      next.delete(msg.id);
      toast('Star removed');
    } else {
      next.add(msg.id);
      toast('Message starred');
    }
    setMsgFlagSet('starred', uid, chat.id, next);
    closeModal();
    cbs.onChanged();
  });
  document.getElementById('msg-act-copy')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(cleanCopyText);
      toast('Message copied');
    } catch {
      toast('Unable to copy message');
    }
    closeModal();
  });
  document.getElementById('msg-act-hide')?.addEventListener('click', () => {
    const hidden = getMsgFlagSet('hidden', uid, chat.id);
    hidden.add(msg.id);
    setMsgFlagSet('hidden', uid, chat.id, hidden);
    toast('Hidden from your view (restore in ⋯ menu)');
    closeModal();
    cbs.onChanged();
  });
}

function openForwardMessageModal(msg: ChatMessageRecord): void {
  const candidates = chatsList;
  const rows = candidates
    .map(
      (c) =>
        `<button type="button" class="chat-action-item" data-fwd-chat-id="${escapeHtml(c.id)}"><span>${escapeHtml(getChatDisplayTitle(c))}</span><span class="chat-meta-text">${c.isGroup ? 'Group' : 'Private'}</span></button>`
    )
    .join('');
  openModal(`
    <h2>Forward Message</h2>
    <p>Choose a conversation to send this message to.</p>
    <div class="chat-action-list" style="max-height:280px;overflow:auto">
      ${rows || `<div class="empty" style="padding:18px"><p>No conversations available.</p></div>`}
    </div>
    <div style="margin-top:12px">
      <button type="button" class="btn" id="fwd-cancel-btn">Cancel</button>
    </div>
  `);
  document.getElementById('fwd-cancel-btn')?.addEventListener('click', closeModal);
  document.querySelectorAll<HTMLButtonElement>('[data-fwd-chat-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!publicProfile) return;
      const target = chatsList.find((c) => c.id === btn.dataset.fwdChatId);
      if (!target) return;
      btn.disabled = true;
      const rawBody = parseQuotedMessageText(msg.text || '').body || msg.text || '';
      const formatted = rawBody
        ? formatForwardedMessageText(`@${msg.senderUsername}`, rawBody)
        : msg.imageDataUrl
        ? `↪ Forwarded from @${msg.senderUsername}:\nPhoto`
        : msg.audioDataUrl
        ? `↪ Forwarded from @${msg.senderUsername}:\nVoice note`
        : '';
      try {
        await sendChatMessage(
          target,
          publicProfile,
          formatted,
          isValidMediaImageUrl(msg.imageDataUrl) ? msg.imageDataUrl : null,
          isValidMediaAudioUrl(msg.audioDataUrl) ? msg.audioDataUrl : null,
          msg.audioDurationSec ?? null
        );
        closeModal();
        toast(`Forwarded to ${getChatDisplayTitle(target)}`);
      } catch {
        btn.disabled = false;
        toast('Could not forward message');
      }
    });
  });
}

function openStarredMessagesModal(
  chat: ChatRecord,
  allMessages: ChatMessageRecord[],
  onChanged: () => void
): void {
  const uid = currentUser?.uid;
  if (!uid) return;
  const starredSet = getMsgFlagSet('starred', uid, chat.id);
  const starred = allMessages.filter((m) => starredSet.has(m.id));
  openModal(`
    <h2>Starred Messages</h2>
    <p>${escapeHtml(getChatDisplayTitle(chat))}</p>
    <div class="chat-action-list" style="max-height:320px;overflow:auto">
      ${
        starred.length
          ? starred
              .map(
                (m) => `<div class="chat-queue-item">
                  <div class="chat-queue-meta"><span>@${escapeHtml(m.senderUsername)} · ${escapeHtml(formatTime(m.createdAt))}</span><button type="button" class="btn btn-compact" data-unstar-msg="${escapeHtml(m.id)}">Unstar</button></div>
                  <div style="font-size:13px">${escapeHtml(parseQuotedMessageText(m.text || '').body || (m.imageDataUrl ? '[Photo]' : '[Voice note]'))}</div>
                </div>`
              )
              .join('')
          : `<div class="empty" style="padding:18px"><p>No starred messages in this chat yet.</p></div>`
      }
    </div>
    <div style="margin-top:12px"><button type="button" class="btn" id="starred-close-btn">Close</button></div>
  `);
  document.getElementById('starred-close-btn')?.addEventListener('click', closeModal);
  document.querySelectorAll<HTMLButtonElement>('[data-unstar-msg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.unstarMsg;
      if (!id) return;
      starredSet.delete(id);
      setMsgFlagSet('starred', uid, chat.id, starredSet);
      onChanged();
      openStarredMessagesModal(chat, allMessages, onChanged);
    });
  });
}

function openHiddenMessagesModal(
  chat: ChatRecord,
  allMessages: ChatMessageRecord[],
  onChanged: () => void
): void {
  const uid = currentUser?.uid;
  if (!uid) return;
  const hiddenSet = getMsgFlagSet('hidden', uid, chat.id);
  const hidden = allMessages.filter((m) => hiddenSet.has(m.id));
  openModal(`
    <h2>Hidden / Deleted Vault</h2>
    <p>Messages deleted locally can be restored anytime.</p>
    <div class="chat-action-list" style="max-height:320px;overflow:auto">
      ${
        hidden.length
          ? hidden
              .map(
                (m) => `<div class="chat-queue-item">
                  <div class="chat-queue-meta"><span>@${escapeHtml(m.senderUsername)} · ${escapeHtml(formatTime(m.createdAt))}</span><button type="button" class="btn btn-compact primary" data-restore-msg="${escapeHtml(m.id)}">Restore</button></div>
                  <div style="font-size:13px">${escapeHtml(parseQuotedMessageText(m.text || '').body || (m.imageDataUrl ? '[Photo]' : '[Voice note]'))}</div>
                </div>`
              )
              .join('')
          : `<div class="empty" style="padding:18px"><p>No hidden messages here.</p></div>`
      }
    </div>
    <div style="margin-top:12px;display:flex;gap:8px;justify-content:center">
      ${hidden.length ? `<button type="button" class="btn" id="restore-all-hidden-btn">Restore All</button>` : ''}
      <button type="button" class="btn" id="hidden-close-btn">Close</button>
    </div>
  `);
  document.getElementById('hidden-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('restore-all-hidden-btn')?.addEventListener('click', () => {
    setMsgFlagSet('hidden', uid, chat.id, new Set());
    onChanged();
    closeModal();
    toast('All hidden messages restored');
  });
  document.querySelectorAll<HTMLButtonElement>('[data-restore-msg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.restoreMsg;
      if (!id) return;
      hiddenSet.delete(id);
      setMsgFlagSet('hidden', uid, chat.id, hiddenSet);
      onChanged();
      openHiddenMessagesModal(chat, allMessages, onChanged);
    });
  });
}

function openScheduleMessageModal(
  preselectedChat: ChatRecord | null,
  initialText: string,
  onScheduled?: () => void
): void {
  const uid = currentUser?.uid;
  if (!uid || !chatsList.length) {
    toast('Open or create a conversation first');
    return;
  }
  const options = chatsList
    .map(
      (c) =>
        `<option value="${escapeHtml(c.id)}" ${preselectedChat?.id === c.id ? 'selected' : ''}>${escapeHtml(getChatDisplayTitle(c))}</option>`
    )
    .join('');
  openModal(`
    <h2>Schedule Message</h2>
    <p>Automatically sends when due while Bitacorner is open.</p>
    <form id="sched-msg-form">
      <label class="chat-field-label" for="sched-chat-select">Conversation</label>
      <select id="sched-chat-select" class="chat-modal-select">${options}</select>
      <label class="chat-field-label" for="sched-text-input">Message</label>
      <textarea id="sched-text-input" class="chat-modal-textarea" maxlength="${CHAT_MESSAGE_MAX}" placeholder="Write message to send later...">${escapeHtml(initialText)}</textarea>
      <label class="chat-field-label" for="sched-delay-select">Send after</label>
      <select id="sched-delay-select" class="chat-modal-select">
        <option value="30">30 seconds</option>
        <option value="60" selected>1 minute</option>
        <option value="300">5 minutes</option>
        <option value="1800">30 minutes</option>
        <option value="3600">1 hour</option>
      </select>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:14px">
        <button type="button" class="btn" id="sched-cancel-btn">Cancel</button>
        <button type="submit" class="btn primary">Schedule</button>
      </div>
    </form>
  `);
  document.getElementById('sched-cancel-btn')?.addEventListener('click', closeModal);
  document.getElementById('sched-msg-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const chatId = (document.getElementById('sched-chat-select') as HTMLSelectElement | null)?.value || '';
    const text = (document.getElementById('sched-text-input') as HTMLTextAreaElement | null)?.value.trim() || '';
    const delaySec = Number((document.getElementById('sched-delay-select') as HTMLSelectElement | null)?.value || '60');
    const target = chatsList.find((c) => c.id === chatId);
    if (!target || !text) {
      toast('Choose a chat and enter a message');
      return;
    }
    const queue = getScheduledMessagesQueue(uid);
    const nowMs = Date.now();
    queue.push({
      id: `sched-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      chatId: target.id,
      chatTitle: getChatDisplayTitle(target),
      text,
      sendAtMs: nowMs + Math.max(10, delaySec) * 1000,
      createdAtMs: nowMs,
    });
    saveScheduledMessagesQueue(uid, queue);
    onScheduled?.();
    closeModal();
    lastInboxRenderSignature = '';
    if (activeTab === 'Chat' && !activeChat) void renderMessages(searchInputEl.value, true);
    toast(`Scheduled for ${getChatDisplayTitle(target)}`);
  });
}

function openInboxPowerToolsModal(tab: 'scheduled' | 'autoreply' | 'broadcast'): void {
  const uid = currentUser?.uid;
  if (!uid) {
    toast('Sign in with Google to use Inbox Power Tools');
    return;
  }
  const nowMs = Date.now();
  const pending = getPendingScheduledMessages(getScheduledMessagesQueue(uid), nowMs);
  const rule = getAutoReplyRule(uid);

  const bodyHtml =
    tab === 'scheduled'
      ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <span class="chat-meta-text">${pending.length} queued</span>
          <button type="button" class="btn btn-compact primary" id="tools-add-sched">+ New Scheduled</button>
        </div>
        <div class="chat-action-list" style="max-height:260px;overflow:auto">
          ${
            pending.length
              ? pending
                  .map(
                    (item) => `<div class="chat-queue-item">
                      <div class="chat-queue-meta"><span>${escapeHtml(item.chatTitle)} · ${escapeHtml(formatScheduleCountdown(item.sendAtMs, nowMs))}</span>
                        <span style="display:flex;gap:6px">
                          <button type="button" class="btn btn-compact" data-sched-send-now="${escapeHtml(item.id)}">Send</button>
                          <button type="button" class="btn btn-compact" data-sched-del="${escapeHtml(item.id)}">Cancel</button>
                        </span>
                      </div>
                      <div style="font-size:13px">${escapeHtml(item.text)}</div>
                    </div>`
                  )
                  .join('')
              : `<div class="empty" style="padding:18px"><p>No scheduled messages yet.</p></div>`
          }
        </div>`
      : tab === 'autoreply'
      ? `
        <form id="tools-ar-form">
          <label class="chat-broadcast-check" style="margin-bottom:8px">
            <input type="checkbox" id="tools-ar-enabled" ${rule.enabled ? 'checked' : ''}>
            <span>Enable Auto-Reply while app is open</span>
          </label>
          <label class="chat-field-label" for="tools-ar-scope">Reply to</label>
          <select id="tools-ar-scope" class="chat-modal-select">
            <option value="direct" ${rule.scope === 'direct' ? 'selected' : ''}>Private 1-on-1 chats only</option>
            <option value="all" ${rule.scope === 'all' ? 'selected' : ''}>All chats including groups</option>
          </select>
          <label class="chat-field-label" for="tools-ar-msg">Away message</label>
          <textarea id="tools-ar-msg" class="chat-modal-textarea" maxlength="${CHAT_MESSAGE_MAX}">${escapeHtml(rule.message)}</textarea>
          <div style="margin-top:12px">
            <button type="submit" class="btn primary">Save Auto-Reply</button>
          </div>
        </form>`
      : `
        <form id="tools-bc-form">
          <label class="chat-field-label" for="tools-bc-msg">Message to broadcast</label>
          <textarea id="tools-bc-msg" class="chat-modal-textarea" maxlength="${CHAT_MESSAGE_MAX}" placeholder="Write one message to send to multiple chats..."></textarea>
          <div class="chat-field-label">Select recipients</div>
          <div class="chat-action-list" style="max-height:190px;overflow:auto">
            ${
              chatsList.length
                ? chatsList
                    .map(
                      (c) => `<label class="chat-broadcast-check"><input type="checkbox" name="bc-chat" value="${escapeHtml(c.id)}"><span>${escapeHtml(getChatDisplayTitle(c))}</span></label>`
                    )
                    .join('')
                : `<div class="empty" style="padding:14px"><p>No chats available.</p></div>`
            }
          </div>
          <div style="margin-top:12px">
            <button type="submit" class="btn primary" id="tools-bc-submit">Send Broadcast</button>
          </div>
        </form>`;

  openModal(`
    <h2>Inbox Power Tools</h2>
    <div class="chat-tools-tabs">
      <button type="button" class="${tab === 'scheduled' ? 'active' : ''}" data-tools-tab="scheduled">Scheduled</button>
      <button type="button" class="${tab === 'autoreply' ? 'active' : ''}" data-tools-tab="autoreply">Auto-Reply</button>
      <button type="button" class="${tab === 'broadcast' ? 'active' : ''}" data-tools-tab="broadcast">Broadcast</button>
    </div>
    ${bodyHtml}
    <div style="margin-top:14px">
      <button type="button" class="btn" id="tools-close-btn">Close</button>
    </div>
  `);

  document.getElementById('tools-close-btn')?.addEventListener('click', closeModal);
  document.querySelectorAll<HTMLButtonElement>('[data-tools-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.toolsTab as 'scheduled' | 'autoreply' | 'broadcast';
      if (next) openInboxPowerToolsModal(next);
    });
  });

  document.getElementById('tools-add-sched')?.addEventListener('click', () => {
    openScheduleMessageModal(null, '');
  });

  document.querySelectorAll<HTMLButtonElement>('[data-sched-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.schedDel;
      const next = getScheduledMessagesQueue(uid).filter((i) => i.id !== id);
      saveScheduledMessagesQueue(uid, next);
      toast('Scheduled message cancelled');
      openInboxPowerToolsModal('scheduled');
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-sched-send-now]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!publicProfile) return;
      const id = btn.dataset.schedSendNow;
      const queue = getScheduledMessagesQueue(uid);
      const item = queue.find((i) => i.id === id);
      const target = item ? chatsList.find((c) => c.id === item.chatId) : null;
      if (!item || !target) return;
      btn.disabled = true;
      try {
        await sendChatMessage(target, publicProfile, item.text);
        saveScheduledMessagesQueue(uid, queue.filter((i) => i.id !== id));
        toast(`Sent to ${item.chatTitle}`);
        openInboxPowerToolsModal('scheduled');
      } catch {
        btn.disabled = false;
        toast('Could not send right now');
      }
    });
  });

  document.getElementById('tools-ar-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const enabled = Boolean((document.getElementById('tools-ar-enabled') as HTMLInputElement | null)?.checked);
    const scope = ((document.getElementById('tools-ar-scope') as HTMLSelectElement | null)?.value === 'all' ? 'all' : 'direct') as 'direct' | 'all';
    const message = (document.getElementById('tools-ar-msg') as HTMLTextAreaElement | null)?.value.trim() || DEFAULT_AUTO_REPLY_MESSAGE;
    saveAutoReplyRule(uid, {
      enabled,
      scope,
      message,
      enabledAtMs: Date.now(),
    });
    lastInboxRenderSignature = '';
    if (activeTab === 'Chat' && !activeChat) void renderMessages(searchInputEl.value, true);
    toast(enabled ? 'Auto-Reply enabled' : 'Auto-Reply turned off');
    closeModal();
  });

  document.getElementById('tools-bc-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!publicProfile) return;
    const text = (document.getElementById('tools-bc-msg') as HTMLTextAreaElement | null)?.value.trim() || '';
    const selectedIds = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="bc-chat"]:checked')).map((el) => el.value);
    if (!text || !selectedIds.length) {
      toast('Enter a message and pick at least one chat');
      return;
    }
    const submitBtn = document.getElementById('tools-bc-submit') as HTMLButtonElement | null;
    if (submitBtn) submitBtn.disabled = true;
    let sent = 0;
    for (const chatId of selectedIds) {
      const target = chatsList.find((c) => c.id === chatId);
      if (!target) continue;
      try {
        await sendChatMessage(target, publicProfile, text);
        target.lastMessage = text.slice(0, REQUEST_MESSAGE_MAX);
        sent += 1;
      } catch {
        // Continue sending to remaining chats
      }
    }
    lastInboxRenderSignature = '';
    if (activeTab === 'Chat' && !activeChat) void renderMessages(searchInputEl.value, true);
    closeModal();
    toast(sent > 0 ? `Broadcast sent to ${sent} chat${sent === 1 ? '' : 's'}` : 'Broadcast failed');
  });
}

function renderWallet(which: 'Transactions' | 'Pending' | 'Earnings' | 'Withdraw' = activeWalletSubtab): void {
  activeWalletSubtab = which;
  const isSelected = (tab: 'Transactions' | 'Pending' | 'Earnings' | 'Withdraw') =>
    which === tab ? 'selected' : '';
  const activityTitle =
    which === 'Pending' ? 'Pending payments' :
    which === 'Earnings' ? 'Earnings' :
    which === 'Withdraw' ? 'Payouts' : 'Payment activity';
  const activityMessage =
    which === 'Pending'
      ? 'No pending payment records are available. Payment processing is not connected.'
      : which === 'Earnings'
        ? 'Earnings are unavailable because no payment provider or account is connected.'
        : which === 'Withdraw'
          ? 'Payouts are unavailable because no payment provider or account is connected.'
          : 'No payment history is available because no payment provider or account is connected.';

  contentEl.innerHTML = `
    <div class="section-head" style="margin-top:8px">
      <h2>Wallet &amp; payments</h2>
    </div>
    <div class="wallet-hero-card" role="status" aria-live="polite">
      <div>
        <div class="wallet-hero-label">Payment account status</div>
        <div class="wallet-balance" style="font-size:20px">Not connected</div>
        <p class="subnote" style="margin:8px 0 0">Balance unavailable — this screen is not connected to a payment provider. No money is held or represented here.</p>
      </div>
    </div>
    <div class="wallet-tabs" role="tablist" aria-label="Wallet sections">
      <button class="${isSelected('Transactions')}" id="wallet-tab-tx" role="tab" aria-selected="${which === 'Transactions'}">Activity</button>
      <button class="${isSelected('Pending')}" id="wallet-tab-pending" role="tab" aria-selected="${which === 'Pending'}">Pending</button>
      <button class="${isSelected('Earnings')}" id="wallet-earnings" role="tab" aria-selected="${which === 'Earnings'}">Earnings</button>
      <button class="${isSelected('Withdraw')}" id="wallet-withdraw" role="tab" aria-selected="${which === 'Withdraw'}">Payouts</button>
    </div>
    <section aria-labelledby="wallet-payment-options-title" style="margin-top:18px">
      <div class="section-head"><h2 id="wallet-payment-options-title">Payment options</h2></div>
      <button class="btn" id="wallet-mobile-money" type="button" aria-expanded="false" aria-controls="wallet-mobile-panel" style="margin-bottom:12px">Mobile Money</button>
      <section id="wallet-mobile-panel" hidden aria-labelledby="wallet-mobile-title" style="margin:0 0 18px;display:none">
        <div class="ws-card" style="padding:16px">
          <h3 id="wallet-mobile-title" style="margin:0 0 8px">Mobile Money</h3>
          <p class="subnote" role="status">Layout only. Not connected: payments, transfers and support are unavailable. Do not enter a PIN, password or one-time code.</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px;margin-top:14px">
            <article class="ws-card" style="padding:14px"><h4>Pay Bitacorner</h4><p class="subnote">Add money or make a payment when an approved provider is connected.</p><button class="btn" type="button" disabled>Unavailable</button></article>
            <article class="ws-card" style="padding:14px"><h4>Withdraw</h4><p class="subnote">Receive an eligible payout to Mobile Money when available.</p><button class="btn" type="button" disabled>Unavailable</button></article>
            <article class="ws-card" style="padding:14px"><h4>Send to a user</h4><p class="subnote">Transfers depend on provider approval and supported countries.</p><button class="btn" type="button" disabled>Unavailable</button></article>
            <article class="ws-card" style="padding:14px"><h4>Mobile Money details</h4><p class="subnote">Network and number selection will be available if supported.</p><fieldset disabled style="border:0;padding:0;margin:0"><label>Network <select aria-label="Mobile Money network"><option>Not connected</option></select></label><br><label>Phone number <input type="tel" placeholder="Unavailable" autocomplete="off"></label></fieldset></article>
            <article class="ws-card" style="padding:14px"><h4>History and fees</h4><p class="subnote">No records are loaded. Fees and transaction status are not available.</p></article>
            <article class="ws-card" style="padding:14px"><h4>Help from admin</h4><p class="subnote">Support is not connected on this screen yet.</p><button class="btn" type="button" disabled>Contact admin unavailable</button></article>
          </div>
        </div>
      </section>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px">
        <article class="ws-card" style="padding:16px">
          <h3 style="margin:0 0 8px">Collections</h3>
          <p class="subnote">Collect from another person. Mobile money, cards and bank transfers are not connected.</p>
          <button class="btn primary" type="button" disabled aria-disabled="true" style="opacity:.55;cursor:not-allowed">Unavailable — not connected</button>
        </article>
        <article class="ws-card" style="padding:16px">
          <h3 style="margin:0 0 8px">Payouts</h3>
          <p class="subnote">Withdraw to mobile money, a card or a bank account when a verified provider is connected.</p>
          <button class="btn primary" type="button" disabled aria-disabled="true" style="opacity:.55;cursor:not-allowed">Unavailable — not connected</button>
        </article>
        <article class="ws-card" style="padding:16px">
          <h3 style="margin:0 0 8px">Transfer to a user</h3>
          <p class="subnote">User-to-user transfers across supported mobile-money, card or bank rails are not connected.</p>
          <button class="btn primary" type="button" disabled aria-disabled="true" style="opacity:.55;cursor:not-allowed">Unavailable — not connected</button>
        </article>
      </div>
    </section>
    <div class="wallet-empty" style="margin-top:18px">
      <b>${activityTitle}</b>
      <p style="margin:8px 0 0">${activityMessage}</p>
      <p style="margin:8px 0 0;font-size:12px">No payment records or balances are loaded in this proposal.</p>
    </div>
    <p class="subnote" style="margin-top:14px">Do not enter card numbers, PINs, passwords or one-time codes here. No payment details are requested or stored by this screen.</p>`;

  document.getElementById('wallet-mobile-money')?.addEventListener('click', () => {
    const button = document.getElementById('wallet-mobile-money');
    const panel = document.getElementById('wallet-mobile-panel');
    if (!button || !panel) return;
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
    panel.hidden = expanded;
    panel.style.display = expanded ? 'none' : 'block';
  });
  document.getElementById('wallet-tab-tx')?.addEventListener('click', () => renderWallet('Transactions'));
  document.getElementById('wallet-tab-pending')?.addEventListener('click', () => renderWallet('Pending'));
  document.getElementById('wallet-earnings')?.addEventListener('click', () => renderWallet('Earnings'));
  document.getElementById('wallet-withdraw')?.addEventListener('click', () => renderWallet('Withdraw'));
}

function renderRequestCardHtml(r: ChatRequestRecord, direction: 'Incoming' | 'Outgoing'): string {
  const peerUid = direction === 'Incoming' ? r.senderUid : r.recipientUid;
  const peerName = direction === 'Incoming' ? r.senderName : r.recipientName;
  const peerUser = direction === 'Incoming' ? r.senderUsername : r.recipientUsername;
  const peerProfile = publicProfiles.find((p) => p.uid === peerUid) ?? null;
  const reqSec = r.updatedAt?.seconds ?? r.createdAt?.seconds ?? Number.MAX_SAFE_INTEGER;
  const isNewReq =
    (direction === 'Incoming' && r.status === 'pending') ||
    (direction === 'Outgoing' && r.status !== 'pending' && reqSec > reqsVisitPrevSec);
  const statusClass =
    r.status === 'accepted' ? 'accepted' : r.status === 'declined' ? 'declined' : 'pending';

  return `
    <div class="request-card ${isNewReq ? 'is-new' : ''}">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
        <div>
          <b>${escapeHtml(peerName)} <span class="handle-short">@${escapeHtml(peerUser)}</span></b>
          <div style="margin-top:4px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="chat-count-pill">${escapeHtml(direction === 'Incoming' ? t('incoming') : t('outgoing'))}</span>
            ${peerProfile ? renderPresenceHtml(peerProfile) : ''}
          </div>
        </div>
        <span style="display:flex;align-items:center;gap:6px">
          ${isNewReq ? '<span class="chat-unread-badge" style="height:18px;font-size:10px;padding:0 7px">New</span>' : ''}
          <span class="status-label ${statusClass}">${escapeHtml(r.status)}</span>
        </span>
      </div>
      <p style="font-size:13px;color:var(--ink-secondary);margin:10px 0 6px;line-height:1.45">${escapeHtml(r.message)}</p>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;padding-top:8px;border-top:1px solid var(--line-soft)">
        <small style="color:var(--muted)">${escapeHtml(formatTime(r.createdAt))}</small>
        <div style="display:flex;gap:8px">
          ${
            direction === 'Incoming' && r.status === 'pending'
              ? `<button class="btn btn-compact primary" data-req-accept="${escapeHtml(r.id)}">Accept</button>
                 <button class="btn btn-compact" data-req-decline="${escapeHtml(r.id)}">Decline</button>`
              : ''
          }
          ${
            direction === 'Outgoing' && r.status === 'pending'
              ? `<button class="btn btn-compact" data-req-cancel="${escapeHtml(r.id)}" style="color:var(--danger);border-color:#e8c7c7">Cancel</button>`
              : ''
          }
          ${
            r.status === 'accepted'
              ? `<button class="btn btn-compact primary" data-req-open-chat="${escapeHtml(peerUid)}">Open Chat</button>`
              : ''
          }
        </div>
      </div>
    </div>`;
}

async function renderRequests(
  which: 'All' | 'Incoming' | 'Outgoing' = activeRequestSubtab,
  skipFetch = false
): Promise<void> {
  activeRequestSubtab = which;

  if (currentUser && !skipFetch) {
    const [rawIn, rawOut] = await Promise.all([
      fetchRequests(currentUser.uid, 'Incoming'),
      fetchRequests(currentUser.uid, 'Outgoing'),
    ]);
    incomingRequestsList = rawIn;
    outgoingRequestsList = rawOut;
  }

  if (activeTab === 'Requests') markRequestsSeen();

  const incomingItems = currentUser
    ? incomingRequestsList.filter((r) => !isBlockedUid(r.senderUid))
    : [];
  const outgoingItems = currentUser
    ? outgoingRequestsList.filter((r) => !isBlockedUid(r.recipientUid))
    : [];

  const pendingIncomingCount = incomingItems.filter((r) => r.status === 'pending').length;
  const totalCount = incomingItems.length + outgoingItems.length;

  let bodyHtml = '';
  if (which === 'All') {
    if (!totalCount) {
      bodyHtml = `<div class="request-empty">No Incoming or Outgoing Requests yet</div>`;
    } else {
      bodyHtml += `
        <div class="section-head" style="margin-top:18px">
          <h2>${escapeHtml(t('incoming'))} (${incomingItems.length})</h2>
        </div>
        ${
          incomingItems.length
            ? `<div class="requests-grid">${incomingItems.map((r) => renderRequestCardHtml(r, 'Incoming')).join('')}</div>`
            : `<p style="font-size:13px;color:var(--muted);margin:6px 0 18px">No incoming requests</p>`
        }
        <div class="section-head" style="margin-top:24px">
          <h2>${escapeHtml(t('outgoing'))} (${outgoingItems.length})</h2>
        </div>
        ${
          outgoingItems.length
            ? `<div class="requests-grid">${outgoingItems.map((r) => renderRequestCardHtml(r, 'Outgoing')).join('')}</div>`
            : `<p style="font-size:13px;color:var(--muted);margin:6px 0 18px">No outgoing requests</p>`
        }`;
    }
  } else {
    const list = which === 'Incoming' ? incomingItems : outgoingItems;
    bodyHtml = list.length
      ? `<div class="requests-grid">${list.map((r) => renderRequestCardHtml(r, which)).join('')}</div>`
      : `<div class="request-empty">No ${escapeHtml(which)} Requests</div>`;
  }

  contentEl.innerHTML = `
    <div class="section-head">
      <h2 style="font-size:18px">${escapeHtml(t('requestsTitle'))}</h2>
      <div style="display:flex;align-items:center;gap:8px">
        <button class="btn" id="requests-invite-btn">+ ${escapeHtml(t('inviteFriends'))}</button>
        <button class="icon-btn" id="requests-refresh" aria-label="Refresh">
          <svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>
        </button>
      </div>
    </div>
    <div class="request-tabs" style="gap:18px">
      <button class="${which === 'All' ? 'selected' : ''}" id="req-tab-all">All <span class="chat-count-pill">${totalCount}</span></button>
      <button class="${which === 'Incoming' ? 'selected' : ''}" id="req-tab-in">${escapeHtml(t('incoming'))} ${pendingIncomingCount > 0 ? `<span class="chat-unread-badge" style="height:18px;min-width:18px;font-size:10px">${pendingIncomingCount}</span>` : `<span class="chat-count-pill">${incomingItems.length}</span>`}</button>
      <button class="${which === 'Outgoing' ? 'selected' : ''}" id="req-tab-out">${escapeHtml(t('outgoing'))} <span class="chat-count-pill">${outgoingItems.length}</span></button>
    </div>
    ${bodyHtml}`;

  document.getElementById('requests-invite-btn')?.addEventListener('click', () => openInviteFriendsModal());
  document.getElementById('requests-refresh')?.addEventListener('click', () => void renderRequests(which));
  document.getElementById('req-tab-all')?.addEventListener('click', () => void renderRequests('All'));
  document.getElementById('req-tab-in')?.addEventListener('click', () => void renderRequests('Incoming'));
  document.getElementById('req-tab-out')?.addEventListener('click', () => void renderRequests('Outgoing'));

  contentEl.querySelectorAll<HTMLButtonElement>('[data-req-accept]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!publicProfile || !currentUser) return;
      const reqItem = incomingItems.find((x) => x.id === btn.dataset.reqAccept);
      if (!reqItem) return;
      const chatId = await respondToChatRequest(reqItem, publicProfile, 'accepted');
      toast('Chat request accepted');
      if (chatId) {
        chatsList = await fetchMyChats(currentUser.uid);
        activeChat = chatsList.find((c) => c.id === chatId) ?? null;
        await showTab('Chat');
      } else {
        await renderRequests(which);
      }
    });
  });

  contentEl.querySelectorAll<HTMLButtonElement>('[data-req-decline]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!publicProfile) return;
      const reqItem = incomingItems.find((x) => x.id === btn.dataset.reqDecline);
      if (!reqItem) return;
      await respondToChatRequest(reqItem, publicProfile, 'declined');
      toast('Request declined');
      await renderRequests(which);
    });
  });

  contentEl.querySelectorAll<HTMLButtonElement>('[data-req-cancel]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const reqId = btn.dataset.reqCancel;
      if (!reqId) return;
      await cancelChatRequest(reqId);
      toast('Outgoing request cancelled');
      await renderRequests(which);
    });
  });

  contentEl.querySelectorAll<HTMLButtonElement>('[data-req-open-chat]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!currentUser || !publicProfile) return;
      const peerUid = btn.dataset.reqOpenChat;
      if (!peerUid) return;
      const sorted = [currentUser.uid, peerUid].sort();
      const targetChatId = `${sorted[0]}_${sorted[1]}`;
      chatsList = await fetchMyChats(currentUser.uid);
      let found = chatsList.find((c) => c.id === targetChatId) ?? null;
      if (!found) {
        const peer = publicProfiles.find((p) => p.uid === peerUid);
        if (peer) {
          const chatId = await startOrOpenDirectChat(publicProfile, peer);
          chatsList = await fetchMyChats(currentUser.uid);
          found = chatsList.find((c) => c.id === chatId) ?? null;
        }
      }
      activeChat = found;
      await showTab('Chat');
    });
  });
}

function openDetailEditor(field: 'name' | 'username' | 'bio' | 'category' | 'language'): void {
  if (field === 'language') {
    const current = getSavedLanguageSetting();
    contentEl.insertAdjacentHTML(
      'beforeend',
      `<section class="detailpage" id="detailpage">
        <header class="detailbar"><button class="backbtn" id="detail-back" type="button">←</button>${escapeHtml(t('languageLabel'))}</header>
        <form class="detailbody" id="detail-form">
          <label for="detail-value">${escapeHtml(t('languageLabel'))}</label>
          <select id="detail-value">
            ${(Object.keys(LANGUAGE_LABELS) as LangCode[])
              .map(
                (code) =>
                  `<option value="${code}" ${code === current ? 'selected' : ''}>${escapeHtml(LANGUAGE_LABELS[code])}</option>`
              )
              .join('')}
          </select>
          <div class="detail-hint">Device default detects your browser/device language automatically (${escapeHtml(navigator.language || 'en')}).</div>
          <button class="detail-save" type="submit">Save</button>
        </form>
      </section>`
    );
    document.getElementById('detail-back')?.addEventListener('click', () => void renderAccount('Settings'));
    document.getElementById('detail-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = (document.getElementById('detail-value') as HTMLSelectElement).value as LangCode;
      setLanguageSetting(val);
      applyLocalizedStaticChrome();
      void renderAccount('Settings');
      toast('Language updated');
    });
    return;
  }

  if (!currentUser || !privateProfile || !publicProfile) {
    requireSignedInModal('edit profile details');
    return;
  }

  const labels: Record<'name' | 'username' | 'bio' | 'category', [string, string, number]> = {
    name: ['Legal / Professional name', privateProfile.name, NAME_MAX],
    username: ['Username', privateProfile.username, USERNAME_MAX],
    bio: ['Tell us about yourself', privateProfile.bio, BIO_MAX],
    category: [t('primaryCategory'), publicProfile.category || '', 60],
  };

  const [label, value, max] = labels[field];
  const isBio = field === 'bio';
  const isCategory = field === 'category';
  const help =
    field === 'name'
      ? '* Legal / Professional name length must be 2–50 characters long'
      : field === 'username'
      ? '* Uppercase letters and special characters are not allowed<br>* Username length must be 2–15 characters long'
      : '';

  const inputHtml = isBio
    ? `<textarea id="detail-value" maxlength="${BIO_MAX}" placeholder="Enter bio">${escapeHtml(value)}</textarea><div id="detail-count" class="detail-count">${value.length}/${BIO_MAX}</div>`
    : isCategory
    ? `<select id="detail-value">
        <option value="" disabled ${!value ? 'selected' : ''}>Select your primary category...</option>
        ${CATEGORIES.filter((c) => c !== 'Following Activity')
          .map((c) => `<option value="${escapeHtml(c)}" ${c === value ? 'selected' : ''}>${escapeHtml(c)}</option>`)
          .join('')}
      </select>`
    : `<input id="detail-value" maxlength="${max}" value="${escapeHtml(value)}" placeholder="${escapeHtml(label)}"><div class="detail-count"><span id="detail-count">${value.length}</span>/${max}</div>`;

  contentEl.insertAdjacentHTML(
    'beforeend',
    `<section class="detailpage" id="detailpage">
      <header class="detailbar"><button class="backbtn" id="detail-back" type="button">←</button>${isBio ? 'Edit Bio' : 'Details'}</header>
      <form class="detailbody" id="detail-form">
        <label for="detail-value">${escapeHtml(label)}</label>
        ${inputHtml}
        <div class="detail-hint">${help}</div>
        <button class="detail-save" type="submit">Save</button>
      </form>
    </section>`
  );

  document.getElementById('detail-back')?.addEventListener('click', () => {
    void renderAccount('Settings');
  });

  const detailInput = document.getElementById('detail-value') as HTMLInputElement | HTMLTextAreaElement;
  const countEl = document.getElementById('detail-count');
  if (!isCategory && countEl) {
    detailInput.addEventListener('input', () => {
      countEl.textContent = isBio
        ? `${detailInput.value.length}/${BIO_MAX}`
        : String(detailInput.value.length);
    });
  }

  document.getElementById('detail-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const raw = detailInput.value.trim();

    if (field === 'name') {
      const err = validateName(raw);
      if (err) {
        toast(err);
        return;
      }
      await updateMyProfiles(currentUser.uid, { name: raw });
    } else if (field === 'username') {
      const err = validateUsername(raw);
      if (err) {
        toast(err);
        return;
      }
      const cleanUser = raw.trim().toLowerCase();
      const takenLocal = publicProfiles.some(
        (p) => p.uid !== currentUser?.uid && p.username === cleanUser
      );
      const takenRemote = takenLocal || (await isUsernameTaken(cleanUser, currentUser.uid));
      if (takenRemote) {
        toast('That username is already taken');
        return;
      }
      await updateMyProfiles(currentUser.uid, { username: cleanUser });
    } else if (field === 'bio') {
      const err = validateBio(raw);
      if (err) {
        toast(err);
        return;
      }
      await updateMyProfiles(currentUser.uid, { bio: raw });
    } else if (field === 'category') {
      if (!raw) {
        toast('Please select a primary category');
        return;
      }
      await updateMyProfiles(currentUser.uid, { category: raw });
    }

    await refreshAuthenticatedData();
    await renderAccount('Settings');
    toast('Profile updated in Firestore');
  });
}

function buildMyBackupSnapshot(): BackupSnapshotInput {
  if (!currentUser) {
    throw new Error('Sign in with Google first.');
  }
  const posts = myPostsCache
    .filter((p) => p.authorUid === currentUser?.uid)
    .map((p) => ({
      id: p.id,
      authorUid: p.authorUid,
      authorName: p.authorName,
      authorUsername: p.authorUsername,
      text: p.text,
      visibility: p.visibility,
      ...(p.videoUrl ? { videoUrl: p.videoUrl } : {}),
      ...(p.videoMime ? { videoMime: p.videoMime } : {}),
      ...(typeof p.videoSize === 'number' ? { videoSize: p.videoSize } : {}),
      ...(typeof p.videoDurationSec === 'number' ? { videoDurationSec: p.videoDurationSec } : {}),
      ...(typeof p.createdAt?.seconds === 'number' ? { createdAtSec: p.createdAt.seconds } : {}),
      ...(typeof p.updatedAt?.seconds === 'number' ? { updatedAtSec: p.updatedAt.seconds } : {}),
    }));

  return {
    profile: {
      uid: currentUser.uid,
      name: privateProfile?.name || publicProfile?.name || currentUser.displayName || '',
      username: privateProfile?.username || publicProfile?.username || '',
      email: privateProfile?.email || currentUser.email || '',
      bio: privateProfile?.bio || publicProfile?.bio || '',
      category: publicProfile?.category || '',
      availableToTalk: privateProfile?.availableToTalk ?? true,
      isPublic: publicProfile?.isPublic ?? true,
      tier: privateProfile?.tier === 'Premium' ? 'Premium' : 'Basic',
      verified: Boolean(publicProfile?.verified),
      ...(publicProfile?.photoUrl ? { photoUrl: publicProfile.photoUrl } : {}),
    },
    accountSettings: {
      announcements: notifSettings?.announcements !== false,
      privateMessages: notifSettings?.privateMessages !== false,
      groupAlerts: notifSettings?.groupAlerts !== false,
      language: getSavedLanguageSetting(),
    },
    posts,
  };
}

function formatBackupTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleString();
}

function openGDriveConfirmModal(params: {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}): void {
  openModal(`
    <div class="sheet-title">${escapeHtml(params.title)}</div>
    <p class="bottom-sheet-copy">${escapeHtml(params.body)}</p>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
      <button class="btn" id="gdrive-confirm-cancel">Cancel</button>
      <button class="btn primary" id="gdrive-confirm-proceed">${escapeHtml(params.confirmLabel)}</button>
    </div>
  `);
  document.getElementById('gdrive-confirm-cancel')?.addEventListener('click', closeModal);
  document.getElementById('gdrive-confirm-proceed')?.addEventListener('click', async () => {
    const btn = document.getElementById('gdrive-confirm-proceed') as HTMLButtonElement | null;
    if (btn) btn.disabled = true;
    closeModal();
    await params.onConfirm();
  });
}

async function renderGoogleDrivePanel(): Promise<void> {
  if (!currentUser || !isAdminAccountEmail(currentUser.email, currentUser.emailVerified)) {
    await renderAccount('Settings');
    return;
  }

  const gdriveStatus: GoogleDriveStatus = await getGoogleDriveStatus().catch(() => ({
    connected: false,
    sessionActive: false,
    configured: true,
    backendAvailable: false,
    preferences: {
      includeProfileAndSettings: true,
      includePosts: true,
      includeVideos: true,
    },
    message: 'Google Drive is ready to connect.',
  }));

  const isPersonalConnected = gdriveStatus.connected;
  const isSessionActive = gdriveStatus.sessionActive;
  const consentOptedIn = Boolean(gdriveStatus.consent?.optedIn);
  const myOwnedPosts = myPostsCache.filter((p) => p.authorUid === currentUser?.uid);
  const myPostsCount = myOwnedPosts.length;
  const myVideosCount = myOwnedPosts.filter((p) => Boolean(p.videoUrl)).length;
  const prefs = gdriveStatus.preferences;
  const adminDest = gdriveStatus.adminDestination;

  const r2Status: {
    configured?: boolean;
    bucketName?: string;
    publicUrlConfigured?: boolean;
    autoSync?: {
      pendingCount?: number;
      lastSyncedCount?: number;
    };
  } | null = gdriveStatus.isAdmin
    ? await fetch(apiUrl('/api/r2/status'))
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
    : null;

  if (!gdriveStatus.isAdmin) {
    await renderAccount('Settings');
    return;
  }

  const adminSectionHtml = gdriveStatus.isAdmin
    ? `
      <div class="member" style="margin-top:14px;border:1px solid #b7e4d0;background:var(--surface-tint)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <b>Central Media Database (Videos · Audio · Images)</b>
          <span class="subnote" style="font-weight:700;color:${r2Status?.configured ? 'var(--emerald-dark)' : '#9b5208'}">${r2Status?.configured ? 'R2 Connected' : 'Local Disk Fallback'}</span>
        </div>
        <p class="subnote" style="margin-top:6px">
          All member videos, voice notes/audio, and images should be served from central object storage (Cloudflare R2 bucket <code>${escapeHtml(r2Status?.bucketName || 'bitacorner-media')}</code>). Google Drive is reserved strictly for admin backups — never as a public streaming server for users.
        </p>
        <div style="margin-top:8px;background:#fff;border:1px solid #d7e8df;border-radius:10px;padding:10px;font-size:12px;color:#3f4b45">
          <div>R2 storage status: <b>${r2Status?.configured ? 'Configured & Ready' : 'Not configured (using server disk)'}</b></div>
          ${typeof r2Status?.autoSync?.lastSyncedCount === 'number' ? `<div>Last synced batch: <b>${r2Status.autoSync.lastSyncedCount}</b></div>` : ''}
          ${typeof r2Status?.autoSync?.pendingCount === 'number' ? `<div>Pending on server disk: <b>${r2Status.autoSync.pendingCount}</b></div>` : ''}
        </div>
      </div>
      <div class="member" style="margin-top:14px;border:1px solid #dbe4df">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <b>Administrator Google Drive Destination</b>
          <span class="subnote">${escapeHtml(gdriveStatus.adminEmail || 'muyimbwad3@gmail.com')}</span>
        </div>
        <p class="subnote" style="margin-top:8px">
          Separate destination record using narrow <code>drive.file</code> scope. Remains disabled until its schema is verified. Only users who explicitly opted in (with profile, settings, and posts — never messages) are included.
        </p>
        <div style="margin-top:10px;background:#f8f9f8;border-radius:10px;padding:10px;font-size:12px;color:#3f4b45">
          <div>Connection: <b>${adminDest?.connected ? `Connected (${escapeHtml(adminDest.account?.email || adminDest.account?.displayName || 'Admin Drive')})` : 'Not connected'}</b></div>
          <div>Schema status: <b>${adminDest?.schemaVerified ? (adminDest.enabled ? 'Verified & Enabled' : 'Verified (Disabled)') : 'Disabled until schema verified'}</b></div>
          <div>Consented users ready: <b>${adminDest?.consentedUsersCount ?? 0}</b></div>
          <div>Last admin backup: <b>${escapeHtml(formatBackupTimestamp(adminDest?.lastBackupAt))}</b></div>
        </div>
        ${
          adminDest?.consentedUsers?.length
            ? `<div style="margin-top:10px;font-size:12px;color:#4f5c55">
                <div style="font-weight:700;margin-bottom:4px">Consented User Snapshots:</div>
                ${adminDest.consentedUsers
                  .map(
                    (u) =>
                      `<div style="padding:4px 0;border-bottom:1px solid #eef2ef">${escapeHtml(u.name)}${u.username ? ` (@${escapeHtml(u.username)})` : ''} · ${u.postsCount} post(s)</div>`
                  )
                  .join('')}
              </div>`
            : ''
        }
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          ${
            !adminDest?.connected
              ? `<button class="btn primary" id="gdrive-admin-connect-btn">Connect Admin Google Drive</button>`
              : `<button class="btn" id="gdrive-admin-disconnect-btn">Disconnect Admin Drive</button>`
          }
          ${
            adminDest?.connected
              ? `<button class="btn" id="gdrive-admin-verify-btn">${adminDest.enabled ? 'Disable Admin Destination' : 'Verify Schema & Enable'}</button>`
              : ''
          }
          <button class="btn primary" id="gdrive-admin-backup-btn" ${
            adminDest?.connected && adminDest.schemaVerified && adminDest.enabled && (adminDest.consentedUsersCount ?? 0) > 0
              ? ''
              : 'disabled style="opacity:0.6;cursor:not-allowed"'
          }>Back Up Consented Users to Admin Drive</button>
        </div>
      </div>
      <div class="member" style="margin-top:14px;border:1px solid #dbe4df">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <b>Spaceship Web Hosting Backup Storage</b>
          <span class="subnote" id="webhost-backup-badge">Ready to check</span>
        </div>
        <p class="subnote" style="margin-top:8px">
          Stores encrypted-in-transit JSON backups and uploaded videos outside <code>public_html</code> on your Spaceship Web Hosting disk via a private PHP receiver. Requires <code>WEBHOST_BACKUP_URL</code> and <code>WEBHOST_BACKUP_TOKEN</code> on the backend.
        </p>
        <div id="webhost-backup-status-box" style="margin-top:10px;background:#f8f9f8;border-radius:10px;padding:10px;font-size:12px;color:#3f4b45">
          Tap <b>Test Spaceship Storage</b> to verify your hosting connection and writable folder.
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn" id="webhost-backup-test-btn">Test Spaceship Storage</button>
          <button class="btn" id="webhost-backup-download-site-btn">Download Built Site (ZIP)</button>
          <button class="btn" id="webhost-backup-download-php-btn">Download PHP Receiver</button>
          <button class="btn primary" id="webhost-backup-run-btn">Back Up to Spaceship</button>
        </div>
      </div>`
    : '';

  const statusPillText = isPersonalConnected
    ? isSessionActive
      ? 'Connected'
      : 'Saved Connection'
    : 'Ready to Connect';

  contentEl.innerHTML = `
    <div class="subpage-header">
      <button class="icon-btn" id="gdrive-back" aria-label="Back">←</button>
      <div class="subpage-header-title">
        <b>${escapeHtml(t('gdriveLabel'))}</b>
        <small>Backup profile, posts & real video files to Google Drive</small>
      </div>
    </div>
    <div style="padding:18px 0">
      <div class="member">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <b>Personal Google Drive Backup</b>
          <span class="subnote" style="font-weight:700;color:${isPersonalConnected ? 'var(--emerald-deep)' : 'var(--ink-secondary)'}">${statusPillText}</span>
        </div>
        <div class="notice" style="margin-top:8px">
          Uses narrow <code>drive.file</code> permission only — Bitacorner can only access backup files it creates in your <b>Bitacorner Backups</b> &amp; <b>Bitacorner Videos</b> folders.
        </div>
        <div style="margin-top:12px;background:#f8f9f8;border-radius:12px;padding:12px;font-size:12px;color:#4f5c55">
          <div style="font-weight:700;margin-bottom:6px">Choose What to Back Up:</div>
          <label style="display:flex;align-items:center;gap:8px;margin-bottom:6px;cursor:pointer">
            <input type="checkbox" id="gdrive-opt-profile" ${prefs.includeProfileAndSettings ? 'checked' : ''} />
            <span>Profile details &amp; account settings</span>
          </label>
          <label style="display:flex;align-items:center;gap:8px;margin-bottom:6px;cursor:pointer">
            <input type="checkbox" id="gdrive-opt-posts" ${prefs.includePosts ? 'checked' : ''} />
            <span>Timeline posts &amp; captions (<b>${myPostsCount}</b> post(s))</span>
          </label>
          <label style="display:flex;align-items:center;gap:8px;margin-bottom:8px;cursor:pointer">
            <input type="checkbox" id="gdrive-opt-videos" ${prefs.includeVideos ? 'checked' : ''} />
            <span><b>Actual video files</b> (uploads real MP4/WebM files for <b>${myVideosCount}</b> video(s) into Google Drive)</span>
          </label>
          <div style="font-size:11px;color:#5d6b64;border-top:1px solid #e6ece8;padding-top:6px">
            <b>Privacy &amp; Security:</b> Private and group messages are never accessed or backed up. Connection preferences stay saved securely in your account even if the server restarts.
          </div>
        </div>
        ${
          isPersonalConnected
            ? `<div style="margin-top:12px;font-size:13px;color:#27332d">
                <div>Account: <b>${escapeHtml(gdriveStatus.account?.email || gdriveStatus.account?.displayName || 'Connected Google Drive')}</b></div>
                <div class="subnote" style="margin-top:2px">Last backup: ${escapeHtml(formatBackupTimestamp(gdriveStatus.lastBackupAt))}${
                  gdriveStatus.lastBackupSummary
                    ? ` · ${gdriveStatus.lastBackupSummary.postsBackedUp} post(s), ${gdriveStatus.lastBackupSummary.videosBackedUp} video file(s)`
                    : ''
                }</div>
                ${
                  !isSessionActive
                    ? `<div class="subnote" style="margin-top:6px;color:var(--emerald-deep)">Connection is saved across restarts. Clicking Upload Backup will refresh Google Drive authorization in one tap.</div>`
                    : ''
                }
                <label style="display:flex;align-items:flex-start;gap:8px;margin-top:12px;font-size:12px;color:#334039;cursor:pointer">
                  <input type="checkbox" id="gdrive-personal-consent-chk" checked style="margin-top:2px" />
                  <span>I explicitly consent to upload my selected Bitacorner data &amp; video files (no messages) to my Google Drive.</span>
                </label>
              </div>`
            : `<p class="subnote" style="margin-top:10px">${escapeHtml(gdriveStatus.message || 'Connect your Google Drive account to enable real backups.')}</p>`
        }
        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
          ${
            !isPersonalConnected
              ? `<button class="btn primary" id="gdrive-connect-btn">${escapeHtml(t('connectGdrive'))}</button>`
              : `<button class="btn primary" id="gdrive-backup-btn">${escapeHtml(t('uploadProfileBackup'))}</button>
                 <button class="btn" id="gdrive-disconnect-btn">${escapeHtml(t('disconnectGdrive'))}</button>`
          }
        </div>
      </div>

      <div class="member" style="margin-top:14px">
        <b>Administrator Backup Consent (<code>muyimbwad3@gmail.com</code>)</b>
        <p class="subnote" style="margin-top:6px">
          Optional: allow the verified administrator to include your profile, account settings, and posts in admin backups. Private and group messages are strictly excluded. You can revoke this anytime.
        </p>
        <div style="margin-top:10px;font-size:12px;color:#3f4b45">
          Status: <b>${consentOptedIn ? `Consented (${escapeHtml(formatBackupTimestamp(gdriveStatus.consent?.consentedAt))})` : gdriveStatus.consent?.revokedAt ? `Revoked (${escapeHtml(formatBackupTimestamp(gdriveStatus.consent?.revokedAt))})` : 'Not consented'}</b>
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          ${
            consentOptedIn
              ? `<button class="btn" id="gdrive-consent-revoke-btn">Revoke Admin Backup Consent</button>`
              : `<button class="btn primary" id="gdrive-consent-grant-btn">Consent to Admin Backup (Profile & Posts Only)</button>`
          }
        </div>
      </div>
      <div id="gdrive-feedback" class="subnote" style="display:none;margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff4f4;color:#9b1c1c;border:1px solid #f5c2c2"></div>
      ${adminSectionHtml}
    </div>`;

  const showDriveFeedback = (msg: string, isError = true) => {
    const el = document.getElementById('gdrive-feedback');
    if (el) {
      el.textContent = msg;
      el.style.display = 'block';
      el.style.background = isError ? '#fff4f4' : '#eefaf4';
      el.style.color = isError ? '#9b1c1c' : '#0b6b49';
      el.style.borderColor = isError ? '#f5c2c2' : '#b7e7d2';
    }
    toast(msg);
  };

  const readSelectedBackupOptions = (): DriveBackupOptions => ({
    includeProfileAndSettings: Boolean(
      (document.getElementById('gdrive-opt-profile') as HTMLInputElement | null)?.checked
    ),
    includePosts: Boolean(
      (document.getElementById('gdrive-opt-posts') as HTMLInputElement | null)?.checked
    ),
    includeVideos: Boolean(
      (document.getElementById('gdrive-opt-videos') as HTMLInputElement | null)?.checked
    ),
  });

  ['gdrive-opt-profile', 'gdrive-opt-posts', 'gdrive-opt-videos'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', () => {
      void saveDriveBackupPreferences(readSelectedBackupOptions()).catch(() => undefined);
    });
  });

  document.getElementById('gdrive-back')?.addEventListener('click', () => void renderAccount('Settings'));

  document.getElementById('gdrive-connect-btn')?.addEventListener('click', async () => {
    const btn = document.getElementById('gdrive-connect-btn') as HTMLButtonElement | null;
    if (btn) btn.disabled = true;
    try {
      await connectGoogleDrive('personal');
      toast('Google Drive connected');
      await renderGoogleDrivePanel();
    } catch (err) {
      showDriveFeedback(err instanceof Error ? err.message : 'Google Drive connection failed.');
      if (btn) btn.disabled = false;
    }
  });

  document.getElementById('gdrive-backup-btn')?.addEventListener('click', async () => {
    const chk = document.getElementById('gdrive-personal-consent-chk') as HTMLInputElement | null;
    if (!chk?.checked) {
      showDriveFeedback('Please tick the consent box before backing up to Google Drive.');
      return;
    }
    const opts = readSelectedBackupOptions();
    if (!opts.includeProfileAndSettings && !opts.includePosts && !opts.includeVideos) {
      showDriveFeedback('Select at least one item to back up.');
      return;
    }
    const scopeParts = [
      opts.includeProfileAndSettings ? 'profile & settings' : '',
      opts.includePosts ? 'posts' : '',
      opts.includeVideos ? `${myVideosCount} actual video file(s)` : '',
    ].filter(Boolean);
    openGDriveConfirmModal({
      title: 'Upload Backup to Google Drive',
      body: `This will back up ${scopeParts.join(', ')} (no messages) into your Google Drive "Bitacorner Backups" and "Bitacorner Videos" folders. Continue?`,
      confirmLabel: 'Upload Backup',
      onConfirm: async () => {
        const backupBtn = document.getElementById('gdrive-backup-btn') as HTMLButtonElement | null;
        if (backupBtn) {
          backupBtn.disabled = true;
          backupBtn.textContent = 'Backing up...';
        }
        try {
          const snapshot = buildMyBackupSnapshot();
          const result = await backupToGoogleDrive(true, snapshot, opts);
          const videoNote =
            opts.includeVideos && result.videosBackedUp > 0
              ? ` and ${result.videosBackedUp} video file(s)`
              : '';
          const missingNote =
            result.videosMissing > 0
              ? ` (${result.videosMissing} expired video file(s) no longer on temporary server storage)`
              : '';
          showDriveFeedback(
            `Backup saved to Google Drive: ${result.postsBackedUp} post(s)${videoNote}${missingNote}.`,
            false
          );
          await renderGoogleDrivePanel();
        } catch (err) {
          showDriveFeedback(err instanceof Error ? err.message : 'Google Drive backup failed.');
          if (backupBtn) {
            backupBtn.disabled = false;
            backupBtn.textContent = t('uploadProfileBackup');
          }
        }
      },
    });
  });

  document.getElementById('gdrive-disconnect-btn')?.addEventListener('click', () => {
    openGDriveConfirmModal({
      title: 'Disconnect Google Drive',
      body: 'This will disconnect Google Drive from Bitacorner and clear the saved session. Backup files already stored in your Drive will remain.',
      confirmLabel: 'Disconnect',
      onConfirm: async () => {
        try {
          await disconnectGoogleDrive('personal');
          toast('Google Drive disconnected');
          await renderGoogleDrivePanel();
        } catch (err) {
          showDriveFeedback(err instanceof Error ? err.message : 'Could not disconnect Google Drive.');
        }
      },
    });
  });

  document.getElementById('gdrive-consent-grant-btn')?.addEventListener('click', () => {
    openGDriveConfirmModal({
      title: 'Grant Admin Backup Consent',
      body: 'Only your profile, account settings, and posts will be staged for verified administrator backups (muyimbwad3@gmail.com). Private and group messages are never included. Proceed?',
      confirmLabel: 'Grant Consent',
      onConfirm: async () => {
        try {
          const snapshot = buildMyBackupSnapshot();
          await updateAdminBackupConsent(true, snapshot);
          toast('Admin backup consent saved');
          await renderGoogleDrivePanel();
        } catch (err) {
          showDriveFeedback(err instanceof Error ? err.message : 'Could not save admin backup consent.');
        }
      },
    });
  });

  document.getElementById('gdrive-consent-revoke-btn')?.addEventListener('click', () => {
    openGDriveConfirmModal({
      title: 'Revoke Admin Backup Consent',
      body: 'This immediately revokes your consent and deletes your staged admin backup snapshot from Bitacorner.',
      confirmLabel: 'Revoke Consent',
      onConfirm: async () => {
        try {
          await updateAdminBackupConsent(false);
          toast('Admin backup consent revoked');
          await renderGoogleDrivePanel();
        } catch (err) {
          showDriveFeedback(err instanceof Error ? err.message : 'Could not revoke admin backup consent.');
        }
      },
    });
  });

  document.getElementById('gdrive-admin-connect-btn')?.addEventListener('click', async () => {
    try {
      await connectGoogleDrive('admin');
      toast('Admin Google Drive connected — verify schema to enable');
      await renderGoogleDrivePanel();
    } catch (err) {
      showDriveFeedback(err instanceof Error ? err.message : 'Could not connect Admin Google Drive.');
    }
  });

  document.getElementById('gdrive-admin-disconnect-btn')?.addEventListener('click', () => {
    openGDriveConfirmModal({
      title: 'Disconnect Admin Google Drive',
      body: 'Revoke and remove the stored Admin Google Drive destination credentials?',
      confirmLabel: 'Disconnect Admin Drive',
      onConfirm: async () => {
        try {
          await disconnectGoogleDrive('admin');
          toast('Admin Google Drive disconnected');
          await renderGoogleDrivePanel();
        } catch (err) {
          showDriveFeedback(err instanceof Error ? err.message : 'Could not disconnect Admin Google Drive.');
        }
      },
    });
  });

  document.getElementById('gdrive-admin-verify-btn')?.addEventListener('click', async () => {
    try {
      const nextEnabled = !(adminDest?.enabled);
      await verifyAdminDriveDestination(nextEnabled);
      toast(nextEnabled ? 'Admin Drive schema verified & enabled' : 'Admin Drive destination disabled');
      await renderGoogleDrivePanel();
    } catch (err) {
      showDriveFeedback(err instanceof Error ? err.message : 'Could not update admin destination verification.');
    }
  });

  document.getElementById('gdrive-admin-backup-btn')?.addEventListener('click', () => {
    openGDriveConfirmModal({
      title: 'Run Admin Consented Backup',
      body: `Upload profile, account settings, and posts for ${adminDest?.consentedUsersCount ?? 0} explicitly consented user(s) into Admin Google Drive ("Bitacorner Admin Backups")? No messages are included.`,
      confirmLabel: 'Run Admin Backup',
      onConfirm: async () => {
        try {
          const result = await backupConsentedUsersToAdminDrive();
          toast(`Admin backup saved (${result.backedUpCount} consented user(s))`);
          await renderGoogleDrivePanel();
        } catch (err) {
          showDriveFeedback(err instanceof Error ? err.message : 'Admin Google Drive backup failed.');
        }
      },
    });
  });

  const whStatusBox = document.getElementById('webhost-backup-status-box');
  const whBadge = document.getElementById('webhost-backup-badge');

  document.getElementById('webhost-backup-test-btn')?.addEventListener('click', async () => {
    if (whStatusBox) whStatusBox.textContent = 'Checking Spaceship Web Hosting backup storage...';
    try {
      const status = await getWebhostBackupStatus();
      if (!status.configured) {
        if (whBadge) whBadge.textContent = 'Setup Needed';
        if (whStatusBox) {
          whStatusBox.innerHTML = 'Not configured yet. Upload <code>bitacorner-backup.php</code> to Spaceship Web Hosting and set <code>WEBHOST_BACKUP_URL</code> + <code>WEBHOST_BACKUP_TOKEN</code> on your backend.';
        }
        return;
      }
      if (status.reachable && status.writable) {
        const freeMb =
          typeof status.freeBytes === 'number'
            ? `${Math.round(status.freeBytes / (1024 * 1024))} MB free`
            : 'Writable';
        if (whBadge) whBadge.textContent = 'Connected';
        if (whStatusBox) {
          whStatusBox.innerHTML = `Connected to <b>${escapeHtml(status.host)}</b> · ${escapeHtml(freeMb)} · ${status.fileCount ?? 0} file(s) · ${status.consentedUsersCount ?? 0} consented user(s) ready`;
        }
        toast('Spaceship backup storage is connected');
      } else {
        if (whBadge) whBadge.textContent = 'Needs Attention';
        if (whStatusBox) {
          whStatusBox.textContent = status.error || `Could not write to ${status.host || 'Spaceship backup endpoint'}.`;
        }
      }
    } catch (err) {
      if (whBadge) whBadge.textContent = 'Error';
      if (whStatusBox) {
        whStatusBox.textContent = err instanceof Error ? err.message : 'Could not check Spaceship backup storage.';
      }
    }
  });

  document.getElementById('webhost-backup-download-site-btn')?.addEventListener('click', async () => {
    try {
      toast('Building site ZIP...');
      await downloadSpaceshipSiteZip();
      toast('Downloaded bitacorner-public_html.zip — extract inside public_html');
    } catch (err) {
      showDriveFeedback(err instanceof Error ? err.message : 'Could not download built site ZIP.');
    }
  });

  document.getElementById('webhost-backup-download-php-btn')?.addEventListener('click', async () => {
    try {
      await downloadSpaceshipBackupPhp();
      toast('Downloaded bitacorner-backup.php');
    } catch (err) {
      showDriveFeedback(err instanceof Error ? err.message : 'Could not download PHP receiver script.');
    }
  });

  document.getElementById('webhost-backup-run-btn')?.addEventListener('click', () => {
    openGDriveConfirmModal({
      title: 'Back Up to Spaceship Web Hosting',
      body: 'Upload profile, settings, and posts for explicitly consented users to your private Spaceship Web Hosting backup folder? Private and group messages are excluded.',
      confirmLabel: 'Run Backup',
      onConfirm: async () => {
        try {
          const result = await runWebhostBackup();
          toast(`Spaceship backup saved (${result.backedUpCount} consented user(s))`);
          if (whBadge) whBadge.textContent = 'Backed Up';
          if (whStatusBox) {
            whStatusBox.textContent = `Last backup saved ${result.backedUpCount} consented user(s) at ${formatBackupTimestamp(result.storedAt)}`;
          }
        } catch (err) {
          showDriveFeedback(err instanceof Error ? err.message : 'Spaceship Web Hosting backup failed.');
        }
      },
    });
  });
}

function showPremiumFeature(): void {
  openModal(`
    <div class="sheet-title">Premium Features</div>
    <p class="bottom-sheet-copy">This feature is only accessible to Premium members on Bitacorner. Join Premium now to start getting paid when people chat with you.</p>
    <button class="btn primary" id="modal-premium-btn">Upgrade to Premium member</button>
  `);
  document.getElementById('modal-premium-btn')?.addEventListener('click', () => {
    closeModal();
    toast('Premium billing is not enabled yet');
  });
}

function renderProfilePostsOnly(): void {
  const myPosts = currentUser ? postsList.filter((p) => p.authorUid === currentUser?.uid) : [];
  const listEl = document.getElementById('profile-posts-list');
  const countBtn = document.getElementById('profile-posts-count-btn');
  const followingEl = document.getElementById('profile-following-count');
  const followersEl = document.getElementById('profile-followers-count');
  const ratingEl = document.getElementById('profile-rating-value');
  if (countBtn) countBtn.textContent = `Posts (${myPosts.length})`;
  if (followingEl) followingEl.textContent = String(followingList.length);
  if (followersEl) followersEl.textContent = String(followersList.length);
  if (ratingEl && currentUser) {
    const stats = getUserRatingStats(currentUser.uid);
    ratingEl.textContent = stats.count ? `${stats.avg} (${stats.count})` : '0.0';
  }
  if (!listEl) return;

  const nextSig = getPostsListSignature(myPosts, 'profile');
  if (listEl.dataset.sig === nextSig) return;
  if (hasActiveVideoPlayback(listEl)) return;
  listEl.dataset.sig = nextSig;

  listEl.innerHTML = myPosts.length
    ? myPosts.map((p) => renderPostCardHtml(p)).join('')
    : '<div class="empty" style="padding-top:32px">No timeline posts to show.</div>';

  bindPostCardActions(listEl);
}

function openFollowConnectionModal(mode: 'following' | 'followers'): void {
  if (!currentUser) {
    requireSignedInModal('view connections');
    return;
  }
  const items = mode === 'following' ? followingList : followersList;
  const rowsHtml = items.length
    ? items
        .map((f) => {
          const uid = mode === 'following' ? f.targetUid : f.followerUid;
          const prof = publicProfiles.find((p) => p.uid === uid);
          const name = prof?.name || (mode === 'following' ? `@${f.targetUsername}` : 'Member');
          const username = prof?.username || (mode === 'following' ? f.targetUsername : uid.slice(0, 8));
          return `
            <div class="account-row" data-conn-uid="${escapeHtml(uid)}">
              <span><b>${escapeHtml(name)}</b> <span class="handle-short">@${escapeHtml(username)}</span></span>
              <span class="arrow">›</span>
            </div>`;
        })
        .join('')
    : `<p style="color:#78847d;font-size:13px;margin:16px 0">No ${mode} yet.</p>`;

  openModal(`
    <h2>${mode === 'following' ? 'Following' : 'Followers'} (${items.length})</h2>
    <div style="text-align:left;max-height:280px;overflow:auto;margin-top:12px">${rowsHtml}</div>
  `);
  document.querySelectorAll<HTMLElement>('[data-conn-uid]').forEach((el) => {
    el.addEventListener('click', () => {
      const uid = el.dataset.connUid;
      if (uid) openPersonModal(uid);
    });
  });
}

function openWorkspaceConfirmModal(params: {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}): void {
  openModal(`
    <div class="sheet-title">${escapeHtml(params.title)}</div>
    <p class="bottom-sheet-copy">${escapeHtml(params.message)}</p>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
      <button class="btn" id="ws-confirm-cancel">Cancel</button>
      <button class="btn primary" id="ws-confirm-proceed">${escapeHtml(params.confirmLabel)}</button>
    </div>
  `);
  document.getElementById('ws-confirm-cancel')?.addEventListener('click', closeModal);
  document.getElementById('ws-confirm-proceed')?.addEventListener('click', async () => {
    const btn = document.getElementById('ws-confirm-proceed') as HTMLButtonElement | null;
    if (btn) btn.disabled = true;
    closeModal();
    try {
      await params.onConfirm();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Workspace operation failed');
    }
  });
}

async function renderAccount(
  which: AccountSubtab = activeAccountSubtab
): Promise<void> {
  if (which !== 'Maps') {
    resetMapsStateOnUnmount();
  }
  activeAccountSubtab = which;
  if (which === 'GoogleDrive') {
    await renderGoogleDrivePanel();
    return;
  }
  if (which === 'Workspace') {
    await renderWorkspaceHub({
      container: contentEl,
      escapeHtml,
      toast,
      confirmAction: openWorkspaceConfirmModal,
      titleLabel: t('workspaceLabel'),
      onBack: () => void renderAccount('Settings'),
      onOpenInstantMeeting: () => openInstantMeetingModal(),
      isAdmin: isAdminAccountEmail(currentUser?.email, currentUser?.emailVerified),
    });
    return;
  }
  if (which === 'Maps') {
    await renderMapsExplorer({
      container: contentEl,
      escapeHtml,
      toast,
      titleLabel: t('mapsLabel'),
      onBack: () => void renderAccount('Settings'),
      onUsePlaceInPost: (place) => {
        if (!currentUser || !publicProfile) {
          requireSignedInModal('share a place post');
          return;
        }
        const summary = place.formattedAddress
          ? `${place.displayName} — ${place.formattedAddress}`
          : place.displayName;
        openWorkspaceConfirmModal({
          title: 'Share Place on Timeline?',
          message: `Publish a public Timeline update with "${summary}"?`,
          confirmLabel: 'Publish Post',
          onConfirm: async () => {
            if (!publicProfile) return;
            await createPost(publicProfile, `Meetup spot: ${summary}`, 'public');
            toast('Place shared on Timeline');
            void showTab('Timeline');
          },
        });
      },
    });
    return;
  }

  if (which === 'Blocked') {
    contentEl.innerHTML = `
      <div class="subpage-header">
        <button class="icon-btn" id="blocked-back" aria-label="Back">←</button>
        <div class="subpage-header-title">
          <b>${escapeHtml(t('blockedAccounts'))}</b>
          <small>Manage members you have blocked</small>
        </div>
      </div>
      ${
        blocksList.length
          ? blocksList
              .map(
                (b) => `
              <div class="account-row">
                <span><b>${escapeHtml(b.blockedName)}</b> <span class="handle-short">@${escapeHtml(b.blockedUsername)}</span></span>
                <button class="btn" data-unblock-uid="${escapeHtml(b.blockedUid)}">Unblock</button>
              </div>`
              )
              .join('')
          : `<div class="empty" style="height:65vh;display:grid;place-items:center">You currently don't have any blocked account.</div>`
      }`;
    document.getElementById('blocked-back')?.addEventListener('click', () => void renderAccount('Settings'));
    contentEl.querySelectorAll<HTMLButtonElement>('[data-unblock-uid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!currentUser) return;
        const targetUid = btn.dataset.unblockUid;
        if (!targetUid) return;
        await unblockUser(currentUser.uid, targetUid);
        blocksList = await fetchMyBlocks(currentUser.uid);
        toast('Account unblocked');
        await renderAccount('Blocked');
      });
    });
    return;
  }

  if (which === 'Settings') {
    const available = privateProfile?.availableToTalk ?? true;
    const isPublic = publicProfile?.isPublic ?? true;
    const name = privateProfile?.name || 'Your name';
    const username = privateProfile?.username || 'username';
    const email = privateProfile?.email || 'Not signed in';
    const category = publicProfile?.category || 'Not selected';
    const langPref = getSavedLanguageSetting();
    const browserPerm = getBrowserNotificationPermission();
    const appearancePrefs = loadAppearance();

    contentEl.innerHTML = `
      <div class="profile-tabs">
        <button id="acc-tab-profile">${escapeHtml(t('profileTab'))}</button>
        <button class="selected" id="acc-tab-settings">${escapeHtml(t('settingsTab'))}</button>
      </div>
      <div class="settings-grid">
        <section class="settings-group">
          <h4>PREMIUM USER DETAILS</h4>
          <div class="account-row" data-premium="1"><span class="linkval">Chat Fee</span><span><b>Edit</b> <span class="arrow">›</span></span></div>
          <div class="account-row no-border" data-premium="1"><span class="linkval">Blue Verification Mark</span><span><b>Edit</b> <span class="arrow">›</span></span></div>
        </section>
        <section class="settings-group">
          <h4>BASIC USER DETAILS</h4>
          <div class="account-row" id="row-edit-photo"><span class="linkval">${escapeHtml(t('profilePhoto'))}</span><span><b>${escapeHtml(getMemberPhotoUrl(currentUser?.uid, publicProfile?.photoUrl) ? t('changePhoto') : t('addPhoto'))}</b> <span class="arrow">›</span></span></div>
          <div class="account-row" id="row-edit-category"><span class="linkval">${escapeHtml(t('primaryCategory'))}</span><span><b>${escapeHtml(category)}</b> <span class="arrow">›</span></span></div>
          <div class="account-row" id="row-edit-name"><span class="label">Legal / Professional name</span><span class="value">${escapeHtml(name)}</span><span class="arrow">›</span></div>
          <div class="account-row" id="row-edit-username"><span class="label">Username</span><span class="value">@${escapeHtml(username)}</span><span class="arrow">›</span></div>
          <div class="account-row"><span class="label">Email</span><span class="value">${escapeHtml(email)}</span></div>
          <div class="account-row" id="row-edit-bio"><span class="label">Bio</span><span class="value">${privateProfile?.bio ? 'Edit' : 'Add bio'}</span><span class="arrow">›</span></div>
          <div class="account-row" id="row-toggle-avail"><span class="label">${escapeHtml(t('availableToTalk'))}</span><input class="availability" type="checkbox" ${available ? 'checked' : ''} aria-label="Available to talk"></div>
          <div class="account-row no-border" id="row-toggle-public"><span class="label">Show profile in Search</span><input class="availability" type="checkbox" ${isPublic ? 'checked' : ''} aria-label="Show profile in Search"></div>
        </section>
        <section class="settings-group">
          <h4>NOTIFICATIONS & ALERTS</h4>
          <div class="account-row" id="row-notif-ann"><span class="label">${escapeHtml(t('notifAnnouncements'))}</span><input class="availability" type="checkbox" ${notifSettings?.announcements !== false ? 'checked' : ''} aria-label="Announcements"></div>
          <div class="account-row" id="row-notif-pm"><span class="label">${escapeHtml(t('notifPrivate'))}</span><input class="availability" type="checkbox" ${notifSettings?.privateMessages !== false ? 'checked' : ''} aria-label="Private messages"></div>
          <div class="account-row" id="row-notif-grp"><span class="label">${escapeHtml(t('notifGroup'))}</span><input class="availability" type="checkbox" ${notifSettings?.groupAlerts !== false ? 'checked' : ''} aria-label="Group alerts"></div>
          <div class="account-row ${browserPerm === 'granted' ? '' : 'no-border'}" id="row-notif-browser"><span class="label">Background phone push</span><span class="value" id="row-notif-browser-status">${escapeHtml(browserPerm === 'granted' ? 'Checking push...' : browserPerm)}</span><span class="arrow">›</span></div>
          ${
            browserPerm === 'granted' && currentUser
              ? `<div class="account-row no-border" id="row-notif-test"><span class="linkval">Send test push alert</span><span><b>Test</b> <span class="arrow">›</span></span></div>`
              : ''
          }
        </section>
        <section class="settings-group">
          <h4>APPEARANCE &amp; DEVICE</h4>
          <div class="account-row appearance-row">
            <span class="label">Theme</span>
            <div class="appearance-pills" role="group" aria-label="Theme preference">
              ${(['system', 'light', 'dark'] as ThemeMode[])
                .map(
                  (mode) =>
                    `<button type="button" class="appearance-pill ${appearancePrefs.theme === mode ? 'is-active' : ''}" data-set-theme="${mode}" aria-pressed="${appearancePrefs.theme === mode}">${mode === 'system' ? 'Auto' : mode === 'light' ? 'Light' : 'Dark'}</button>`
                )
                .join('')}
            </div>
          </div>
          <div class="account-row appearance-row">
            <span class="label">Font</span>
            <div class="appearance-pills" role="group" aria-label="Font preference">
              <button type="button" class="appearance-pill ${appearancePrefs.font === 'system' ? 'is-active' : ''}" data-set-font="system" aria-pressed="${appearancePrefs.font === 'system'}">Device System</button>
              <button type="button" class="appearance-pill ${appearancePrefs.font === 'brand' ? 'is-active' : ''}" data-set-font="brand" aria-pressed="${appearancePrefs.font === 'brand'}">Bitacorner</button>
            </div>
          </div>
          <div class="account-row no-border appearance-row">
            <span class="label">Text size</span>
            <div class="appearance-pills" role="group" aria-label="Text size preference">
              ${(['normal', 'large', 'xlarge'] as TextScaleMode[])
                .map(
                  (scale) =>
                    `<button type="button" class="appearance-pill ${appearancePrefs.textScale === scale ? 'is-active' : ''}" data-set-text-scale="${scale}" aria-pressed="${appearancePrefs.textScale === scale}">${scale === 'normal' ? 'Normal' : scale === 'large' ? 'Large' : 'XL'}</button>`
                )
                .join('')}
            </div>
          </div>
          <p class="appearance-note">Auto follows your phone’s dark mode live. Some Android browsers block vendor theme fonts from websites, so use Text size for easier reading.</p>
        </section>
        <section class="settings-group">
          <h4>STORAGE & LANGUAGE</h4>
          ${
            !getPwaInstallState().isInstalled
              ? `<div class="account-row" id="row-pwa-install"><span class="linkval">Install Bitacorner App</span><span><b>Install</b> <span class="arrow">›</span></span></div>`
              : ''
          }
          <div class="account-row" id="row-workspace"><span class="linkval">${escapeHtml(t('workspaceLabel'))}</span><span><b>Open</b> <span class="arrow">›</span></span></div>
          <div class="account-row" id="row-maps"><span class="linkval">${escapeHtml(t('mapsLabel'))}</span><span><b>Open</b> <span class="arrow">›</span></span></div>
          ${
            isAdminAccountEmail(currentUser?.email, currentUser?.emailVerified)
              ? `<div class="account-row" id="row-gdrive"><span class="label">Admin Storage</span><span class="value" id="row-gdrive-status">Checking...</span><span class="arrow">›</span></div>
                 <div class="account-row" id="row-download-video-zip"><span class="linkval">${escapeHtml(t('downloadServerZip'))}</span><span><b>${escapeHtml(t('downloadBtn'))}</b> <span class="arrow">›</span></span></div>`
              : ''
          }
          <div class="account-row no-border" id="row-language"><span class="label">${escapeHtml(t('languageLabel'))}</span><span class="value">${escapeHtml(LANGUAGE_LABELS[langPref])}</span><span class="arrow">›</span></div>
        </section>
        <section class="settings-group">
          <h4>CONNECTIONS</h4>
          <div class="account-row" id="row-invite-friends"><span class="linkval">${escapeHtml(t('inviteFriends'))}</span><span><b>${escapeHtml(t('shareLink'))}</b> <span class="arrow">›</span></span></div>
          <div class="account-row no-border" id="row-blocked"><span class="label">${escapeHtml(t('blockedAccounts'))}</span><span class="value">${blocksList.length}</span><span class="arrow">›</span></div>
        </section>
      </div>
      <div style="text-align:center;color:var(--muted);font-size:12px;margin:22px 0 8px">Bitacorner · ${currentUser ? 'Connected' : 'Guest mode'}</div>
      <div style="text-align:center;font-size:12px;margin:0 0 14px"><a href="/privacy.html" target="_blank" rel="noopener noreferrer" style="color:var(--blue);text-decoration:none;font-weight:600">Privacy Policy</a> · <a href="/terms.html" target="_blank" rel="noopener noreferrer" style="color:var(--blue);text-decoration:none;font-weight:600">Terms of Service</a></div>
      <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
        ${
          currentUser
            ? `<button class="btn" id="switch-account-btn">${escapeHtml(t('switchAccount'))}</button>
               <button class="btn" id="logout-btn">${escapeHtml(t('logOut'))}</button>`
            : `<button class="btn primary" id="settings-signin-btn">${escapeHtml(t('signInGoogle'))}</button>`
        }
      </div>`;

    if (currentUser && isAdminAccountEmail(currentUser.email, currentUser.emailVerified)) {
      void getGoogleDriveStatus().then((st) => {
        const el = document.getElementById('row-gdrive-status');
        if (!el) return;
        if (st.adminDestination?.connected) {
          el.textContent = st.adminDestination.enabled ? 'Admin Connected' : 'Verify Schema';
        } else if (st.connected) {
          el.textContent = st.sessionActive ? 'Connected' : 'Saved';
        } else {
          el.textContent = 'Admin Setup';
        }
      });
    }

    if (browserPerm === 'granted') {
      void getBackgroundPushActive().then((active) => {
        const el = document.getElementById('row-notif-browser-status');
        if (!el) return;
        el.textContent = active
          ? 'Active (Background)'
          : isWebPushSupported()
          ? 'Tap to finish background setup'
          : 'Browser only';
      });
    }

    document.getElementById('acc-tab-profile')?.addEventListener('click', () => void renderAccount('Profile'));
    document.getElementById('acc-tab-settings')?.addEventListener('click', () => void renderAccount('Settings'));
    contentEl.querySelectorAll<HTMLButtonElement>('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.setTheme as ThemeMode | undefined;
        if (!mode) return;
        saveAppearance({ ...loadAppearance(), theme: mode });
        void renderAccount('Settings');
      });
    });
    contentEl.querySelectorAll<HTMLButtonElement>('[data-set-font]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const font = btn.dataset.setFont as FontMode | undefined;
        if (!font) return;
        saveAppearance({ ...loadAppearance(), font });
        void renderAccount('Settings');
      });
    });
    contentEl.querySelectorAll<HTMLButtonElement>('[data-set-text-scale]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const textScale = btn.dataset.setTextScale as TextScaleMode | undefined;
        if (!textScale) return;
        saveAppearance({ ...loadAppearance(), textScale });
        void renderAccount('Settings');
      });
    });
    contentEl.querySelectorAll('[data-premium]').forEach((el) => el.addEventListener('click', showPremiumFeature));
    document.getElementById('row-edit-photo')?.addEventListener('click', () => openProfilePhotoModal());
    document.getElementById('row-edit-category')?.addEventListener('click', () => openDetailEditor('category'));
    document.getElementById('row-edit-name')?.addEventListener('click', () => openDetailEditor('name'));
    document.getElementById('row-edit-username')?.addEventListener('click', () => openDetailEditor('username'));
    document.getElementById('row-edit-bio')?.addEventListener('click', () => openDetailEditor('bio'));
    document.getElementById('row-language')?.addEventListener('click', () => openDetailEditor('language'));
    document.getElementById('row-pwa-install')?.addEventListener('click', () => openPwaInstallModal());
    document.getElementById('row-workspace')?.addEventListener('click', () => void renderAccount('Workspace'));
    document.getElementById('row-maps')?.addEventListener('click', () => void renderAccount('Maps'));
    document.getElementById('row-gdrive')?.addEventListener('click', () => void renderAccount('GoogleDrive'));
    document.getElementById('row-download-video-zip')?.addEventListener('click', async () => {
      try {
        await downloadVideoRouterZip();
        toast(t('zipDownloadedToast'));
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Download failed');
      }
    });
    document.getElementById('row-invite-friends')?.addEventListener('click', () => openInviteFriendsModal());
    document.getElementById('row-blocked')?.addEventListener('click', () => void renderAccount('Blocked'));

    document.getElementById('row-toggle-avail')?.addEventListener('click', async () => {
      if (!currentUser || !privateProfile) {
        requireSignedInModal('update availability');
        return;
      }
      const next = !privateProfile.availableToTalk;
      await updateMyProfiles(currentUser.uid, { availableToTalk: next });
      await refreshAuthenticatedData();
      await renderAccount('Settings');
      toast(next ? 'You are available to talk' : 'You are not available to talk');
    });

    document.getElementById('row-toggle-public')?.addEventListener('click', async () => {
      if (!currentUser || !publicProfile) {
        requireSignedInModal('update profile visibility');
        return;
      }
      const next = !publicProfile.isPublic;
      await updateMyProfiles(currentUser.uid, { isPublic: next });
      publicProfile = { ...publicProfile, isPublic: next };
      await renderAccount('Settings');
      toast(next ? 'Profile visible in Search' : 'Profile hidden from Search');
    });

    const wireNotifToggle = (
      id: string,
      field: 'announcements' | 'privateMessages' | 'groupAlerts'
    ) => {
      document.getElementById(id)?.addEventListener('click', async () => {
        if (!currentUser || !notifSettings) {
          requireSignedInModal('change notification settings');
          return;
        }
        const next = !notifSettings[field];
        await updateNotificationSettings(currentUser.uid, { [field]: next });
        notifSettings = { ...notifSettings, [field]: next };
        renderTopbar();
        await renderAccount('Settings');
        toast('Notification preference saved');
      });
    };
    wireNotifToggle('row-notif-ann', 'announcements');
    wireNotifToggle('row-notif-pm', 'privateMessages');
    wireNotifToggle('row-notif-grp', 'groupAlerts');

    document.getElementById('row-notif-browser')?.addEventListener('click', async () => {
      const currentPerm = getBrowserNotificationPermission();
      if (currentPerm === 'unsupported') {
        toast(t('notifUnsupportedHint'));
        return;
      }
      if (currentPerm === 'denied') {
        toast(t('notifDeniedHint'));
        return;
      }
      const perm = currentPerm === 'granted' ? 'granted' : await requestBrowserNotificationPermission();
      if (perm === 'granted') {
        const pushRes = await subscribeToBackgroundPush();
        await renderAccount('Settings');
        if (pushRes.ok) {
          toast('Background phone push notifications active!');
        } else {
          toast(pushRes.reason || 'Browser alerts enabled');
        }
      } else if (perm === 'denied') {
        await renderAccount('Settings');
        toast(t('notifDeniedHint'));
      } else if (perm === 'unsupported') {
        await renderAccount('Settings');
        toast(t('notifUnsupportedHint'));
      } else {
        await renderAccount('Settings');
        toast(`Permission: ${perm}`);
      }
    });

    document.getElementById('row-notif-test')?.addEventListener('click', async () => {
      if (!currentUser) return;
      const sync = await subscribeToBackgroundPush();
      if (!sync.ok) {
        toast(sync.reason || 'Could not verify push subscription');
        return;
      }
      try {
        const token = await currentUser.getIdToken();
        const res = await fetch(apiUrl('/api/push/dispatch'), {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            recipientUid: currentUser.uid,
            title: 'Bitacorner Test Alert',
            body: 'Background push alerts are working on this device!',
            url: '/?tab=Account',
            tag: 'bitacorner-test',
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { sent?: number; error?: string };
        if (res.ok && (data.sent ?? 0) > 0) {
          toast('Test push notification sent!');
        } else {
          toast(data.error || 'No push devices reached yet.');
        }
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Test push failed');
      }
    });

    document.getElementById('switch-account-btn')?.addEventListener('click', () => {
      void handleGoogleLogin();
    });
    document.getElementById('logout-btn')?.addEventListener('click', async () => {
      await signOutUser();
      toast('Signed out');
    });
    document.getElementById('settings-signin-btn')?.addEventListener('click', () => {
      void handleGoogleLogin();
    });
    return;
  }

  void warmBackendHealth();
  const name = privateProfile?.name || 'Your name';
  const username = privateProfile?.username || 'username';
  const myPosts = currentUser ? postsList.filter((p) => p.authorUid === currentUser?.uid) : [];
  const ratingStats = currentUser ? getUserRatingStats(currentUser.uid) : { avg: '0.0', count: 0 };

  contentEl.innerHTML = `
    <div class="profile-tabs">
      <button class="selected" id="acc-tab-profile">${escapeHtml(t('profileTab'))}</button>
      <button id="acc-tab-settings">${escapeHtml(t('settingsTab'))}</button>
    </div>
    <section class="profile-hero-card">
      <div class="profile-cover"></div>
      <div class="profile-hero-body">
        <div class="profile-hero-top">
          ${
            currentUser
              ? `<button type="button" id="profile-avatar-btn" class="avatar-btn" aria-label="${escapeHtml(t('profilePhoto'))}"><div class="profile-hero-avatar">${avatarHtml(name, getMemberPhotoUrl(currentUser.uid, publicProfile?.photoUrl))}</div></button>`
              : `<div class="profile-hero-avatar">${avatarHtml(null)}</div>`
          }
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${
              currentUser
                ? `<button class="btn btn-compact" id="profile-edit-photo-btn">${escapeHtml(getMemberPhotoUrl(currentUser.uid, publicProfile?.photoUrl) ? t('changePhoto') : t('addPhoto'))}</button>
                   <button class="btn btn-compact" id="profile-share-btn">Share Profile</button>
                   <button class="btn btn-compact primary" id="profile-edit-settings-btn">${escapeHtml(t('settingsTab'))}</button>`
                : `<button class="btn primary" id="profile-signin-btn">${escapeHtml(t('signInGoogle'))}</button>`
            }
          </div>
        </div>
        <h2 class="profile-hero-name">${escapeHtml(name)}</h2>
        <div class="handle">@${escapeHtml(username)}${privateProfile?.tier ? ` · ${escapeHtml(privateProfile.tier)} Member` : ''}</div>
        <button type="button" class="profile-cat-btn" id="profile-category-heading">${escapeHtml(publicProfile?.category || t('chooseCategoryTitle'))} ›</button>
        ${privateProfile?.bio ? `<p class="bio" style="margin-top:6px">${escapeHtml(privateProfile.bio)}</p>` : ''}
        ${
          currentUser
            ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
                 <button class="btn btn-compact" id="profile-invite-btn">${escapeHtml(t('inviteFriends'))}</button>
                 <button class="btn btn-compact" id="profile-edit-bio-btn">Edit Bio</button>
                 <button class="btn btn-compact" id="profile-workspace-btn">Workspace</button>
                 <button class="btn btn-compact" id="profile-maps-btn">Map</button>
                 <button class="btn btn-compact" id="profile-switch-btn">${escapeHtml(t('switchAccount'))}</button>
               </div>`
            : ''
        }
      </div>
    </section>
    <form id="profile-quick-post" class="post-composer-card" style="display:flex;gap:8px;align-items:center">
      <input id="profile-post-input" maxlength="${POST_MAX}" placeholder="${escapeHtml(t('postPlaceholder'))}" style="flex:1;background:var(--surface-soft);border:1px solid var(--line);border-radius:12px;padding:12px 14px;color:var(--ink);font:inherit;outline:0">
      <button type="button" class="btn" id="profile-add-video-btn" style="flex:none">+ ${escapeHtml(t('addVideoBtn'))}</button>
    </form>
    <div class="profile-stats">
      <div><span>Rating ★</span><b id="profile-rating-value">${ratingStats.count ? `${ratingStats.avg} (${ratingStats.count})` : '0.0'}</b></div>
      <button type="button" id="profile-following-btn" style="border:0;background:none;padding:0;font:inherit;cursor:pointer"><span>Following</span><b id="profile-following-count">${followingList.length}</b></button>
      <button type="button" id="profile-followers-btn" style="border:0;background:none;padding:0;font:inherit;cursor:pointer"><span>Followers</span><b id="profile-followers-count">${followersList.length}</b></button>
    </div>
    <div class="profile-tabs" style="gap:20px">
      <button class="selected" id="profile-posts-count-btn">Posts (${myPosts.length})</button>
    </div>
    <div id="profile-posts-list" style="padding-top:12px"></div>`;

  renderProfilePostsOnly();

  document.getElementById('profile-add-video-btn')?.addEventListener('click', () => {
    void showTab('Timeline');
  });
  document.getElementById('profile-following-btn')?.addEventListener('click', () => openFollowConnectionModal('following'));
  document.getElementById('profile-followers-btn')?.addEventListener('click', () => openFollowConnectionModal('followers'));
  document.getElementById('acc-tab-profile')?.addEventListener('click', () => void renderAccount('Profile'));
  document.getElementById('acc-tab-settings')?.addEventListener('click', () => void renderAccount('Settings'));
  document.getElementById('profile-category-heading')?.addEventListener('click', () => {
    if (currentUser) openPrimaryCategoryOnboardingModal(false);
  });
  document.getElementById('profile-avatar-btn')?.addEventListener('click', () => openProfilePhotoModal());
  document.getElementById('profile-edit-photo-btn')?.addEventListener('click', () => openProfilePhotoModal());
  document.getElementById('profile-share-btn')?.addEventListener('click', () => {
    const profileUrl = buildDeepLinkUrl('u', username);
    void shareOrCopyDeepLink(
      profileUrl,
      `${name} on Bitacorner`,
      `Connect with ${name} (@${username}) on Bitacorner`
    );
  });
  document.getElementById('profile-invite-btn')?.addEventListener('click', () => openInviteFriendsModal());
  document.getElementById('profile-edit-bio-btn')?.addEventListener('click', () => openDetailEditor('bio'));
  document.getElementById('profile-workspace-btn')?.addEventListener('click', () => void renderAccount('Workspace'));
  document.getElementById('profile-maps-btn')?.addEventListener('click', () => void renderAccount('Maps'));
  document.getElementById('profile-edit-settings-btn')?.addEventListener('click', () => void renderAccount('Settings'));
  document.getElementById('profile-switch-btn')?.addEventListener('click', () => void handleGoogleLogin());
  document.getElementById('profile-signin-btn')?.addEventListener('click', () => void handleGoogleLogin());
  document.getElementById('profile-quick-post')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser || !publicProfile) {
      requireSignedInModal('publish a post');
      return;
    }
    const input = document.getElementById('profile-post-input') as HTMLInputElement;
    const text = input.value.trim();
    if (!text) return;
    await createPost(publicProfile, text, 'public');
    input.value = '';
    toast('Post published');
  });
}

function renderNotificationAlertsOnly(): void {
  const container = document.getElementById('notif-alerts-list');
  if (!container || !currentUser) return;
  const filteredNotifs = visibleNotifications();
  const isAdminUser = isAdminAccountEmail(currentUser.email, currentUser.emailVerified);
  const hasUnread = filteredNotifs.some((n) => !n.read);

  let html = '';
  if (notifSettings?.announcements !== false) {
    if (announcementsList.length) {
      html += announcementsList
        .map(
          (a) => `
          <div class="announcement-card">
            <div>
              <b>${escapeHtml(a.title)}</b>
              <p>${escapeHtml(a.body)}</p>
            </div>
            ${isAdminUser ? `<button type="button" class="more" data-ann-delete="${escapeHtml(a.id)}" style="color:var(--danger);font-size:12px">Delete</button>` : ''}
          </div>`
        )
        .join('');
    } else {
      html += `<p style="font-size:12px;color:#78847d;margin-bottom:16px">No active announcements.</p>`;
    }
  }

  html += `<div class="section-head" style="margin-top:14px"><h2>Alerts</h2><span style="display:flex;gap:12px;align-items:center">${hasUnread ? '<button class="more" id="notif-mark-all">Mark all read</button>' : ''}<button class="more" id="notif-settings-link">${escapeHtml(t('settingsTab'))}</button></span></div>`;
  html += filteredNotifs.length
    ? `<div class="notif-stack">${filteredNotifs
        .map(
          (n) => `
          <div class="notif-item ${n.read ? '' : 'unread'}" data-notif-id="${escapeHtml(n.id)}">
            <div>
              <div style="font-weight:${n.read ? '500' : '700'};color:var(--ink)">${escapeHtml(n.text)}</div>
              <small style="color:var(--muted)">${escapeHtml(formatTime(n.createdAt))}</small>
            </div>
            <span style="display:flex;align-items:center;gap:10px;flex:none">
              ${n.read ? '' : '<span class="notif-unread-label">New</span>'}
              <button type="button" class="icon-btn" data-notif-delete="${escapeHtml(n.id)}" aria-label="Delete notification" style="font-size:15px;padding:2px 6px;color:var(--muted)">×</button>
            </span>
          </div>`
        )
        .join('')}</div>`
    : `<div class="empty"><div class="empty-icon"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></div><h2>No notifications</h2><p>Follows, requests, and message alerts appear here.</p></div>`;

  container.innerHTML = html;

  container.querySelectorAll<HTMLButtonElement>('[data-ann-delete]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.annDelete;
      if (!id) return;
      await deleteAnnouncement(id);
      toast('Announcement deleted');
    });
  });

  document.getElementById('notif-mark-all')?.addEventListener('click', async () => {
    await markAllNotificationsRead(filteredNotifs);
    notificationsList = notificationsList.map((n) => ({ ...n, read: true }));
    renderNotificationAlertsOnly();
    syncTabBadges();
    toast('All notifications marked read');
  });

  document.getElementById('notif-settings-link')?.addEventListener('click', () => {
    activeAccountSubtab = 'Settings';
    void showTab('Account');
  });

  container.querySelectorAll<HTMLButtonElement>('[data-notif-delete]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const id = btn.dataset.notifDelete;
      if (!id) return;
      await deleteNotification(id);
      notificationsList = notificationsList.filter((n) => n.id !== id);
      renderNotificationAlertsOnly();
      syncTabBadges();
    });
  });

  container.querySelectorAll<HTMLElement>('[data-notif-id]').forEach((el) => {
    el.addEventListener('click', async () => {
      const id = el.dataset.notifId;
      if (!id || !currentUser) return;
      const notif = notificationsList.find((n) => n.id === id);
      await markNotificationRead(id);

      if (notif && (notif.type === 'message' || notif.type === 'group_message')) {
        chatsList = await fetchMyChats(currentUser.uid);
        let targetChat: ChatRecord | null = null;
        if (notif.type === 'group_message') {
          const groupMatch = notif.text.match(/^\[([^\]]+)\]/);
          const groupTitle = groupMatch?.[1];
          targetChat =
            chatsList.find(
              (c) =>
                c.isGroup &&
                (groupTitle ? c.title === groupTitle : c.participantIds.includes(notif.actorUid))
            ) ?? null;
        } else {
          targetChat =
            chatsList.find(
              (c) => !c.isGroup && c.participantIds.includes(notif.actorUid)
            ) ?? null;
        }
        activeChat = targetChat;
        await showTab('Chat');
        return;
      }

      if (notif?.type === 'request') {
        await showTab('Requests');
        return;
      }

      if (notif?.type === 'like' || notif?.type === 'comment') {
        await showTab('Timeline');
        return;
      }

      if (notif?.type === 'follow' || notif?.type === 'invite') {
        openPersonModal(notif.actorUid);
        return;
      }

      renderNotificationAlertsOnly();
    });
  });
}

async function showNotifications(): Promise<void> {
  cleanupChatSubscription();
  activeTab = '';
  syncTabHighlight('');
  searchWrapEl.style.display = 'none';
  renderTopbar(t('notificationsTitle'));

  if (!currentUser) {
    contentEl.innerHTML = `<div class="empty"><div class="empty-icon"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></div><h2>Sign in for notifications</h2><p>Notifications sync once you sign in with Google.</p></div>`;
    return;
  }

  announcementsList = await fetchAnnouncements();
  const isAdminUser = isAdminAccountEmail(currentUser.email, currentUser.emailVerified);

  let headerHtml = `
    <div class="subpage-header">
      <button type="button" class="btn btn-compact" id="notif-back-btn">← Back</button>
      <div class="subpage-header-title">
        <h2>${escapeHtml(t('notificationsTitle'))}</h2>
        <p>Community announcements & activity alerts</p>
      </div>
    </div>`;
  if (notifSettings?.announcements !== false) {
    headerHtml += `<div class="section-head" style="margin-top:8px"><h2>${escapeHtml(t('announcementsTitle'))}</h2></div>`;
    if (isAdminUser) {
      headerHtml += `
        <form id="announce-form" class="announce-composer-card">
          <input id="announce-title" maxlength="80" placeholder="Announcement title">
          <input id="announce-body" maxlength="400" placeholder="Announcement message...">
          <button class="btn primary btn-compact" type="submit">Publish Announcement</button>
        </form>`;
    }
  }

  contentEl.innerHTML = `${headerHtml}<div id="notif-alerts-list"></div>`;
  renderNotificationAlertsOnly();

  document.getElementById('notif-back-btn')?.addEventListener('click', () => void showTab('Timeline'));

  document.getElementById('announce-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const titleEl = document.getElementById('announce-title') as HTMLInputElement;
    const bodyEl = document.getElementById('announce-body') as HTMLInputElement;
    if (titleEl.value.trim().length < 2 || bodyEl.value.trim().length < 2) {
      toast('Enter title and message');
      return;
    }
    await createAnnouncement(currentUser.uid, titleEl.value, bodyEl.value);
    titleEl.value = '';
    bodyEl.value = '';
    toast('Announcement published');
  });
}

async function renderCurrentView(): Promise<void> {
  if (activeTab === 'Search') {
    renderSearch(searchInputEl.value);
  } else if (activeTab === 'Timeline') {
    await renderTimeline(searchInputEl.value);
  } else if (activeTab === 'Chat') {
    await renderMessages(searchInputEl.value);
  } else if (activeTab === 'Wallet') {
    renderWallet(activeWalletSubtab);
  } else if (activeTab === 'Requests') {
    await renderRequests(activeRequestSubtab);
  } else if (activeTab === 'Account') {
    await renderAccount(activeAccountSubtab);
  }
}

async function showTab(tab: TabName): Promise<void> {
  lastInboxRenderSignature = '';
  if (tab !== 'Chat') {
    cleanupChatSubscription();
    activeChat = null;
  }
  if (tab !== 'Account') {
    resetMapsStateOnUnmount();
  }
  activeSearchFilterMode = '';
  activeCategoryFilter = '';
  if (tab === 'Timeline' && activeTab !== 'Timeline') {
    timelineVisitPrevSec = timelineSeenSec;
  }
  if (tab === 'Requests' && activeTab !== 'Requests') {
    reqsVisitPrevSec = reqsSeenSec;
  }
  activeTab = tab;
  syncActiveTabChrome(tab);
  renderTopbar();

  searchInputEl.value = '';
  hideSearchSuggestionsDropdown();

  await renderCurrentView();
}

function runOneSecondLiveTick(): void {
  if (document.visibilityState !== 'visible' || !currentUser) return;
  autoReloadTickCount += 1;
  maybeTouchPresence(false);
  if (autoReloadTickCount % 5 === 0) syncLiveIndicatorElements();
  void processDueScheduledMessages();

  if (pointerDownActive || Date.now() - lastPointerUpMs < 400 || Date.now() < scrollActivityUntilMs) {
    return;
  }
  if (overlayEl.classList.contains('show') || document.getElementById('detailpage')) return;

  const activeEl = document.activeElement;
  const editingInsideContent =
    activeEl instanceof HTMLElement &&
    contentEl.contains(activeEl) &&
    (activeEl.tagName === 'INPUT' ||
      activeEl.tagName === 'TEXTAREA' ||
      activeEl.tagName === 'SELECT');

  if (activeTab === 'Chat') {
    if (activeChat) {
      refreshActiveChatTick?.();
    } else if (!editingInsideContent) {
      void renderMessages(searchInputEl.value, true);
    }
    return;
  }

  if (activeTab === 'Timeline') {
    renderTimelineListOnly(searchInputEl.value);
    return;
  }

  if (activeTab === 'Account' && activeAccountSubtab === 'Profile') {
    renderProfilePostsOnly();
    return;
  }

  if (activeTab === '') {
    renderNotificationAlertsOnly();
    return;
  }

  if (editingInsideContent) return;

  if (activeTab === 'Search') {
    renderSearch(searchInputEl.value);
  } else if (activeTab === 'Requests') {
    void renderRequests(activeRequestSubtab, true);
  }
}

function startAutoReloadLoop(): void {
  if (autoReloadTimer !== undefined) window.clearInterval(autoReloadTimer);
  autoReloadTickCount = 0;
  autoReloadTimer = window.setInterval(runOneSecondLiveTick, 1000);
}

function stopAutoReloadLoop(): void {
  if (autoReloadTimer !== undefined) {
    window.clearInterval(autoReloadTimer);
    autoReloadTimer = undefined;
  }
}

document.addEventListener('pointerdown', () => {
  pointerDownActive = true;
});
document.addEventListener('pointerup', () => {
  pointerDownActive = false;
  lastPointerUpMs = Date.now();
});
document.addEventListener('pointercancel', () => {
  pointerDownActive = false;
  lastPointerUpMs = Date.now();
});
window.addEventListener('scroll', markScrollActivity, { passive: true });
window.addEventListener('wheel', markScrollActivity, { passive: true });
window.addEventListener('touchmove', markScrollActivity, { passive: true });

document.querySelectorAll<HTMLButtonElement>('.tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = (btn.dataset.tab as TabName) || 'Search';
    void showTab(tab);
  });
});

function hideSearchSuggestionsDropdown(): void {
  if (!searchSuggestEl) return;
  searchSuggestEl.hidden = true;
  searchSuggestEl.innerHTML = '';
}

function renderSearchSuggestionsDropdown(): void {
  if (!searchSuggestEl) return;
  const q = searchInputEl.value.trim();
  if (!q || (activeTab !== 'Search' && activeTab !== 'Timeline' && activeTab !== 'Chat')) {
    hideSearchSuggestionsDropdown();
    return;
  }
  const recentTopics = [
    ...postsList.slice(0, 10).map((p) => p.text.split(/[\n.!?]/)[0].slice(0, 40)),
    ...chatsList.slice(0, 8).map((c) => c.title || ''),
  ];
  const suggestions = buildSearchSuggestions({
    query: q,
    profiles: publicProfiles.map(toSuggestionProfile),
    categories: CATEGORIES,
    blockedUids: new Set(blocksList.map((b) => b.blockedUid)),
    recentTopics,
    limit: 6,
  });
  if (!suggestions.length) {
    hideSearchSuggestionsDropdown();
    return;
  }
  searchSuggestEl.hidden = false;
  searchSuggestEl.innerHTML = suggestions
    .map(
      (item) => `
      <button type="button" class="search-suggest-item" role="option" data-search-sugg-id="${escapeHtml(item.id)}">
        <span class="search-suggest-title">${escapeHtml(item.title)}</span>
        <span class="search-suggest-sub">${escapeHtml(item.subtitle)}</span>
      </button>`
    )
    .join('');

  searchSuggestEl.querySelectorAll<HTMLButtonElement>('[data-search-sugg-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const picked = suggestions.find((s) => s.id === btn.dataset.searchSuggId);
      if (!picked) return;
      hideSearchSuggestionsDropdown();
      if (picked.kind === 'person') {
        openPersonModal(picked.value);
      } else if (picked.kind === 'category') {
        activeSearchFilterMode = 'category';
        activeCategoryFilter = picked.value;
        searchInputEl.value = '';
        if (activeTab !== 'Search') {
          void showTab('Search').then(() => {
            activeSearchFilterMode = 'category';
            activeCategoryFilter = picked.value;
            renderSearch('');
          });
        } else {
          renderSearch('');
        }
      } else {
        searchInputEl.value = picked.value;
        void renderCurrentView();
      }
    });
  });
}

searchInputEl.addEventListener('input', () => {
  renderSearchSuggestionsDropdown();
  void renderCurrentView();
});
searchInputEl.addEventListener('focus', () => {
  if (searchInputEl.value.trim()) renderSearchSuggestionsDropdown();
});
searchInputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hideSearchSuggestionsDropdown();
});
document.addEventListener('click', (e) => {
  if (e.target instanceof Node && !searchWrapEl.contains(e.target)) {
    hideSearchSuggestionsDropdown();
  }
});

overlayEl.addEventListener('click', (e) => {
  if (e.target === overlayEl) closeModal();
});
document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
document.getElementById('login-google-btn')?.addEventListener('click', () => {
  void handleGoogleLogin();
});
document.getElementById('login-direct-btn')?.addEventListener('click', () => {
  void handleGoogleLogin({ preferDirect: true });
});
document.getElementById('login-skip-btn')?.addEventListener('click', () => {
  skippedLoginOnce = true;
  loginScreenEl.classList.add('hidden');
  syncActiveTabChrome(activeTab);
});
document.getElementById('landing-nav-signin')?.addEventListener('click', () => {
  void handleGoogleLogin();
});
document.getElementById('landing-bottom-signin')?.addEventListener('click', () => {
  void handleGoogleLogin();
});
document.getElementById('landing-bento-preview')?.addEventListener('click', () => {
  skippedLoginOnce = true;
  loginScreenEl.classList.add('hidden');
  syncActiveTabChrome(activeTab);
});
document.getElementById('landing-bottom-preview')?.addEventListener('click', () => {
  skippedLoginOnce = true;
  loginScreenEl.classList.add('hidden');
  syncActiveTabChrome(activeTab);
});
document.getElementById('landing-install-btn')?.addEventListener('click', () => {
  openPwaInstallModal();
});
document.getElementById('landing-instant-meet-btn')?.addEventListener('click', () => {
  openInstantMeetingModal();
});
initLandingInteractive({
  onOpenMeetingModal: () => openInstantMeetingModal(),
  onOpenRoom: (roomId, title) => {
    void meetingRoomManager.open(roomId, { title });
  },
  onOpenPreview: () => {
    skippedLoginOnce = true;
    loginScreenEl.classList.add('hidden');
    syncActiveTabChrome(activeTab);
  },
  onSignIn: () => {
    void handleGoogleLogin();
  },
  copyText: (text) => copyTextUniversal(text),
  onToast: (message) => toast(message),
});
initAppDelight({
  onOpenRoom: (roomId, title) => {
    void meetingRoomManager.open(roomId, { title });
  },
  onToast: (message) => toast(message),
});
initAppearance();
initSkillCreator({
  onOpenRoom: (roomId, title) => {
    void meetingRoomManager.open(roomId, { title });
  },
  onToast: (message) => toast(message),
});
document.getElementById('aside-instant-meet-btn')?.addEventListener('click', () => {
  openInstantMeetingModal();
});
document.getElementById('aside-install-btn')?.addEventListener('click', () => {
  openPwaInstallModal();
});
document.getElementById('aside-invite-btn')?.addEventListener('click', () => {
  openInviteFriendsModal();
});
document.getElementById('aside-go-timeline')?.addEventListener('click', () => {
  void showTab('Timeline');
});
document.getElementById('aside-go-workspace')?.addEventListener('click', () => {
  activeAccountSubtab = 'Workspace';
  void showTab('Account');
});
document.getElementById('aside-go-maps')?.addEventListener('click', () => {
  activeAccountSubtab = 'Maps';
  void showTab('Account');
});

const syncAsideInstallButton = () => {
  const asideInstall = document.getElementById('aside-install-btn');
  const landingInstall = document.getElementById('landing-install-btn');
  const installed = getPwaInstallState().isInstalled;
  if (asideInstall) asideInstall.hidden = installed;
  if (landingInstall) landingInstall.hidden = installed;
};

const applyDeviceTypographyAttributes = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const ua = navigator.userAgent || '';
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
      ?.platform ||
    navigator.platform ||
    '';
  const maxTouch = navigator.maxTouchPoints || 0;
  let deviceOs = 'linux';
  if (/iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(platform) && maxTouch > 1)) {
    deviceOs = 'ios';
  } else if (/Android/i.test(ua)) {
    deviceOs = 'android';
  } else if (/Mac/i.test(platform) || /Macintosh|Mac OS/i.test(ua)) {
    deviceOs = 'macos';
  } else if (/Win/i.test(platform) || /Windows/i.test(ua)) {
    deviceOs = 'windows';
  }

  const width = window.innerWidth || 390;
  const deviceForm =
    width < 400
      ? 'compact'
      : width < 680
      ? 'mobile'
      : width < 960
      ? 'tablet'
      : 'desktop';

  document.documentElement.dataset.deviceOs = deviceOs;
  document.documentElement.dataset.deviceForm = deviceForm;
};

applyDeviceTypographyAttributes();
window.addEventListener('resize', applyDeviceTypographyAttributes, { passive: true });

initPwaSupport();
syncOfflineBanner();
syncAsideInstallButton();
onPwaStateChange(() => {
  syncOfflineBanner();
  syncAsideInstallButton();
  if (activeTab !== '') renderTopbar();
  if (activeTab === 'Account' && activeAccountSubtab === 'Settings') {
    void renderAccount('Settings');
  }
});
applyLocalizedStaticChrome();
void warmBackendHealth();
syncActiveTabChrome(activeTab);
renderTopbar();
void renderCurrentView();

bindLiveIndicatorButton(document.getElementById('landing-live-indicator') as HTMLButtonElement | null);
syncLiveIndicatorElements();
void checkLiveConnection(false);
if (liveProbeTimer !== undefined) window.clearInterval(liveProbeTimer);
liveProbeTimer = window.setInterval(() => {
  if (document.visibilityState === 'visible') {
    void checkLiveConnection(false);
  }
}, 30_000);
window.addEventListener('online', () => {
  void checkLiveConnection(true);
});
window.addEventListener('offline', () => {
  liveConnectionState = 'offline';
  syncLiveIndicatorElements();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    maybeTouchPresence(false);
    void checkLiveConnection(false);
    if (activeChat && currentUser) {
      markChatAsRead(activeChat);
    }
    runOneSecondLiveTick();
  }
});

installMapsQuotaDefense();
window.addEventListener('gmp-quota-exceeded', () => {
  const banner = document.getElementById('gmp-quota-banner');
  if (banner) banner.hidden = false;
});
initWorkspaceAuth();

void consumePendingGsiHashToken()
  .then((res) => {
    if (res.signedIn) {
      loginScreenEl.classList.add('hidden');
      closeModal();
      toast('Signed in with Google');
    } else if (res.errorCode) {
      showBrowserSignInRecoveryModal(`Google Sign-In did not finish (${res.errorCode}).`);
    }
  })
  .catch(() => {
    showBrowserSignInRecoveryModal('Could not complete Google Sign-In response. Please try again.');
  });

void completePendingGoogleRedirect().catch((err: unknown) => {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (code === 'auth/missing-initial-state' || code === 'auth/web-storage-unsupported') {
    showBrowserSignInRecoveryModal(
      'Your browser cleared session storage during sign-in redirect. Tap Direct Google Sign-In below.'
    );
  } else if (code) {
    toast(`Google sign-in redirect failed (${code})`);
  }
});

onAuthStateChanged(auth, async (user) => {
  authReady = true;
  currentUser = user;

  if (user) {
    loginScreenEl.classList.add('hidden');
    loadChatSeenMap(user.uid);
    startLiveDataListeners(user.uid);
    startAutoReloadLoop();
    try {
      await refreshAuthenticatedData();
      syncChatSummaryListeners();
      maybeTouchPresence(true);
    } catch (error) {
      console.error(error);
      toast('Error loading profile from Firestore');
    }
    if (getBrowserNotificationPermission() === 'granted') {
      void subscribeToBackgroundPush();
    }
    syncActiveTabChrome(activeTab);
    renderTopbar();
    await renderCurrentView();
    const openedInvite = await handlePendingInviteIfNeeded();
    const openedDeepLink = !openedInvite && (await handlePendingDeepLinksIfNeeded());
    if (initialMeetDeepLink && !handledInitialMeetDeepLink) {
      handledInitialMeetDeepLink = true;
      void meetingRoomManager.open(initialMeetDeepLink.roomId, {
        title: initialMeetDeepLink.title,
      });
    } else if (
      !openedInvite &&
      !openedDeepLink &&
      currentUser &&
      publicProfile &&
      !publicProfile.category &&
      !onboardingCategoryDismissed
    ) {
      openPrimaryCategoryOnboardingModal(true);
    }
  } else {
    clearWorkspaceAccessToken();
    stopAutoReloadLoop();
    cleanupLiveDataSubscriptions();
    chatSeenSecMap = {};
    timelineSeenSec = 0;
    timelineVisitPrevSec = 0;
    reqsSeenSec = 0;
    reqsVisitPrevSec = 0;
    privateProfile = null;
    publicProfile = null;
    notifSettings = null;
    publicProfiles = [];
    avatarsMap = new Map();
    myPrivateAvatarUrl = '';
    followingList = [];
    followersList = [];
    blocksList = [];
    postsList = [];
    publicPostsCache = [];
    myPostsCache = [];
    followerPostsCache = [];
    meetupsList = [];
    liveStreamsList = [];
    publicLiveStreamsCache = [];
    myLiveStreamsCache = [];
    publicMeetupsCache = [];
    myMeetupsCache = [];
    incomingRequestsList = [];
    outgoingRequestsList = [];
    chatsList = [];
    notificationsList = [];
    announcementsList = [];
    ratingsList = [];
    invitationsList = [];
    activeSearchFilterMode = '';
    activeCategoryFilter = '';
    onboardingCategoryDismissed = false;
    cleanupChatSubscription();
    activeChat = null;
    syncTabBadges();
    applyLocalizedStaticChrome();
    if (!skippedLoginOnce) {
      loginScreenEl.classList.remove('hidden');
      if (pendingCallId) {
        toast('Sign in with Google to answer the call');
      } else if (pendingLiveStreamId) {
        toast('Sign in with Google to join the live stream');
      }
      void triggerGoogleOneTap(() => {
        loginScreenEl.classList.add('hidden');
        closeModal();
        toast('Signed in with Google');
      });
    }
    syncActiveTabChrome(activeTab);
    renderTopbar();
    await renderCurrentView();
    if (initialMeetDeepLink && !handledInitialMeetDeepLink) {
      handledInitialMeetDeepLink = true;
      void meetingRoomManager.open(initialMeetDeepLink.roomId, {
        title: initialMeetDeepLink.title,
      });
    }
  }
});
