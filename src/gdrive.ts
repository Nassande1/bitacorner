import { auth } from './firebase';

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

export interface GoogleDriveStatus {
  connected: boolean;
  configured: boolean;
  backendAvailable: boolean;
  scope?: string;
  message?: string;
  account?: {
    displayName: string;
    email: string;
  };
  lastBackupAt?: string | null;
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

const API_BASE = ((import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function apiUrl(routePath: string): string {
  return `${API_BASE}${routePath}`;
}

async function getRequiredIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first.');
  }
  return user.getIdToken();
}

export async function getGoogleDriveStatus(): Promise<GoogleDriveStatus> {
  const user = auth.currentUser;
  if (!user) {
    return { connected: false, configured: false, backendAvailable: false };
  }
  try {
    const token = await user.getIdToken();
    const res = await fetch(apiUrl('/api/gdrive/status'), {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) {
      return { connected: false, configured: false, backendAvailable: true };
    }
    const data = (await res.json()) as Partial<GoogleDriveStatus>;
    return {
      connected: Boolean(data.connected),
      configured: Boolean(data.configured),
      backendAvailable: true,
      scope: data.scope,
      message: data.message,
      account: data.account,
      lastBackupAt: data.lastBackupAt ?? null,
      consent: data.consent,
      isAdmin: Boolean(data.isAdmin),
      adminEmail: data.adminEmail,
      adminDestination: data.adminDestination,
    };
  } catch {
    return { connected: false, configured: false, backendAvailable: false };
  }
}

export async function connectGoogleDrive(target: 'personal' | 'admin' = 'personal'): Promise<void> {
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/gdrive/connect/start'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ target }),
  });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Could not start Google Drive authorization.');
  }

  const popup = window.open(
    data.url,
    'bitacorner_gdrive_oauth',
    'width=520,height=660,menubar=no,toolbar=no,location=yes,status=no'
  );
  if (!popup) {
    throw new Error('Browser blocked the Google Drive sign-in popup. Please allow popups and try again.');
  }

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(closedWatcher);
      window.clearTimeout(timeoutId);
    };

    let expectedApiOrigin = window.location.origin;
    if (API_BASE) {
      try {
        expectedApiOrigin = new URL(API_BASE, window.location.origin).origin;
      } catch {
        // Keep current origin fallback
      }
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin && event.origin !== expectedApiOrigin) return;
      if (event.source && event.source !== popup) return;
      const msg = event.data as { type?: string; error?: string } | null;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'OAUTH_AUTH_SUCCESS') {
        settled = true;
        cleanup();
        resolve();
      } else if (msg.type === 'OAUTH_AUTH_ERROR') {
        settled = true;
        cleanup();
        reject(new Error(msg.error || 'Google Drive authorization failed.'));
      }
    };

    const closedWatcher = window.setInterval(() => {
      if (!settled && popup.closed) {
        settled = true;
        cleanup();
        reject(new Error('Google Drive authorization window was closed before completing.'));
      }
    }, 500);

    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error('Google Drive authorization timed out.'));
      }
    }, 5 * 60 * 1000);

    window.addEventListener('message', onMessage);
  });
}

export async function disconnectGoogleDrive(target: 'personal' | 'admin' = 'personal'): Promise<void> {
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/gdrive/disconnect'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ target }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not disconnect Google Drive.');
  }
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
  snapshot: BackupSnapshotInput
): Promise<{ fileName: string; postsBackedUp: number; modifiedTime: string }> {
  if (!consentConfirmed) {
    throw new Error('Confirm consent before uploading your personal backup.');
  }
  const token = await getRequiredIdToken();
  const res = await fetch(apiUrl('/api/gdrive/backup'), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ consentConfirmed: true, snapshot }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    fileName?: string;
    postsBackedUp?: number;
    modifiedTime?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Google Drive backup failed.');
  }
  return {
    fileName: data.fileName || 'bitacorner-personal-backup.json',
    postsBackedUp: Number(data.postsBackedUp ?? 0),
    modifiedTime: data.modifiedTime || new Date().toISOString(),
  };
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
