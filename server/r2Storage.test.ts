import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_R2_BUCKET_NAME,
  DEFAULT_R2_FOLDER_PREFIX,
  buildR2ObjectKey,
  buildR2PublicUrl,
  buildSignedR2Headers,
  createPresignedR2PutUrl,
  deleteObjectFromR2,
  fetchObjectFromR2,
  findR2ObjectKeyByPrefix,
  getR2Config,
  isValidR2ObjectKey,
  resolveSafeR2Mime,
  sanitizeR2FolderPrefix,
} from './r2Storage.ts';

const SAMPLE_ENV: NodeJS.ProcessEnv = {
  R2_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
  R2_ACCESS_KEY_ID: 'testaccesskey123',
  R2_SECRET_ACCESS_KEY: 'testsecretkey456',
  R2_BUCKET_NAME: 'bitacorner-media',
  R2_FOLDER_PREFIX: 'uploads',
  R2_PUBLIC_BASE_URL: 'https://media.bitacorn.cfd',
};

test('getR2Config defaults to bitacorner-media bucket and uploads folder', () => {
  const unconfigured = getR2Config({});
  assert.equal(unconfigured.configured, false);
  assert.equal(unconfigured.bucketName, DEFAULT_R2_BUCKET_NAME);
  assert.equal(unconfigured.folderPrefix, DEFAULT_R2_FOLDER_PREFIX);
  assert.deepEqual(unconfigured.missing, [
    'R2_ACCOUNT_ID',
    'R2_ACCESS_KEY_ID',
    'R2_SECRET_ACCESS_KEY',
  ]);

  const configured = getR2Config(SAMPLE_ENV);
  assert.equal(configured.configured, true);
  assert.equal(configured.endpoint, 'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com');
  assert.equal(configured.publicBaseUrl, 'https://media.bitacorn.cfd');
});

test('sanitizeR2FolderPrefix and isValidR2ObjectKey block traversal and confine keys to uploads/', () => {
  assert.equal(sanitizeR2FolderPrefix('/uploads/'), 'uploads');
  assert.equal(sanitizeR2FolderPrefix('../etc/passwd'), 'uploads');
  assert.equal(sanitizeR2FolderPrefix('uploads/videos'), 'uploads/videos');

  const key = buildR2ObjectKey('uploads', '../../evil clip!.mp4', 'video/mp4');
  assert.equal(key, 'uploads/evil_clip.mp4');
  assert.equal(isValidR2ObjectKey(key, 'uploads'), true);
  assert.equal(isValidR2ObjectKey('other/video.mp4', 'uploads'), false);
  assert.equal(isValidR2ObjectKey('uploads/../secret.txt', 'uploads'), false);
  assert.equal(isValidR2ObjectKey('uploads\\bad.mp4', 'uploads'), false);
});

test('resolveSafeR2Mime allows media formats and blocks executable content', () => {
  assert.equal(resolveSafeR2Mime('video/mp4; codecs="avc1"'), 'video/mp4');
  assert.equal(resolveSafeR2Mime('image/webp'), 'image/webp');
  assert.equal(resolveSafeR2Mime('audio/mpeg'), 'audio/mpeg');
  assert.equal(resolveSafeR2Mime('text/html'), null);
  assert.equal(resolveSafeR2Mime('image/svg+xml'), null);
});

test('buildSignedR2Headers and createPresignedR2PutUrl generate valid AWS4-HMAC-SHA256 signatures', () => {
  const config = getR2Config(SAMPLE_ENV);
  const fixedDate = new Date('2026-12-20T12:00:00.000Z');

  const signed = buildSignedR2Headers({
    config,
    method: 'GET',
    objectKey: 'uploads/vid_12345678.mp4',
    extraHeaders: { range: 'bytes=0-1023' },
    now: fixedDate,
  });
  assert.equal(
    signed.url,
    'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com/bitacorner-media/uploads/vid_12345678.mp4'
  );
  assert.match(
    signed.headers['authorization'],
    /^AWS4-HMAC-SHA256 Credential=testaccesskey123\/20261220\/auto\/s3\/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=[a-f0-9]{64}$/
  );

  const presigned = createPresignedR2PutUrl({
    config,
    objectKey: 'uploads/vid_12345678.mp4',
    contentType: 'video/mp4',
    expiresSec: 600,
    now: fixedDate,
  });
  const parsed = new URL(presigned.uploadUrl);
  assert.equal(parsed.pathname, '/bitacorner-media/uploads/vid_12345678.mp4');
  assert.equal(parsed.searchParams.get('X-Amz-Algorithm'), 'AWS4-HMAC-SHA256');
  assert.equal(parsed.searchParams.get('X-Amz-Expires'), '600');
  assert.match(parsed.searchParams.get('X-Amz-Signature') || '', /^[a-f0-9]{64}$/);
  assert.equal(presigned.publicUrl, 'https://media.bitacorn.cfd/uploads/vid_12345678.mp4');
  assert.equal(
    buildR2PublicUrl(config, 'uploads/vid_12345678.mp4'),
    'https://media.bitacorn.cfd/uploads/vid_12345678.mp4'
  );
});

test('fetchObjectFromR2 passes Range header and deleteObjectFromR2 signs DELETE cleanly', async () => {
  const config = getR2Config(SAMPLE_ENV);
  const seen: Array<{ url: string; method: string; range?: string }> = [];
  const fakeFetch: typeof fetch = async (input, init) => {
    const hdrs = (init?.headers ?? {}) as Record<string, string>;
    seen.push({
      url: String(input),
      method: init?.method || 'GET',
      range: hdrs['range'],
    });
    if (init?.method === 'DELETE') return new Response(null, { status: 204 });
    return new Response('chunk', { status: 206, headers: { 'content-range': 'bytes 0-4/10' } });
  };

  const res = await fetchObjectFromR2({
    config,
    objectKey: 'uploads/vid_12345678.mp4',
    rangeHeader: 'bytes=0-4',
    fetchImpl: fakeFetch,
  });
  assert.equal(res?.status, 206);
  assert.equal(seen[0]?.range, 'bytes=0-4');

  const deleted = await deleteObjectFromR2({
    config,
    objectKey: 'uploads/vid_12345678.mp4',
    fetchImpl: fakeFetch,
  });
  assert.equal(deleted, true);
  assert.equal(seen[1]?.method, 'DELETE');
});

test('findR2ObjectKeyByPrefix locates legacy video keys under uploads/ and rejects outside paths', async () => {
  const config = getR2Config(SAMPLE_ENV);
  let capturedUrl = '';
  const xml = '<ListBucketResult><Contents><Key>uploads/vid_abc12345_my_video.mp4</Key></Contents></ListBucketResult>';
  const found = await findR2ObjectKeyByPrefix({
    config,
    prefix: 'uploads/vid_abc12345',
    fetchImpl: async (u) => {
      capturedUrl = String(u);
      return new Response(xml, { status: 200, headers: { 'content-type': 'application/xml' } });
    },
  });
  assert.equal(found, 'uploads/vid_abc12345_my_video.mp4');
  assert.match(capturedUrl, /list-type=2/);
  assert.match(capturedUrl, /prefix=uploads%2Fvid_abc12345/);

  const rejected = await findR2ObjectKeyByPrefix({
    config,
    prefix: 'other/vid_abc12345',
    fetchImpl: async () => {
      throw new Error('Should not fetch outside uploads/');
    },
  });
  assert.equal(rejected, null);
});
