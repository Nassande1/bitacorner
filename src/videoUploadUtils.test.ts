import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_ADAPTIVE_CHUNK_BYTES,
  MAX_ADAPTIVE_CHUNK_BYTES,
  MIN_ADAPTIVE_CHUNK_BYTES,
  computeAdaptiveChunkSize,
  formatEtaShort,
  formatUploadSpeed,
  getCodecCompatibilityHint,
} from './videoUploadUtils.ts';

test('computeAdaptiveChunkSize scales up on fast links and down on slow links', () => {
  assert.equal(
    computeAdaptiveChunkSize(DEFAULT_ADAPTIVE_CHUNK_BYTES, 2_000_000, 1000),
    MAX_ADAPTIVE_CHUNK_BYTES
  );
  assert.equal(
    computeAdaptiveChunkSize(DEFAULT_ADAPTIVE_CHUNK_BYTES, 100_000, 1000),
    384 * 1024
  );
  assert.equal(
    computeAdaptiveChunkSize(MIN_ADAPTIVE_CHUNK_BYTES, 50_000, 1000),
    MIN_ADAPTIVE_CHUNK_BYTES
  );
});

test('formatUploadSpeed and formatEtaShort format readable creator progress strings', () => {
  assert.equal(formatUploadSpeed(1_572_864), '1.5 MB/s');
  assert.equal(formatUploadSpeed(409_600), '400 KB/s');
  assert.equal(formatEtaShort(10_000_000, 1_000_000), '10s left');
  assert.equal(formatEtaShort(125_000_000, 1_000_000), '2m 5s left');
  assert.equal(formatEtaShort(0, 1_000_000), '');
});

test('getCodecCompatibilityHint flags slower/less-portable video containers gently', () => {
  assert.ok(getCodecCompatibilityHint('clip.mkv', 'video/x-matroska').includes('MP4'));
  assert.ok(getCodecCompatibilityHint('iphone.mov', 'video/quicktime').includes('MOV'));
  assert.equal(getCodecCompatibilityHint('fast.mp4', 'video/mp4'), '');
});
