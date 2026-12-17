import crypto from 'node:crypto';
import {
  DRIVE_FILE_SCOPE,
  getGoogleDriveCredentials,
  type DriveAccountInfo,
  type GoogleDriveTokenSet,
} from './gdriveStore.ts';

const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke';
const GOOGLE_DRIVE_ABOUT_ENDPOINT = 'https://www.googleapis.com/drive/v3/about';
const GOOGLE_DRIVE_FILES_ENDPOINT = 'https://www.googleapis.com/drive/v3/files';
const GOOGLE_DRIVE_UPLOAD_ENDPOINT = 'https://www.googleapis.com/upload/drive/v3/files';

interface GoogleTokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

export async function exchangeCodeForGoogleTokens(params: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}): Promise<GoogleDriveTokenSet> {
  const { clientId, clientSecret, configured } = getGoogleDriveCredentials();
  if (!configured) {
    throw new Error('Google Drive OAuth credentials are not configured');
  }

  const form = new URLSearchParams({
    code: params.code,
    code_verifier: params.codeVerifier,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: params.redirectUri,
    grant_type: 'authorization_code',
  });

  const res = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const data = (await res.json().catch(() => ({}))) as GoogleTokenResponse;
  if (!res.ok || !data.access_token) {
    const reason = data.error_description || data.error || `HTTP ${res.status}`;
    throw new Error(`Google token exchange failed: ${reason}`);
  }

  const expiresInSec =
    typeof data.expires_in === 'number' && Number.isFinite(data.expires_in) ? data.expires_in : 3600;
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiryDateMs: Date.now() + expiresInSec * 1000,
    scope: data.scope || DRIVE_FILE_SCOPE,
    tokenType: data.token_type || 'Bearer',
  };
}

export async function refreshGoogleDriveTokenSet(
  tokens: GoogleDriveTokenSet
): Promise<GoogleDriveTokenSet> {
  if (tokens.accessToken && Date.now() < tokens.expiryDateMs - 60_000) {
    return tokens;
  }
  if (!tokens.refreshToken) {
    throw new Error('Google Drive session expired. Please reconnect Google Drive.');
  }

  const { clientId, clientSecret, configured } = getGoogleDriveCredentials();
  if (!configured) {
    throw new Error('Google Drive OAuth credentials are not configured');
  }

  const form = new URLSearchParams({
    refresh_token: tokens.refreshToken,
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
  });

  const res = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  const data = (await res.json().catch(() => ({}))) as GoogleTokenResponse;
  if (!res.ok || !data.access_token) {
    throw new Error('Google Drive authorization expired or was revoked. Please reconnect Google Drive.');
  }

  const expiresInSec =
    typeof data.expires_in === 'number' && Number.isFinite(data.expires_in) ? data.expires_in : 3600;
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || tokens.refreshToken,
    expiryDateMs: Date.now() + expiresInSec * 1000,
    scope: data.scope || tokens.scope || DRIVE_FILE_SCOPE,
    tokenType: data.token_type || tokens.tokenType || 'Bearer',
  };
}

export async function revokeGoogleDriveTokenBestEffort(tokens: GoogleDriveTokenSet): Promise<void> {
  const tokenToRevoke = tokens.refreshToken || tokens.accessToken;
  if (!tokenToRevoke) return;
  try {
    const form = new URLSearchParams({ token: tokenToRevoke });
    await fetch(GOOGLE_REVOKE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
  } catch {
    // Best-effort revocation; local deletion always completes
  }
}

export async function fetchGoogleDriveAccountInfo(
  accessToken: string,
  fallback: DriveAccountInfo
): Promise<DriveAccountInfo> {
  try {
    const url = new URL(GOOGLE_DRIVE_ABOUT_ENDPOINT);
    url.searchParams.set('fields', 'user(displayName,emailAddress)');
    const res = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as {
      user?: { displayName?: string; emailAddress?: string };
    };
    return {
      displayName: (data.user?.displayName || fallback.displayName || '').trim(),
      email: (data.user?.emailAddress || fallback.email || '').trim(),
    };
  } catch {
    return fallback;
  }
}

function escapeDriveQueryLiteral(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function ensureAppFolderId(accessToken: string, folderName: string): Promise<string> {
  const searchUrl = new URL(GOOGLE_DRIVE_FILES_ENDPOINT);
  searchUrl.searchParams.set(
    'q',
    `name = '${escapeDriveQueryLiteral(folderName)}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  searchUrl.searchParams.set('spaces', 'drive');
  searchUrl.searchParams.set('fields', 'files(id,name)');
  searchUrl.searchParams.set('pageSize', '5');

  const searchRes = await fetch(searchUrl.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!searchRes.ok) {
    throw new Error(`Could not query Google Drive folders (HTTP ${searchRes.status})`);
  }
  const searchData = (await searchRes.json()) as { files?: Array<{ id?: string }> };
  const existingId = searchData.files?.[0]?.id;
  if (existingId) return existingId;

  const createRes = await fetch(`${GOOGLE_DRIVE_FILES_ENDPOINT}?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Could not create backup folder in Google Drive (HTTP ${createRes.status})`);
  }
  const created = (await createRes.json()) as { id?: string };
  if (!created.id) {
    throw new Error('Google Drive did not return a folder ID');
  }
  return created.id;
}

async function findExistingFileInFolder(
  accessToken: string,
  folderId: string,
  fileName: string
): Promise<string | null> {
  const searchUrl = new URL(GOOGLE_DRIVE_FILES_ENDPOINT);
  searchUrl.searchParams.set(
    'q',
    `name = '${escapeDriveQueryLiteral(fileName)}' and '${escapeDriveQueryLiteral(folderId)}' in parents and trashed = false`
  );
  searchUrl.searchParams.set('spaces', 'drive');
  searchUrl.searchParams.set('fields', 'files(id,name)');
  searchUrl.searchParams.set('pageSize', '5');

  const res = await fetch(searchUrl.toString(), {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { files?: Array<{ id?: string }> };
  return data.files?.[0]?.id ?? null;
}

export async function upsertJsonBackupInGoogleDrive(params: {
  accessToken: string;
  folderName: string;
  fileName: string;
  payload: unknown;
}): Promise<{ fileId: string; name: string; modifiedTime: string }> {
  const folderId = await ensureAppFolderId(params.accessToken, params.folderName);
  const existingFileId = await findExistingFileInFolder(
    params.accessToken,
    folderId,
    params.fileName
  );

  const boundary = `bitacorner_${crypto.randomBytes(12).toString('hex')}`;
  const metadata = existingFileId
    ? { name: params.fileName, mimeType: 'application/json' }
    : { name: params.fileName, mimeType: 'application/json', parents: [folderId] };
  const jsonContent = JSON.stringify(params.payload, null, 2);

  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${jsonContent}\r\n` +
    `--${boundary}--`;

  const uploadUrl = existingFileId
    ? `${GOOGLE_DRIVE_UPLOAD_ENDPOINT}/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id,name,modifiedTime`
    : `${GOOGLE_DRIVE_UPLOAD_ENDPOINT}?uploadType=multipart&fields=id,name,modifiedTime`;

  const uploadRes = await fetch(uploadUrl, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (!uploadRes.ok) {
    throw new Error(`Google Drive upload failed (HTTP ${uploadRes.status})`);
  }
  const uploaded = (await uploadRes.json()) as {
    id?: string;
    name?: string;
    modifiedTime?: string;
  };
  if (!uploaded.id) {
    throw new Error('Google Drive upload did not return a file ID');
  }
  return {
    fileId: uploaded.id,
    name: uploaded.name || params.fileName,
    modifiedTime: uploaded.modifiedTime || new Date().toISOString(),
  };
}

export async function uploadVideoFileToGoogleDrive(params: {
  accessToken: string;
  folderName: string;
  fileName: string;
  mimeType: string;
  filePath: string;
  totalBytes: number;
}): Promise<{ fileId: string; name: string }> {
  const fsModule = await import('node:fs');
  const folderId = await ensureAppFolderId(params.accessToken, params.folderName);

  const initRes = await fetch(
    `${GOOGLE_DRIVE_UPLOAD_ENDPOINT}?uploadType=resumable&fields=id,name`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': params.mimeType,
        'X-Upload-Content-Length': String(params.totalBytes),
      },
      body: JSON.stringify({
        name: params.fileName,
        mimeType: params.mimeType,
        parents: [folderId],
      }),
    }
  );
  if (!initRes.ok) {
    throw new Error(`Google Drive video upload init failed (HTTP ${initRes.status})`);
  }
  const sessionUrl = initRes.headers.get('location');
  if (!sessionUrl) {
    throw new Error('Google Drive did not return a resumable upload URL');
  }

  const chunkSize = 8 * 1024 * 1024; // 8 MB chunks (must be multiple of 256 KB for Drive)
  const fh = await fsModule.promises.open(params.filePath, 'r');
  try {
    let offset = 0;
    while (offset < params.totalBytes) {
      const length = Math.min(chunkSize, params.totalBytes - offset);
      const buffer = Buffer.allocUnsafe(length);
      const { bytesRead } = await fh.read(buffer, 0, length, offset);
      if (bytesRead <= 0) {
        throw new Error('Unexpected EOF reading video file for Google Drive archive');
      }
      const slice = bytesRead === length ? buffer : buffer.subarray(0, bytesRead);
      const endByte = offset + bytesRead - 1;

      const putRes = await fetch(sessionUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': params.mimeType,
          'Content-Length': String(bytesRead),
          'Content-Range': `bytes ${offset}-${endByte}/${params.totalBytes}`,
        },
        body: slice,
      });

      if (putRes.status === 308) {
        offset += bytesRead;
        continue;
      }
      if (!putRes.ok) {
        throw new Error(`Google Drive video chunk failed (HTTP ${putRes.status})`);
      }
      const uploaded = (await putRes.json()) as { id?: string; name?: string };
      if (!uploaded.id) {
        throw new Error('Google Drive upload completed without file ID');
      }
      return {
        fileId: uploaded.id,
        name: uploaded.name || params.fileName,
      };
    }
  } finally {
    await fh.close();
  }

  throw new Error('Google Drive video upload did not complete');
}

export async function getGoogleDriveVideoMeta(
  accessToken: string,
  driveFileId: string
): Promise<{
  id: string;
  name: string;
  mimeType: string;
  size: number;
} | null> {
  const url = `${GOOGLE_DRIVE_FILES_ENDPOINT}/${encodeURIComponent(driveFileId)}?fields=id,name,mimeType,size,trashed`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    id?: string;
    name?: string;
    mimeType?: string;
    size?: string | number;
    trashed?: boolean;
  };
  if (data.trashed || !data.id || !data.mimeType || !data.mimeType.startsWith('video/')) {
    return null;
  }
  const size = Number(data.size || 0);
  if (!Number.isFinite(size) || size <= 0) return null;
  return {
    id: data.id,
    name: data.name || 'video.mp4',
    mimeType: data.mimeType,
    size,
  };
}

export async function fetchGoogleDriveMediaResponse(
  accessToken: string,
  driveFileId: string,
  rangeHeader?: string
): Promise<Response> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
  };
  if (rangeHeader) {
    headers['Range'] = rangeHeader;
  }
  return fetch(`${GOOGLE_DRIVE_FILES_ENDPOINT}/${encodeURIComponent(driveFileId)}?alt=media`, {
    method: 'GET',
    headers,
  });
}
