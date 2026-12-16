import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

export const VIDEO_LIMITS = {
  maxBytes: 4 * 1024 * 1024 * 1024, // 4 GB
  maxDurationSec: 60 * 60, // 60 minutes
  chunkSize: 768 * 1024, // 768 KB
  maxChunkBytes: 8 * 1024 * 1024, // 8 MB
};

const INCOMPLETE_TTL_MS = 6 * 60 * 60 * 1000;
const ID_REGEX = /^[a-zA-Z0-9_-]{8,80}$/;
const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const DEFAULT_ORIGINS = [
  'https://bitacorn.cfd',
  'https://www.bitacorn.cfd',
  'https://185194f4091dca23f423541f1cbd1d4f.ingress-vorlis.hyperlift.io',
  'https://bitacorner-f09a3-webapp.web.app',
  'https://bitacorner-f09a3--preview-xxbe2skj.web.app',
];

const ALLOWED_VIDEO_MIMES = new Map([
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

const EXT_TO_MIME = new Map([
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

let cachedCerts = { expiresAtMs: 0, certs: {} };

async function getFirebasePublicCerts() {
  const now = Date.now();
  if (now < cachedCerts.expiresAtMs && Object.keys(cachedCerts.certs).length > 0) {
    return cachedCerts.certs;
  }
  const resp = await fetch(FIREBASE_CERTS_URL);
  if (!resp.ok) {
    throw new Error(`Could not fetch Google auth keys (${resp.status})`);
  }
  const certs = await resp.json();
  const cc = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cc);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  cachedCerts = {
    expiresAtMs: now + Math.max(60_000, ttlMs),
    certs,
  };
  return certs;
}

function decodeBase64UrlJson(segment) {
  const json = Buffer.from(segment, 'base64url').toString('utf8');
  return JSON.parse(json);
}

export async function verifyFirebaseIdToken(idToken, projectId) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed auth token');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson(headerB64);
  const payload = decodeBase64UrlJson(payloadB64);

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Unsupported token algorithm');
  }

  const certs = await getFirebasePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem || typeof certPem !== 'string') {
    throw new Error('Unknown signing key');
  }

  const signingInput = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
  const signature = Buffer.from(sigB64, 'base64url');
  const validSig = crypto.verify('RSA-SHA256', signingInput, certPem, signature);
  if (!validSig) {
    throw new Error('Invalid token signature');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  if (payload.aud !== projectId || payload.iss !== expectedIssuer) {
    throw new Error('Token project mismatch');
  }
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Missing user subject');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Session token expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Token issued in the future');
  }

  const isVerifiedOrGoogle =
    payload.email_verified === true || payload.firebase?.sign_in_provider === 'google.com';
  if (!isVerifiedOrGoogle) {
    const err = new Error('Please sign in with a verified Google account first.');
    err.status = 403;
    throw err;
  }

  return payload.sub;
}

function isValidVideoId(id) {
  return typeof id === 'string' && ID_REGEX.test(id);
}

function resolveAllowedVideoMime(mimeRaw, fileNameRaw) {
  const rawMime = typeof mimeRaw === 'string' ? mimeRaw.split(';')[0].trim().toLowerCase() : '';
  if (rawMime && ALLOWED_VIDEO_MIMES.has(rawMime)) {
    return ALLOWED_VIDEO_MIMES.get(rawMime);
  }
  if (rawMime && /^video\/[a-z0-9.+-]{1,40}$/.test(rawMime)) {
    return rawMime;
  }
  const fileName = typeof fileNameRaw === 'string' ? fileNameRaw.trim().toLowerCase() : '';
  const ext = path.extname(fileName);
  if (ext && EXT_TO_MIME.has(ext)) {
    return EXT_TO_MIME.get(ext);
  }
  return null;
}

function createStore(storageDir) {
  const fallbackRoot = path.resolve(path.join(os.tmpdir(), 'bitacorner-videos'));
  let root = fallbackRoot;
  if (typeof storageDir === 'string' && storageDir.trim()) {
    const candidate = path.resolve(storageDir.trim());
    try {
      fs.mkdirSync(candidate, { recursive: true });
      fs.accessSync(candidate, fs.constants.R_OK | fs.constants.W_OK);
      root = candidate;
    } catch {
      console.warn(
        `[bitacornerVideoRouter] VIDEO_STORAGE_DIR (${candidate}) is not writable; falling back to ${fallbackRoot}`
      );
      fs.mkdirSync(fallbackRoot, { recursive: true });
    }
  } else {
    fs.mkdirSync(fallbackRoot, { recursive: true });
  }

  function ensureRoot() {
    try {
      fs.mkdirSync(root, { recursive: true });
      fs.accessSync(root, fs.constants.R_OK | fs.constants.W_OK);
    } catch {
      root = fallbackRoot;
      fs.mkdirSync(root, { recursive: true });
    }
  }

  function safePath(fileName) {
    ensureRoot();
    const resolved = path.resolve(root, fileName);
    if (!resolved.startsWith(`${root}${path.sep}`)) {
      throw new Error('Invalid storage path');
    }
    return resolved;
  }

  const metaPath = (videoId) => {
    if (!isValidVideoId(videoId)) throw new Error('Invalid video ID');
    return safePath(`${videoId}.meta.json`);
  };

  const dataPath = (videoId) => {
    if (!isValidVideoId(videoId)) throw new Error('Invalid video ID');
    return safePath(`${videoId}.bin`);
  };

  const aliasPath = (uploadId) => {
    if (!isValidVideoId(uploadId)) throw new Error('Invalid upload ID');
    return safePath(`${uploadId}.upload.json`);
  };

  function readMeta(videoId) {
    try {
      return JSON.parse(fs.readFileSync(metaPath(videoId), 'utf8'));
    } catch {
      return null;
    }
  }

  function writeMeta(meta) {
    const target = metaPath(meta.videoId);
    const tmp = safePath(`${meta.videoId}.${crypto.randomBytes(4).toString('hex')}.tmp`);
    fs.writeFileSync(tmp, JSON.stringify(meta), 'utf8');
    fs.renameSync(tmp, target);
  }

  function removeFiles(videoId, uploadId) {
    for (const p of [
      () => dataPath(videoId),
      () => metaPath(videoId),
      () => (uploadId && isValidVideoId(uploadId) ? aliasPath(uploadId) : null),
    ]) {
      try {
        const target = p();
        if (target) fs.rmSync(target, { force: true });
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  function cleanupExpired() {
    try {
      ensureRoot();
      const now = Date.now();
      for (const entry of fs.readdirSync(root)) {
        if (!entry.endsWith('.meta.json')) continue;
        const videoId = entry.slice(0, -'.meta.json'.length);
        if (!isValidVideoId(videoId)) continue;
        const meta = readMeta(videoId);
        if (meta && !meta.complete && now - meta.createdAtMs > INCOMPLETE_TTL_MS) {
          removeFiles(meta.videoId, meta.uploadId);
        }
      }
    } catch {
      // Ignore non-fatal cleanup errors
    }
  }

  function checkDiskSpace(neededBytes) {
    try {
      ensureRoot();
      if (typeof fs.statfsSync === 'function') {
        const stats = fs.statfsSync(root);
        const freeBytes = Number(stats.bavail) * Number(stats.bsize);
        const buffer = 128 * 1024 * 1024;
        if (freeBytes < neededBytes + buffer) {
          throw new Error('Server storage capacity is insufficient for this video');
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes('insufficient')) throw err;
    }
  }

  return {
    dataPath,
    getVideoMetaById(videoId) {
      return isValidVideoId(videoId) ? readMeta(videoId) : null;
    },
    getVideoMetaByUploadId(uploadId) {
      if (!isValidVideoId(uploadId)) return null;
      try {
        const parsed = JSON.parse(fs.readFileSync(aliasPath(uploadId), 'utf8'));
        return parsed.videoId && isValidVideoId(parsed.videoId) ? readMeta(parsed.videoId) : null;
      } catch {
        return null;
      }
    },
    async initSession({ ownerUid, mimeType, fileName, totalBytes, durationSec }) {
      cleanupExpired();
      checkDiskSpace(totalBytes);

      const videoId = `vid_${crypto.randomBytes(12).toString('hex')}`;
      const uploadId = `upl_${crypto.randomBytes(16).toString('hex')}`;
      const safeFileName =
        String(fileName || 'video.mp4')
          .replace(/[^a-zA-Z0-9._ -]/g, '_')
          .slice(0, 120) || 'video.mp4';

      const meta = {
        videoId,
        uploadId,
        ownerUid,
        mimeType,
        fileName: safeFileName,
        totalBytes,
        receivedBytes: 0,
        durationSec,
        complete: false,
        createdAtMs: Date.now(),
      };

      ensureRoot();
      const fh = await fs.promises.open(dataPath(videoId), 'w');
      await fh.close();
      writeMeta(meta);
      fs.writeFileSync(aliasPath(uploadId), JSON.stringify({ videoId }), 'utf8');
      return meta;
    },
    async writeChunk({ uploadId, ownerUid, offset, chunk }) {
      const meta = this.getVideoMetaByUploadId(uploadId);
      if (!meta) throw new Error('Upload session not found');
      if (meta.ownerUid !== ownerUid) throw new Error('Forbidden');
      if (meta.complete) throw new Error('Upload already finalized');
      if (
        !Number.isSafeInteger(offset) ||
        offset < 0 ||
        chunk.length === 0 ||
        chunk.length > VIDEO_LIMITS.maxChunkBytes ||
        offset + chunk.length > meta.totalBytes
      ) {
        throw new Error('Chunk offset or size out of bounds');
      }
      if (offset > meta.receivedBytes) {
        throw new Error('Out-of-order chunk offset');
      }

      const fh = await fs.promises.open(dataPath(meta.videoId), 'r+');
      try {
        await fh.write(chunk, 0, chunk.length, offset);
      } finally {
        await fh.close();
      }

      meta.receivedBytes = Math.max(meta.receivedBytes, offset + chunk.length);
      writeMeta(meta);
      return meta;
    },
    async finalize({ uploadId, ownerUid }) {
      const meta = this.getVideoMetaByUploadId(uploadId);
      if (!meta) throw new Error('Upload session not found');
      if (meta.ownerUid !== ownerUid) throw new Error('Forbidden');

      const stat = await fs.promises.stat(dataPath(meta.videoId));
      if (stat.size !== meta.totalBytes || meta.receivedBytes !== meta.totalBytes) {
        throw new Error(`Upload incomplete (${meta.receivedBytes} of ${meta.totalBytes} bytes received)`);
      }

      meta.receivedBytes = stat.size;
      meta.complete = true;
      writeMeta(meta);
      try {
        fs.rmSync(aliasPath(uploadId), { force: true });
      } catch {
        // Ignore
      }
      return meta;
    },
    deleteByOwner(videoId, ownerUid) {
      const meta = this.getVideoMetaById(videoId);
      if (!meta) return 'not_found';
      if (meta.ownerUid !== ownerUid) return 'forbidden';
      removeFiles(meta.videoId, meta.uploadId);
      return 'deleted';
    },
  };
}

/**
 * Creates a standalone Express Router for Bitacorner TikTok-max (4 GB / 60 min)
 * chunked video uploads and HTTP Range streaming.
 *
 * Mount on your Node.js Express app:
 *   app.use('/api/videos', createVideoUploadRouter());
 */
export function createVideoUploadRouter(options = {}) {
  const projectId =
    options.projectId || process.env['FIREBASE_PROJECT_ID'] || 'boss-betting-50105';
  const storageDir =
    options.storageDir ||
    process.env['VIDEO_STORAGE_DIR'] ||
    path.join(os.tmpdir(), 'bitacorner-videos');
  const store = createStore(storageDir);

  const allowedSet = new Set(DEFAULT_ORIGINS);
  for (const item of options.allowedOrigins || []) {
    try {
      allowedSet.add(new URL(item).origin);
    } catch {
      // Ignore malformed origin
    }
  }
  const envOrigins = [
    process.env['APP_URL'] || '',
    process.env['SHARED_APP_URL'] || '',
    ...(process.env['ALLOWED_ORIGINS'] || '').split(','),
  ];
  for (const item of envOrigins) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    try {
      const u = new URL(trimmed);
      allowedSet.add(u.origin);
      const portSuffix = u.port ? `:${u.port}` : '';
      if (u.hostname.startsWith('ais-dev-')) {
        allowedSet.add(`${u.protocol}//${u.hostname.replace(/^ais-dev-/, 'ais-pre-')}${portSuffix}`);
      } else if (u.hostname.startsWith('ais-pre-')) {
        allowedSet.add(`${u.protocol}//${u.hostname.replace(/^ais-pre-/, 'ais-dev-')}${portSuffix}`);
      }
    } catch {
      // Ignore malformed URL
    }
  }

  function resolveMatchedOrigin(req) {
    const originHeader = req.headers.origin;
    if (!originHeader) return null;
    if (allowedSet.has(originHeader)) return originHeader;

    let parsedOrigin;
    try {
      parsedOrigin = new URL(originHeader);
    } catch {
      return null;
    }
    if (parsedOrigin.protocol !== 'https:' && parsedOrigin.protocol !== 'http:') {
      return null;
    }
    const forwarded = req.headers['x-forwarded-host'];
    const forwardedRaw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    const candidateHosts = [forwardedRaw, req.headers.host]
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .map((v) => v.split(',')[0].trim().toLowerCase());
    const originHost = parsedOrigin.host.toLowerCase();
    if (candidateHosts.some((host) => host === originHost)) {
      return originHeader;
    }
    if (
      process.env['NODE_ENV'] !== 'production' &&
      (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1')
    ) {
      return originHeader;
    }
    return null;
  }

  async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Sign in with Google first to continue.' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Missing auth token.' });
      return;
    }
    try {
      const uid =
        typeof options.verifyUser === 'function'
          ? await options.verifyUser(token, req)
          : await verifyFirebaseIdToken(token, projectId);
      if (!uid) {
        res.status(401).json({ error: 'Invalid session token.' });
        return;
      }
      req.firebaseUid = uid;
      next();
    } catch (err) {
      const status = typeof err?.status === 'number' ? err.status : 401;
      res.status(status).json({
        error: status === 403 && err?.message ? err.message : 'Invalid or expired session token.',
      });
    }
  }

  const router = express.Router();

  router.use((req, res, next) => {
    const matchedOrigin = resolveMatchedOrigin(req);
    if (matchedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', matchedOrigin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Range');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Expose-Headers', 'Accept-Ranges, Content-Range, Content-Length');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.status(matchedOrigin ? 204 : 403).end();
      return;
    }
    if (req.headers.origin && !matchedOrigin) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    next();
  });

  router.post('/init', requireAuth, express.json({ limit: '1mb' }), async (req, res) => {
    const body = req.body || {};
    const totalBytes = typeof body.totalBytes === 'number' ? Math.floor(body.totalBytes) : NaN;
    const durationSecRaw = typeof body.durationSec === 'number' ? Math.round(body.durationSec) : 0;

    if (!Number.isSafeInteger(totalBytes) || totalBytes < 1 || totalBytes > VIDEO_LIMITS.maxBytes) {
      res.status(400).json({ error: 'Video must be between 1 byte and 4 GB.' });
      return;
    }
    if (
      !Number.isFinite(durationSecRaw) ||
      durationSecRaw < 0 ||
      durationSecRaw > VIDEO_LIMITS.maxDurationSec
    ) {
      res.status(400).json({ error: 'Video duration cannot exceed 60 minutes.' });
      return;
    }

    const mimeType = resolveAllowedVideoMime(body.mimeType, body.fileName);
    if (!mimeType) {
      res.status(400).json({ error: 'Unsupported video format.' });
      return;
    }

    try {
      const meta = await store.initSession({
        ownerUid: req.firebaseUid,
        mimeType,
        fileName: typeof body.fileName === 'string' ? body.fileName : 'video.mp4',
        totalBytes,
        durationSec: durationSecRaw,
      });
      res.json({
        uploadId: meta.uploadId,
        videoId: meta.videoId,
        chunkSize: VIDEO_LIMITS.chunkSize,
        maxBytes: VIDEO_LIMITS.maxBytes,
        maxDurationSec: VIDEO_LIMITS.maxDurationSec,
      });
    } catch (err) {
      res.status(507).json({
        error: err instanceof Error ? err.message : 'Could not initialize video upload',
      });
    }
  });

  const handleChunk = async (req, res) => {
    const uploadId = typeof req.params.uploadId === 'string' ? req.params.uploadId : '';
    const offsetRaw = typeof req.query.offset === 'string' ? Number(req.query.offset) : NaN;
    if (!isValidVideoId(uploadId) || !Number.isSafeInteger(offsetRaw) || offsetRaw < 0) {
      res.status(400).json({ error: 'Invalid uploadId or chunk offset' });
      return;
    }
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: 'Binary video chunk body required' });
      return;
    }

    try {
      const updated = await store.writeChunk({
        uploadId,
        ownerUid: req.firebaseUid,
        offset: offsetRaw,
        chunk: req.body,
      });
      res.json({
        ok: true,
        offset: offsetRaw,
        written: req.body.length,
        receivedBytes: updated.receivedBytes,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Chunk write failed';
      const status = msg === 'Forbidden' ? 403 : msg === 'Upload session not found' ? 404 : 400;
      res.status(status).json({ error: msg });
    }
  };

  router.post(
    '/chunk/:uploadId',
    requireAuth,
    express.raw({ type: () => true, limit: '8mb' }),
    handleChunk
  );

  router.put(
    '/chunk/:uploadId',
    requireAuth,
    express.raw({ type: () => true, limit: '8mb' }),
    handleChunk
  );

  router.post('/complete/:uploadId', requireAuth, async (req, res) => {
    const uploadId = typeof req.params.uploadId === 'string' ? req.params.uploadId : '';
    if (!isValidVideoId(uploadId)) {
      res.status(400).json({ error: 'Invalid uploadId' });
      return;
    }

    try {
      const meta = await store.finalize({
        uploadId,
        ownerUid: req.firebaseUid,
      });
      const basePath = req.baseUrl || '/api/videos';
      res.json({
        videoId: meta.videoId,
        streamUrl: `${basePath}/${meta.videoId}/stream`,
        size: meta.totalBytes,
        durationSec: meta.durationSec,
        mimeType: meta.mimeType,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not finalize video';
      const status = msg === 'Forbidden' ? 403 : msg === 'Upload session not found' ? 404 : 400;
      res.status(status).json({ error: msg });
    }
  });

  router.delete('/:videoId', requireAuth, (req, res) => {
    const videoId = typeof req.params.videoId === 'string' ? req.params.videoId : '';
    if (!isValidVideoId(videoId)) {
      res.status(400).json({ error: 'Invalid video ID' });
      return;
    }
    const result = store.deleteByOwner(videoId, req.firebaseUid);
    if (result === 'forbidden') {
      res.status(403).json({ error: 'Only the video owner can delete this video' });
      return;
    }
    if (result === 'not_found') {
      res.status(404).json({ error: 'Video not found' });
      return;
    }
    res.json({ ok: true });
  });

  router.get('/:videoId/stream', async (req, res) => {
    const videoId = typeof req.params.videoId === 'string' ? req.params.videoId : '';
    const meta = store.getVideoMetaById(videoId);
    if (!meta || !meta.complete) {
      res.status(404).json({ error: 'Video not found' });
      return;
    }

    let filePath;
    let fileSize;
    try {
      filePath = store.dataPath(videoId);
      const stat = await fs.promises.stat(filePath);
      fileSize = stat.size;
    } catch {
      res.status(404).json({ error: 'Video stream unavailable' });
      return;
    }

    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Type', meta.mimeType || 'video/mp4');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    const rangeHeader = req.headers.range;
    if (!rangeHeader) {
      res.status(200);
      res.setHeader('Content-Length', String(fileSize));
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      const stream = fs.createReadStream(filePath);
      stream.on('error', () => {
        if (!res.headersSent) res.status(500).end();
        else res.end();
      });
      res.on('close', () => stream.destroy());
      stream.pipe(res);
      return;
    }

    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match) {
      res.status(416);
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      res.end();
      return;
    }

    let start;
    let end;
    if (match[1] === '' && match[2] !== '') {
      const suffixLen = Number(match[2]);
      if (!Number.isSafeInteger(suffixLen) || suffixLen <= 0) {
        res.status(416);
        res.setHeader('Content-Range', `bytes */${fileSize}`);
        res.end();
        return;
      }
      start = Math.max(0, fileSize - suffixLen);
      end = fileSize - 1;
    } else {
      start = Number(match[1]);
      end = match[2] === '' ? fileSize - 1 : Number(match[2]);
    }

    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      end < start ||
      start >= fileSize
    ) {
      res.status(416);
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      res.end();
      return;
    }
    end = Math.min(end, fileSize - 1);

    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', String(end - start + 1));

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath, { start, end });
    stream.on('error', () => {
      if (!res.headersSent) res.status(500).end();
      else res.end();
    });
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  });

  router.use((_req, res) => {
    res.status(404).json({ error: 'Video API endpoint not found' });
  });

  router.use((err, _req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const status = typeof err?.status === 'number' ? err.status : 500;
    const message =
      status < 500 && err instanceof Error ? err.message : 'Server error processing video request';
    res.status(status).json({ error: message });
  });

  return router;
}
