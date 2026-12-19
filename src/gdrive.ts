import { apiUrl } from './apiBase';
import { auth } from './firebase';
import { fetchMyDriveBackupState, saveMyDriveBackupState } from './services';
import {
  clearWorkspaceAccessToken,
  connectWorkspaceWithGoogle,
  getWorkspaceAccessTokenSync,
} from './workspace';

export interface AdminConsentedUserSummary {
  uid: string;
  name: string;
  username: string;
  consentedAt: string;
  postsCount: number;
}

export interface AdminDriveDestinationStatus {
  connected: boolean;
  schemaVerified: boolean;
  enabled: boolean;
  verifiedAt: string | null;
  lastBackupAt: string | null;
  account?: {
    displayName: string;
    email: string;
  };
  consentedUsersCount: number;
  consentedUsers: AdminConsentedUserSummary[];
}

export interface DriveBackupOptions {
  includeProfileAndSettings: boolean;
  includePosts: boolean;
  includeVideos: boolean;
}

export interface GoogleDriveStatus {
  connected: boolean;
  sessionActive: boolean;
  configured: boolean;
  backendAvailable: boolean;
  scope?: string;
  message?: string;
  account?: {
    displayName: string;
    email: string;
  };
  lastBackupAt?: string | null;
  lastBackupSummary?: {
    fileName?: string;
    postsBackedUp: number;
    videosBackedUp: number;
  };
  preferences: DriveBackupOptions;
  consent?: {
    optedIn: boolean;
    consentedAt: string | null;
    revokedAt: string | null;
  };
  isAdmin?: boolean;
  adminEmail?: string;
  adminDestination?: AdminDriveDestinationStatus;
}

export interface BackupSnapshotInput {
  profile: {
    uid: string;
    name: string;
    username: string;
    email: string;
    bio: string;
    category: string;
    availableToTalk: boolean;
    isPublic: boolean;
    tier: 'Basic' | 'Premium';
    verified: boolean;
    photoUrl?: string;
  };
  accountSettings: {
    announcements: boolean;
    privateMessages: boolean;
    groupAlerts: boolean;
    language: string;
  };
  posts: Array<{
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
    createdAtSec?: number;
    updatedAtSec?: number;
  }>;
}

async function getRequiredIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first.');
  }
  return user.getIdToken();
}

async function fetchDriveAccountFromToken(
  accessToken: string,
  fallbackDisplayName: string,
  fallbackEmail: string
): Promise<{ displayName: string; email: string }> {
  try {
    const res = await fetch(
      'https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)',
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (!res.ok) {
      return { displayName: fallbackDisplayName, email: fallbackEmail };
    }
    const data = (await res.json()) as {
      user?: { displayName?: string; emailAddress?: string };
    };
    return {
      displayName: (data.user?.displayName || fallbackDisplayName || 'Google Drive').trim(),
      email: (data.user?.emailAddress || fallbackEmail || '').trim(),
    };
  } catch {
    return { displayName: fallbackDisplayName || 'Google Drive', email: fallbackEmail };
  }
}

export async function getGoogleDriveStatus(): Promise<GoogleDriveStatus> {
  const user = auth.currentUser;
  const defaultPrefs: DriveBackupOptions = {
    includeProfileAndSettings: true,
    includePosts: true,
    includeVideos: true,
  };
  if (!user) {
    return {
      connected: false,
      sessionActive: false,
      configured: true,
      backendAvailable: false,
      preferences: defaultPrefs,
    };
  }

  const [fsState, serverStatus] = await Promise.all([
    fetchMyDriveBackupState(user.uid).catch(() => null),
    (async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch(apiUrl('/api/gdrive/status'), {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok) return { ok: false, data: {} as Partial<GoogleDriveStatus> };
        return { ok: true, data: (await res.json()) as Partial<GoogleDriveStatus> };
      } catch {
        return { ok: false, data: {} as Partial<GoogleDriveStatus> };
      }
    })(),
  ]);

  const data = serverStatus.data;
  const liveClientToken = getWorkspaceAccessTokenSync();
  const sessionActive = Boolean(liveClientToken || data.connected);
  const connected = Boolean(fsState?.connected || data.connected || liveClientToken);

  const accountEmail =
    fsState?.accountEmail || data.account?.email || user.email || '';
  const accountName =
    fsState?.accountName || data.account?.displayName || user.displayName || 'Google Drive';

  const preferences: DriveBackupOptions = {
    includeProfileAndSettings: fsState?.includeProfileAndSettings ?? true,
    includePosts: fsState?.includePosts ?? true,
    includeVideos: fsState?.includeVideos ?? true,
  };

  return {
    connected,
    sessionActive,
    configured: true,
    backendAvailable: serverStatus.ok,
    scope: data.scope || 'https://www.googleapis.com/auth/drive.file',
    message: connected
      ? sessionActive
        ? 'Google Drive is connected and ready to back up data & video files.'
        : 'Connection saved in your account. Click Upload Backup to refresh Google access and sync.'
      : data.message ||
        'Ready to connect your Google Drive account to back up profile, settings, posts, and real video files.',
    account: connected ? { displayName: accountName, email: accountEmail } : undefined,
    lastBackupAt: fsState?.lastBackupAtIso || data.lastBackupAt || null,
    lastBackupSummary: fsState?.lastBackupAtIso
      ? {
          fileName: fsState.lastBackupFileName,
          postsBackedUp: fsState.lastPostsBackedUp ?? 0,
          videosBackedUp: fsState.lastVideosBackedUp ?? 0,
        }
      : undefined,
    preferences,
    consent: data.consent,
    isAdmin: Boolean(data.isAdmin),
    adminEmail: data.adminEmail,
    adminDestination: data.adminDestination,
  };
}

export async function connectGoogleDrive(target: 'personal' | 'admin' = 'personal'): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sign in with Google first.');
  }
  const { user, accessToken } = await connectWorkspaceWithGoogle();
  const account = await fetchDriveAccountFromToken(
    accessToken,
    user.displayName || 'Google Drive',
    user.email || ''
  );
  if (target === 'personal') {
    await saveMyDriveBackupState(user.uid, {
      connected: true,
      accountEmail: account.email,
      accountName: account.displayName,
      connectedAtIso: new Date().toISOString(),
    });
  }
}

export async function disconnectGoogleDrive(target: 'personal' | 'admin' = 'personal'): Promise<void> {
  const user = auth.currentUser;
  clearWorkspaceAccessToken();

  if (user && target === 'personal') {
    await saveMyDriveBackupState(user.uid, {
      connected: false,
    }).catch(() => undefined);
  }

  if (user) {
    try {
      const token = await user.getIdToken();
      await fetch(apiUrl('/api/gdrive/disconnect'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ target }),
      });
    } catch {
      // Non-fatal if legacy server session doesn't exist
    }
  }
}

export async function saveDriveBackupPreferences(options: DriveBackupOptions): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  await saveMyDriveBackupState(user.uid, {
    includeProfileAndSettings: options.includeProfileAndSettings,
    includePosts: options.includePosts,
    includeVideos: options.includeVideos,
  });
}

export async function updateAdminBackupConsent(
  consent: boolean,
  snapshot?: BackupSnapshotInput
): Promise<{ optedIn: boolean; consentedAt: string | null; revokedAt: string | null }> {
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/gdrive/consent'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ consent, ...(consent ? { snapshot } : {}) }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    optedIn?: boolean;
    consentedAt?: string | null;
    revokedAt?: string | null;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Could not update administrator backup consent.');
  }
  return {
    optedIn: Boolean(data.optedIn),
    consentedAt: data.consentedAt ?? null,
    revokedAt: data.revokedAt ?? null,
  };
}

export async function backupToGoogleDrive(
  consentConfirmed: boolean,
  snapshot: BackupSnapshotInput,
  options: DriveBackupOptions = {
    includeProfileAndSettings: true,
    includePosts: true,
    includeVideos: true,
  }
): Promise<{
  fileName: string;
  postsBackedUp: number;
  videosBackedUp: number;
  videosMissing: number;
  modifiedTime: string;
}> {
  if (!consentConfirmed) {
    throw new Error('Confirm consent before uploading your personal backup.');
  }
  if (!options.includeProfileAndSettings && !options.includePosts && !options.includeVideos) {
    throw new Error('Select at least one category to back up.');
  }

  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first.');
  }

  let driveToken = getWorkspaceAccessTokenSync();
  if (!driveToken) {
    const authRes = await connectWorkspaceWithGoogle();
    driveToken = authRes.accessToken;
    const account = await fetchDriveAccountFromToken(
      driveToken,
      authRes.user.displayName || 'Google Drive',
      authRes.user.email || ''
    );
    await saveMyDriveBackupState(user.uid, {
      connected: true,
      accountEmail: account.email,
      accountName: account.displayName,
      connectedAtIso: new Date().toISOString(),
    }).catch(() => undefined);
  }

  const idToken = await user.getIdToken();

  const runServerBackup = async (gToken: string) =>
    fetch(apiUrl('/api/gdrive/backup'), {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'X-Google-Drive-Token': gToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        consentConfirmed: true,
        snapshot,
        options,
      }),
    });

  let res = await runServerBackup(driveToken);
  if (res.status === 401 || res.status === 502) {
    // Refresh expired Google access token once cleanly via client OAuth
    const authRes = await connectWorkspaceWithGoogle();
    driveToken = authRes.accessToken;
    res = await runServerBackup(driveToken);
  }

  const data = (await res.json().catch(() => ({}))) as {
    fileName?: string;
    postsBackedUp?: number;
    videosBackedUp?: number;
    videosMissing?: number;
    modifiedTime?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Google Drive backup failed.');
  }

  const result = {
    fileName: data.fileName || 'bitacorner-personal-backup.json',
    postsBackedUp: Number(data.postsBackedUp ?? 0),
    videosBackedUp: Number(data.videosBackedUp ?? 0),
    videosMissing: Number(data.videosMissing ?? 0),
    modifiedTime: data.modifiedTime || new Date().toISOString(),
  };

  await saveMyDriveBackupState(user.uid, {
    connected: true,
    includeProfileAndSettings: options.includeProfileAndSettings,
    includePosts: options.includePosts,
    includeVideos: options.includeVideos,
    lastBackupAtIso: result.modifiedTime,
    lastBackupFileName: result.fileName,
    lastPostsBackedUp: result.postsBackedUp,
    lastVideosBackedUp: result.videosBackedUp,
  }).catch(() => undefined);

  return result;
}

export async function verifyAdminDriveDestination(
  enabled: boolean
): Promise<{ schemaVerified: boolean; enabled: boolean; verifiedAt: string | null }> {
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/gdrive/admin/destination/verify'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ enabled }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    schemaVerified?: boolean;
    enabled?: boolean;
    verifiedAt?: string | null;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Could not verify admin Google Drive schema.');
  }
  return {
    schemaVerified: Boolean(data.schemaVerified),
    enabled: Boolean(data.enabled),
    verifiedAt: data.verifiedAt ?? null,
  };
}

export async function backupConsentedUsersToAdminDrive(): Promise<{
  backedUpCount: number;
  modifiedTime: string;
}> {
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/gdrive/admin/backup'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  const data = (await res.json().catch(() => ({}))) as {
    backedUpCount?: number;
    modifiedTime?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Admin Google Drive backup failed.');
  }
  return {
    backedUpCount: Number(data.backedUpCount ?? 0),
    modifiedTime: data.modifiedTime || new Date().toISOString(),
  };
}

export interface WebhostBackupStatus {
  configured: boolean;
  host: string;
  reachable: boolean;
  writable: boolean;
  fileCount?: number;
  freeBytes?: number;
  consentedUsersCount?: number;
  error?: string;
}

export async function getWebhostBackupStatus(): Promise<WebhostBackupStatus> {
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/backup/webhost/status'), {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as Partial<WebhostBackupStatus> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Could not check Spaceship Web Hosting backup status.');
  }
  return {
    configured: Boolean(data.configured),
    host: data.host || '',
    reachable: Boolean(data.reachable),
    writable: Boolean(data.writable),
    ...(typeof data.fileCount === 'number' ? { fileCount: data.fileCount } : {}),
    ...(typeof data.freeBytes === 'number' ? { freeBytes: data.freeBytes } : {}),
    ...(typeof data.consentedUsersCount === 'number'
      ? { consentedUsersCount: data.consentedUsersCount }
      : {}),
    ...(data.error ? { error: data.error } : {}),
  };
}

export async function runWebhostBackup(): Promise<{
  backedUpCount: number;
  storedAt: string;
}> {
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/backup/webhost/run'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  });
  const data = (await res.json().catch(() => ({}))) as {
    backedUpCount?: number;
    storedAt?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Spaceship Web Hosting backup upload failed.');
  }
  return {
    backedUpCount: Number(data.backedUpCount ?? 0),
    storedAt: data.storedAt || new Date().toISOString(),
  };
}

export async function downloadSpaceshipBackupPhp(): Promise<void> {
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/downloads/spaceship-backup-php'), {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Could not download Spaceship PHP receiver script.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bitacorner-backup.php';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}

export async function downloadSpaceshipSiteZip(): Promise<void> {
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/downloads/spaceship-site-zip'), {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Could not download compiled site ZIP.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bitacorner-public_html.zip';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 1500);
}

