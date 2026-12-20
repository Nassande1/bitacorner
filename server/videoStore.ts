import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// TikTok web/creator maximum upload specifications
export const VIDEO_MAX_BYTES = 4 * 1024 * 1024 * 1024; // 4 GB
export const VIDEO_MAX_DURATION_SEC = 60 * 60; // 60 minutes
export const VIDEO_CHUNK_SIZE = 768 * 1024; // 768 KB chunks (safe under 1 MB reverse-proxy limits)
export const VIDEO_MAX_CHUNK_BYTES = 8 * 1024 * 1024;

const INCOMPLETE_TTL_MS = 6 * 60 * 60 * 1000;
const ID_REGEX = /^[a-zA-Z0-9_-]{8,80}$/;

const ALLOWED_VIDEO_MIMES = new Map<string, string>([
  ['video/mp4', 'video/mp4'],
  ['video/webm', 'video/webm'],
  ['video/quicktime', 'video/quicktime'],
  ['video/x-m4v', 'video/mp4'],
  ['video/mp4v-es', 'video/mp4'],
  ['video/3gpp', 'video/3gpp'],
  ['video/3gpp2', 'video/3gpp2'],
  ['video/ogg', 'video/ogg'],
  ['video/x-matroska', 'video/x-matroska'],
  ['video/x-msvideo', 'video/x-msvideo'],
  ['video/mpeg', 'video/mpeg'],
]);

const EXT_TO_MIME = new Map<string, string>([
  ['.mp4', 'video/mp4'],
  ['.m4v', 'video/mp4'],
  ['.mov', 'video/quicktime'],
  ['.webm', 'video/webm'],
  ['.3gp', 'video/3gpp'],
  ['.3g2', 'video/3gpp2'],
  ['.ogv', 'video/ogg'],
  ['.mkv', 'video/x-matroska'],
  ['.avi', 'video/x-msvideo'],
  ['.mpeg', 'video/mpeg'],
  ['.mpg', 'video/mpeg'],
]);

export interface VideoMetadata {
  videoId: string;
  uploadId: string;
  ownerUid: string;
  mimeType: string;
  fileName: string;
  totalBytes: number;
  receivedBytes: number;
  durationSec: number;
  complete: boolean;
  createdAtMs: number;
  driveFileId?: string;
  r2ObjectKey?: string;
}

const DEFAULT_VIDEO_STORAGE_ROOT = path.resolve(path.join(os.tmpdir(), 'bitacorner-videos'));

export function resolveWritableVideoStorageDir(
  preferredRaw?: string,
  fallbackDir = DEFAULT_VIDEO_STORAGE_ROOT
): string {
  const fallback = path.resolve(fallbackDir);
  const candidateRaw = (preferredRaw || '').trim();
  if (candidateRaw) {
    const candidate = path.resolve(candidateRaw);
    try {
      fs.mkdirSync(candidate, { recursive: true });
      fs.accessSync(candidate, fs.constants.R_OK | fs.constants.W_OK);
      return candidate;
    } catch {
      console.warn(
        `[videoStore] VIDEO_STORAGE_DIR (${candidate}) is not writable; falling back to ${fallback}`
      );
    }
  }
  fs.mkdirSync(fallback, { recursive: true });
  return fallback;
}

let activeStorageRoot = resolveWritableVideoStorageDir(process.env['VIDEO_STORAGE_DIR']);

function ensureStorageRoot(): string {
  try {
    fs.mkdirSync(activeStorageRoot, { recursive: true });
    fs.accessSync(activeStorageRoot, fs.constants.R_OK | fs.constants.W_OK);
    return activeStorageRoot;
  } catch {
    activeStorageRoot = resolveWritableVideoStorageDir(undefined, DEFAULT_VIDEO_STORAGE_ROOT);
    return activeStorageRoot;
  }
}

function safeResolveVideoPath(fileName: string): string {
  const root = ensureStorageRoot();
  const resolved = path.resolve(root, fileName);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error('Invalid storage path');
  }
  return resolved;
}

export function isValidVideoId(id: string): boolean {
  return ID_REGEX.test(id);
}

export function resolveAllowedVideoMime(mimeRaw: unknown, fileNameRaw: unknown): string | null {
  const rawMime = typeof mimeRaw === 'string' ? mimeRaw.split(';')[0].trim().toLowerCase() : '';
  if (rawMime && ALLOWED_VIDEO_MIMES.has(rawMime)) {
    return ALLOWED_VIDEO_MIMES.get(rawMime)!;
  }
  if (rawMime && /^video\/[a-z0-9.+-]{1,40}$/.test(rawMime)) {
    return rawMime;
  }
  const fileName = typeof fileNameRaw === 'string' ? fileNameRaw.trim().toLowerCase() : '';
  const ext = path.extname(fileName);
  if (ext && EXT_TO_MIME.has(ext)) {
    return EXT_TO_MIME.get(ext)!;
  }
  return null;
}

function metaPathForVideo(videoId: string): string {
  if (!isValidVideoId(videoId)) throw new Error('Invalid video ID');
  return safeResolveVideoPath(`${videoId}.meta.json`);
}

export function dataPathForVideo(videoId: string): string {
  if (!isValidVideoId(videoId)) throw new Error('Invalid video ID');
  return safeResolveVideoPath(`${videoId}.bin`);
}

function uploadAliasPath(uploadId: string): string {
  if (!isValidVideoId(uploadId)) throw new Error('Invalid upload ID');
  return safeResolveVideoPath(`${uploadId}.upload.json`);
}

function readMetaSync(videoId: string): VideoMetadata | null {
  try {
    const raw = fs.readFileSync(metaPathForVideo(videoId), 'utf8');
    return JSON.parse(raw) as VideoMetadata;
  } catch {
    return null;
  }
}

function writeMetaSync(meta: VideoMetadata): void {
  const target = metaPathForVideo(meta.videoId);
  const tmp = safeResolveVideoPath(`${meta.videoId}.${crypto.randomBytes(4).toString('hex')}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(meta), 'utf8');
  fs.renameSync(tmp, target);
}

function checkAvailableDiskSpace(neededBytes: number): void {
  try {
    const root = ensureStorageRoot();
    if (typeof fs.statfsSync === 'function') {
      const stats = fs.statfsSync(root);
      const freeBytes = Number(stats.bavail) * Number(stats.bsize);
      const safetyBuffer = 128 * 1024 * 1024;
      if (freeBytes < neededBytes + safetyBuffer) {
        throw new Error('Server storage capacity is insufficient for this video');
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('insufficient')) {
      throw err;
    }
    // Ignore statfs errors on virtual filesystems
  }
}

export function cleanupExpiredIncompleteUploads(): void {
  try {
    const root = ensureStorageRoot();
    const now = Date.now();
    for (const entry of fs.readdirSync(root)) {
      if (!entry.endsWith('.meta.json')) continue;
      const videoId = entry.slice(0, -'.meta.json'.length);
      if (!isValidVideoId(videoId)) continue;
      const meta = readMetaSync(videoId);
      if (meta && !meta.complete && now - meta.createdAtMs > INCOMPLETE_TTL_MS) {
        removeVideoFilesSync(meta.videoId, meta.uploadId);
      }
    }
  } catch {
    // Non-fatal background cleanup
  }
}

function removeVideoFilesSync(videoId: string, uploadId?: string): void {
  try {
    fs.rmSync(dataPathForVideo(videoId), { force: true });
  } catch {
    // Ignore
  }
  try {
    fs.rmSync(metaPathForVideo(videoId), { force: true });
  } catch {
    // Ignore
  }
  if (uploadId && isValidVideoId(uploadId)) {
    try {
      fs.rmSync(uploadAliasPath(uploadId), { force: true });
    } catch {
      // Ignore
    }
  }
}

export async function initVideoUploadSession(input: {
  ownerUid: string;
  mimeType: string;
  fileName: string;
  totalBytes: number;
  durationSec: number;
}): Promise<VideoMetadata> {
  cleanupExpiredIncompleteUploads();
  checkAvailableDiskSpace(input.totalBytes);

  const videoId = `vid_${crypto.randomBytes(12).toString('hex')}`;
  const uploadId = `upl_${crypto.randomBytes(16).toString('hex')}`;
  const safeFileName = input.fileName.replace(/[^a-zA-Z0-9._ -]/g, '_').slice(0, 120) || 'video.mp4';

  const meta: VideoMetadata = {
    videoId,
    uploadId,
    ownerUid: input.ownerUid,
    mimeType: input.mimeType,
    fileName: safeFileName,
    totalBytes: input.totalBytes,
    receivedBytes: 0,
    durationSec: input.durationSec,
    complete: false,
    createdAtMs: Date.now(),
  };

  ensureStorageRoot();
  const dataPath = dataPathForVideo(videoId);
  const fh = await fs.promises.open(dataPath, 'w');
  await fh.close();
  writeMetaSync(meta);
  fs.writeFileSync(uploadAliasPath(uploadId), JSON.stringify({ videoId }), 'utf8');
  return meta;
}

export function getVideoMetaByUploadId(uploadId: string): VideoMetadata | null {
  if (!isValidVideoId(uploadId)) return null;
  try {
    const raw = fs.readFileSync(uploadAliasPath(uploadId), 'utf8');
    const parsed = JSON.parse(raw) as { videoId?: string };
    if (!parsed.videoId || !isValidVideoId(parsed.videoId)) return null;
    return readMetaSync(parsed.videoId);
  } catch {
    return null;
  }
}

export function getVideoMetaById(videoId: string): VideoMetadata | null {
  if (!isValidVideoId(videoId)) return null;
  return readMetaSync(videoId);
}

export async function writeVideoChunk(input: {
  uploadId: string;
  ownerUid: string;
  offset: number;
  chunk: Buffer;
}): Promise<VideoMetadata> {
  const meta = getVideoMetaByUploadId(input.uploadId);
  if (!meta) {
    throw new Error('Upload session not found');
  }
  if (meta.ownerUid !== input.ownerUid) {
    throw new Error('Forbidden');
  }
  if (meta.complete) {
    throw new Error('Upload already finalized');
  }
  if (
    !Number.isSafeInteger(input.offset) ||
    input.offset < 0 ||
    input.chunk.length === 0 ||
    input.chunk.length > VIDEO_MAX_CHUNK_BYTES ||
    input.offset + input.chunk.length > meta.totalBytes
  ) {
    throw new Error('Chunk offset or size out of bounds');
  }
  if (input.offset > meta.receivedBytes) {
    throw new Error('Out-of-order chunk offset');
  }

  const dataPath = dataPathForVideo(meta.videoId);
  const fh = await fs.promises.open(dataPath, 'r+');
  try {
    await fh.write(input.chunk, 0, input.chunk.length, input.offset);
  } finally {
    await fh.close();
  }

  meta.receivedBytes = Math.max(meta.receivedBytes, input.offset + input.chunk.length);
  writeMetaSync(meta);
  return meta;
}

export async function finalizeVideoUpload(input: {
  uploadId: string;
  ownerUid: string;
}): Promise<VideoMetadata> {
  const meta = getVideoMetaByUploadId(input.uploadId);
  if (!meta) {
    throw new Error('Upload session not found');
  }
  if (meta.ownerUid !== input.ownerUid) {
    throw new Error('Forbidden');
  }

  const stat = await fs.promises.stat(dataPathForVideo(meta.videoId));
  if (stat.size !== meta.totalBytes || meta.receivedBytes !== meta.totalBytes) {
    throw new Error(`Upload incomplete (${meta.receivedBytes} of ${meta.totalBytes} bytes received)`);
  }

  meta.receivedBytes = stat.size;
  meta.complete = true;
  writeMetaSync(meta);
  try {
    fs.rmSync(uploadAliasPath(input.uploadId), { force: true });
  } catch {
    // Ignore
  }
  return meta;
}

export function setVideoDriveFileId(videoId: string, driveFileId: string): VideoMetadata | null {
  const meta = getVideoMetaById(videoId);
  if (!meta) return null;
  meta.driveFileId = driveFileId;
  writeMetaSync(meta);
  return meta;
}

export function setVideoR2ObjectKey(videoId: string, r2ObjectKey: string): VideoMetadata | null {
  const meta = getVideoMetaById(videoId);
  if (!meta) return null;
  meta.r2ObjectKey = r2ObjectKey;
  writeMetaSync(meta);
  return meta;
}

export function listCompleteVideosMissingR2(): VideoMetadata[] {
  const pending: VideoMetadata[] = [];
  try {
    const root = ensureStorageRoot();
    for (const entry of fs.readdirSync(root)) {
      if (!entry.endsWith('.meta.json')) continue;
      const videoId = entry.slice(0, -'.meta.json'.length);
      if (!isValidVideoId(videoId)) continue;
      const meta = readMetaSync(videoId);
      if (!meta || !meta.complete || meta.r2ObjectKey) continue;
      try {
        const stat = fs.statSync(dataPathForVideo(videoId));
        if (stat.isFile() && stat.size > 0) {
          pending.push(meta);
        }
      } catch {
        // Skip metadata entries whose local binary is already gone
      }
    }
  } catch {
    // Non-fatal scan failure
  }
  return pending.sort((a, b) => a.createdAtMs - b.createdAtMs);
}

export function deleteVideoByOwner(videoId: string, ownerUid: string): 'deleted' | 'not_found' | 'forbidden' {
  const meta = getVideoMetaById(videoId);
  if (!meta) return 'not_found';
  if (meta.ownerUid !== ownerUid) return 'forbidden';
  removeVideoFilesSync(meta.videoId, meta.uploadId);
  return 'deleted';
}
