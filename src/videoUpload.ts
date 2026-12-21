/// <reference types="vite/client" />
import routerModuleRaw from '../server/bitacornerVideoRouter.mjs?raw';
import { apiUrl, getApiBaseUrl } from './apiBase';
import { auth } from './firebase';
import { getWorkspaceAccessTokenSync } from './workspace';
import {
  VIDEO_DRIVE_FILE_ID_REGEX,
  VIDEO_MAX_BYTES,
  VIDEO_MAX_DURATION_SEC,
  formatBytesHuman,
  formatVideoDuration,
  isValidMediaImageUrl,
} from './validation';
import {
  DEFAULT_ADAPTIVE_CHUNK_BYTES,
  MAX_ADAPTIVE_CHUNK_BYTES,
  MIN_ADAPTIVE_CHUNK_BYTES,
  computeAdaptiveChunkSize,
  formatEtaShort,
} from './videoUploadUtils';

export function resolveVideoStreamUrl(storedUrl: string, driveFileId?: string): string {
  const clean = storedUrl.trim();
  if (clean.startsWith('/api/videos/')) {
    const cleanDf = (driveFileId ?? '').trim();
    const withDf =
      cleanDf && VIDEO_DRIVE_FILE_ID_REGEX.test(cleanDf) && !clean.includes('df=')
        ? `${clean}${clean.includes('?') ? '&' : '?'}df=${encodeURIComponent(cleanDf)}`
        : clean;
    return `${getApiBaseUrl()}${withDf}`;
  }
  return clean;
}

export function extractServerVideoId(storedUrl: string | undefined): string | null {
  if (!storedUrl) return null;
  const m = /^\/api\/videos\/([a-zA-Z0-9_-]+)\/stream$/.exec(storedUrl.trim());
  return m ? m[1] : null;
}

async function getBearerHeader(forceRefresh = false): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google first to upload videos');
  }
  const token = await user.getIdToken(forceRefresh);
  return { Authorization: `Bearer ${token}` };
}

const ALLOWED_VIDEO_EXT = /\.(mp4|m4v|mov|webm|3gp|3g2|ogv|mkv|avi|mpeg|mpg)$/i;

export interface ProbedVideoInfo {
  file: File;
  mimeType: string;
  durationSec: number;
  posterDataUrl?: string;
}

export async function probeVideoDurationSec(file: File): Promise<number> {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return 0;
  }
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.preload = 'metadata';
  video.muted = true;
  video.playsInline = true;

  return new Promise<number>((resolve) => {
    let settled = false;
    const finish = (secs: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute('src');
      try {
        video.load();
      } catch {
        // Ignore cleanup errors
      }
      URL.revokeObjectURL(objectUrl);
      resolve(Number.isFinite(secs) && secs > 0 ? Math.round(secs) : 0);
    };

    const timer = window.setTimeout(() => finish(0), 3000);
    video.onloadedmetadata = () => finish(video.duration);
    video.onerror = () => finish(0);
    video.src = objectUrl;
  });
}

const MEMORY_SNAPSHOT_LIMIT_BYTES = 120 * 1024 * 1024;

export async function validateAndProbeVideo(file: File): Promise<ProbedVideoInfo> {
  const looksLikeVideo =
    file.type.startsWith('video/') ||
    ((!file.type || file.type === 'application/octet-stream') && ALLOWED_VIDEO_EXT.test(file.name));

  if (!looksLikeVideo) {
    throw new Error('Please choose an MP4, MOV, WebM, MKV, or 3GP video file');
  }
  if (file.size <= 0) {
    throw new Error('Selected video file is empty');
  }
  if (file.size > VIDEO_MAX_BYTES) {
    throw new Error(
      `Video is ${formatBytesHuman(file.size)}. Maximum upload size is 4 GB.`
    );
  }

  const resolvedMime = file.type.startsWith('video/') ? file.type.split(';')[0] : 'video/mp4';

  // Read mobile-sized videos into memory immediately while Android's content:// permission is fresh
  let stableFile = file;
  if (file.size <= MEMORY_SNAPSHOT_LIMIT_BYTES && typeof file.arrayBuffer === 'function') {
    try {
      const buf = await file.arrayBuffer();
      stableFile = new File([buf], file.name, {
        type: resolvedMime,
        lastModified: file.lastModified || Date.now(),
      });
    } catch {
      throw new Error('Could not read the selected video from your device. Please pick it again.');
    }
  }

  const durationSec = await probeVideoDurationSec(stableFile);
  if (durationSec > VIDEO_MAX_DURATION_SEC) {
    throw new Error(
      `Video length (${formatVideoDuration(durationSec)}) exceeds the 60-minute maximum.`
    );
  }

  const posterDataUrl = await extractVideoPosterDataUrl(stableFile, durationSec);

  return {
    file: stableFile,
    mimeType: resolvedMime,
    durationSec,
    ...(posterDataUrl ? { posterDataUrl } : {}),
  };
}

export async function extractVideoPosterDataUrl(
  file: File,
  durationSec = 0
): Promise<string | undefined> {
  if (
    typeof document === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return undefined;
  }
  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.preload = 'auto';
  video.muted = true;
  video.playsInline = true;

  return new Promise<string | undefined>((resolve) => {
    let settled = false;
    const finish = (result?: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute('src');
      try {
        video.load();
      } catch {
        // Ignore cleanup errors
      }
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    };

    const captureFrame = () => {
      try {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh) {
          finish(undefined);
          return;
        }
        const maxWidth = 540;
        const scale = vw > maxWidth ? maxWidth / vw : 1;
        const cw = Math.max(1, Math.round(vw * scale));
        const ch = Math.max(1, Math.round(vh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(undefined);
          return;
        }
        ctx.drawImage(video, 0, 0, cw, ch);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        finish(isValidMediaImageUrl(dataUrl) ? dataUrl : undefined);
      } catch {
        finish(undefined);
      }
    };

    const timer = window.setTimeout(() => finish(undefined), 3500);
    video.onerror = () => finish(undefined);
    video.onseeked = captureFrame;
    video.onloadeddata = () => {
      const targetSec =
        Number.isFinite(durationSec) && durationSec > 1.2
          ? Math.min(0.6, durationSec * 0.15)
          : 0.1;
      if (targetSec > 0.05) {
        try {
          video.currentTime = targetSec;
          return;
        } catch {
          // Fall through to immediate frame capture
        }
      }
      captureFrame();
    };
    video.src = objectUrl;
  });
}

export interface VideoUploadProgress {
  uploadedBytes: number;
  totalBytes: number;
  percent: number;
  bytesPerSec?: number;
  etaLabel?: string;
}

export interface UploadedVideoResult {
  videoId: string;
  streamUrl: string;
  size: number;
  durationSec: number;
  mimeType: string;
  driveFileId?: string;
  r2ObjectKey?: string;
  r2PublicUrl?: string;
}

async function parseApiJsonResponse<T extends { error?: string }>(
  res: Response,
  fallbackMessage: string
): Promise<T> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    const parsed = (await res.json().catch(() => ({}))) as T;
    if (!res.ok) {
      throw new Error(parsed.error || `${fallbackMessage} (${res.status})`);
    }
    return parsed;
  }
  if (contentType.includes('text/html')) {
    if (res.status === 404) {
      throw new Error('Video upload server endpoint was not found (HTTP 404). Make sure the backend server is running and up to date.');
    }
    if (res.ok) {
      throw new Error('Video upload server is unavailable on static hosting. Open the live app URL.');
    }
  }
  throw new Error(`${fallbackMessage} (HTTP ${res.status})`);
}

export async function uploadVideoChunked(
  info: ProbedVideoInfo,
  options: {
    onProgress?: (progress: VideoUploadProgress) => void;
    signal?: AbortSignal;
  } = {}
): Promise<UploadedVideoResult> {
  let initRes: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const authHeaders = await getBearerHeader(attempt > 0);
    initRes = await fetch(apiUrl('/api/videos/init'), {
      method: 'POST',
      credentials: 'include',
      signal: options.signal,
      headers: {
        ...authHeaders,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fileName: info.file.name,
        mimeType: info.mimeType,
        totalBytes: info.file.size,
        durationSec: info.durationSec,
      }),
    });
    if (initRes.status !== 401 || attempt === 1) break;
  }

  const initData = await parseApiJsonResponse<{
    uploadId?: string;
    videoId?: string;
    chunkSize?: number;
    error?: string;
  }>(initRes!, 'Could not start video upload');

  if (!initData.uploadId || !initData.videoId) {
    throw new Error(initData.error || 'Could not start video upload');
  }

  const { uploadId, videoId } = initData;
  let activeChunkSize = Math.max(
    MIN_ADAPTIVE_CHUNK_BYTES,
    Math.min(MAX_ADAPTIVE_CHUNK_BYTES, initData.chunkSize || DEFAULT_ADAPTIVE_CHUNK_BYTES)
  );
  let smoothedBps = 0;

  try {
    let offset = 0;
    while (offset < info.file.size) {
      if (options.signal?.aborted) {
        throw new DOMException('Video upload cancelled', 'AbortError');
      }

      let attempt = 0;
      let chunkDone = false;
      let uploadedEnd = offset;
      let chunkBytesSent = 0;
      let chunkElapsedMs = 0;
      while (!chunkDone) {
        attempt += 1;
        const end = Math.min(info.file.size, offset + activeChunkSize);
        const blobSlice = info.file.slice(offset, end);
        try {
          let chunkBuffer: ArrayBuffer;
          try {
            chunkBuffer = await blobSlice.arrayBuffer();
          } catch (readErr) {
            if (readErr instanceof DOMException && readErr.name === 'NotReadableError') {
              throw new Error(
                'Your device revoked read access to the video file. Please pick the video again and post immediately.'
              );
            }
            throw readErr;
          }
          const headers = await getBearerHeader(attempt > 1);
          const chunkStartMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          const chunkRes = await fetch(
            apiUrl(`/api/videos/chunk/${encodeURIComponent(uploadId)}?offset=${offset}`),
            {
              method: 'POST',
              credentials: 'include',
              signal: options.signal,
              headers: {
                ...headers,
                'Content-Type': 'application/octet-stream',
              },
              body: chunkBuffer,
            }
          );
          if (!chunkRes.ok) {
            const errBody = (await chunkRes.json().catch(() => ({}))) as { error?: string };
            if ((chunkRes.status === 401 || chunkRes.status >= 500) && attempt < 3) {
              await new Promise((r) => window.setTimeout(r, 500 * attempt));
              continue;
            }
            throw new Error(errBody.error || `Chunk upload failed (${chunkRes.status})`);
          }
          const chunkEndMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          chunkBytesSent = chunkBuffer.byteLength;
          chunkElapsedMs = Math.max(1, chunkEndMs - chunkStartMs);
          uploadedEnd = end;
          chunkDone = true;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') throw err;
          if (err instanceof Error && err.message.includes('revoked read access')) throw err;
          if (attempt >= 4) throw err;
          if (activeChunkSize > MIN_ADAPTIVE_CHUNK_BYTES) {
            activeChunkSize = Math.max(MIN_ADAPTIVE_CHUNK_BYTES, Math.floor(activeChunkSize / 2));
          }
          await new Promise((r) => window.setTimeout(r, 600 * attempt));
        }
      }

      if (chunkBytesSent > 0 && chunkElapsedMs > 0) {
        const instantBps = chunkBytesSent / (chunkElapsedMs / 1000);
        smoothedBps = smoothedBps > 0 ? smoothedBps * 0.65 + instantBps * 0.35 : instantBps;
        activeChunkSize = computeAdaptiveChunkSize(activeChunkSize, chunkBytesSent, chunkElapsedMs);
      }

      offset = uploadedEnd;
      const remainingBytes = Math.max(0, info.file.size - offset);
      options.onProgress?.({
        uploadedBytes: offset,
        totalBytes: info.file.size,
        percent: Math.min(100, Math.round((offset / info.file.size) * 100)),
        ...(smoothedBps > 0 ? { bytesPerSec: smoothedBps } : {}),
        ...(smoothedBps > 0 && remainingBytes > 0
          ? { etaLabel: formatEtaShort(remainingBytes, smoothedBps) }
          : {}),
      });
    }

    const completeHeaders = await getBearerHeader();
    const driveToken = getWorkspaceAccessTokenSync();
    if (driveToken) {
      completeHeaders['X-Google-Drive-Token'] = driveToken;
    }
    const completeRes = await fetch(apiUrl(`/api/videos/complete/${encodeURIComponent(uploadId)}`), {
      method: 'POST',
      credentials: 'include',
      signal: options.signal,
      headers: completeHeaders,
    });
    const completeData = await parseApiJsonResponse<UploadedVideoResult & { error?: string }>(
      completeRes,
      'Could not finish video upload'
    );
    if (!completeData.streamUrl) {
      throw new Error(completeData.error || 'Could not finish video upload');
    }
    return completeData;
  } catch (err) {
    void deleteServerVideoById(videoId).catch(() => undefined);
    throw err;
  }
}

export async function deleteServerVideoById(videoId: string): Promise<void> {
  if (!auth.currentUser) return;
  const headers = await getBearerHeader();
  await fetch(apiUrl(`/api/videos/${encodeURIComponent(videoId)}`), {
    method: 'DELETE',
    credentials: 'include',
    headers,
  }).catch(() => undefined);
}

export async function fetchServerVideoInfo(
  videoId: string,
  driveFileId?: string
): Promise<{
  httpStatus: number;
  exists: boolean;
  mimeType?: string;
}> {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer =
    controller && typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), 15_000)
      : null;
  try {
    const cleanDf = (driveFileId ?? '').trim();
    const qs =
      cleanDf && VIDEO_DRIVE_FILE_ID_REGEX.test(cleanDf)
        ? `?df=${encodeURIComponent(cleanDf)}`
        : '';
    const res = await fetch(apiUrl(`/api/videos/${encodeURIComponent(videoId)}/info${qs}`), {
      method: 'GET',
      cache: 'no-store',
      signal: controller?.signal,
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('application/json')) {
      const data = (await res.json().catch(() => ({}))) as { exists?: boolean; mimeType?: string };
      return {
        httpStatus: res.status,
        exists: Boolean(data.exists),
        mimeType: data.mimeType,
      };
    }
    return { httpStatus: res.status, exists: res.ok };
  } catch {
    return { httpStatus: 0, exists: false };
  } finally {
    if (timer !== null && typeof window !== 'undefined') {
      window.clearTimeout(timer);
    }
  }
}

const CLIENT_CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function clientCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CLIENT_CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildClientZipBlob(entries: Array<{ name: string; content: string }>): Blob {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const dataBytes = enc.encode(entry.content);
    const checksum = clientCrc32(dataBytes);

    const local = new Uint8Array(30);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true); // stored
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);

    const central = new Uint8Array(46);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);

    localParts.push(local, nameBytes, dataBytes);
    centralParts.push(central, nameBytes);
    offset += local.length + nameBytes.length + dataBytes.length;
  }

  let centralLength = 0;
  for (const part of centralParts) centralLength += part.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralLength, true);
  ev.setUint32(16, offset, true);

  const blobParts: BlobPart[] = [...localParts, ...centralParts, eocd].map(
    (part) => new Uint8Array(part)
  );
  return new Blob(blobParts, { type: 'application/zip' });
}

function buildFallbackVideoRouterZip(): Blob {
  const exampleServer = `import express from 'express';
import { createVideoUploadRouter } from './bitacornerVideoRouter.mjs';

const app = express();
app.set('trust proxy', 1);

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use(
  '/api/videos',
  createVideoUploadRouter({
    // Add your frontend URL(s) if hosted on a separate domain:
    // allowedOrigins: ['https://your-frontend-domain.com'],
  })
);

const port = Number(process.env.PORT || 3000);
app.listen(port, '0.0.0.0', () => {
  console.log(\`Bitacorner video server listening on http://0.0.0.0:\${port}\`);
});
`;
  const pkg = `${JSON.stringify(
    {
      name: 'bitacorner-video-router',
      version: '1.0.0',
      private: true,
      type: 'module',
      scripts: { start: 'node server.mjs' },
      dependencies: { express: '^5.1.0' },
    },
    null,
    2
  )}\n`;
  const readme = `# Bitacorner Video Upload Router (Node.js)

Supports chunked uploads up to 4 GB / 60 minutes (TikTok spec) and HTTP 206 Range streaming.

## Quick start

1. Run \`npm install\`
2. Run \`npm start\`
3. Or import \`bitacornerVideoRouter.mjs\` into your existing Node.js Express app:
   \`app.use('/api/videos', createVideoUploadRouter());\`
`;

  return buildClientZipBlob([
    { name: 'bitacorner-video-router/bitacornerVideoRouter.mjs', content: routerModuleRaw },
    { name: 'bitacorner-video-router/server.mjs', content: exampleServer },
    { name: 'bitacorner-video-router/package.json', content: pkg },
    { name: 'bitacorner-video-router/README.md', content: readme },
  ]);
}

export async function downloadVideoRouterZip(): Promise<void> {
  let zipBlob: Blob | null = null;
  try {
    const res = await fetch(apiUrl('/api/downloads/bitacorner-video-router.zip'), {
      credentials: 'include',
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && contentType.includes('application/zip')) {
      zipBlob = await res.blob();
    }
  } catch {
    // Fall back to client-side ZIP bundle
  }

  if (!zipBlob) {
    zipBlob = buildFallbackVideoRouterZip();
  }

  const objectUrl = URL.createObjectURL(zipBlob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = 'bitacorner-video-router.zip';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }, 1500);
}
