import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildVideoRetryUrl,
  classifyVideoError,
  shouldPreserveVideoPlayback,
} from './videoPlayerUtils.ts';

test('shouldPreserveVideoPlayback protects buffering videos with readyState 0 or 1', () => {
  assert.equal(
    shouldPreserveVideoPlayback([
      { paused: false, ended: false, currentTime: 0, readyState: 0, engaged: false },
    ]),
    true
  );
  assert.equal(
    shouldPreserveVideoPlayback([
      { paused: false, ended: false, currentTime: 0, readyState: 1, engaged: false },
    ]),
    true
  );
});

test('shouldPreserveVideoPlayback protects paused videos that the user already engaged or started', () => {
  assert.equal(
    shouldPreserveVideoPlayback([
      { paused: true, ended: false, currentTime: 12.4, readyState: 4, engaged: false },
    ]),
    true
  );
  assert.equal(
    shouldPreserveVideoPlayback([
      { paused: true, ended: false, currentTime: 0, readyState: 0, engaged: true },
    ]),
    true
  );
});

test('shouldPreserveVideoPlayback allows refresh when video is untouched or ended', () => {
  assert.equal(
    shouldPreserveVideoPlayback([
      { paused: true, ended: false, currentTime: 0, readyState: 1, engaged: false },
    ]),
    false
  );
  assert.equal(
    shouldPreserveVideoPlayback([
      { paused: true, ended: true, currentTime: 45, readyState: 4, engaged: true },
    ]),
    false
  );
});

test('buildVideoRetryUrl preserves relative or absolute URLs cleanly', () => {
  assert.equal(
    buildVideoRetryUrl('/api/videos/vid_abc123/stream', 1),
    '/api/videos/vid_abc123/stream?_retry=1'
  );
  assert.equal(
    buildVideoRetryUrl('https://bitacorner.onrender.com/api/videos/vid_abc123/stream?_retry=1', 2),
    'https://bitacorner.onrender.com/api/videos/vid_abc123/stream?_retry=2'
  );
});

test('classifyVideoError distinguishes 404 expired files, Render cold starts, and codecs', () => {
  assert.equal(classifyVideoError({ httpStatus: 404, exists: false }).kind, 'expired');
  assert.equal(classifyVideoError({ httpStatus: 503 }).kind, 'waking');
  assert.equal(classifyVideoError({ mediaErrorCode: 4, exists: true }).kind, 'codec');
  assert.equal(classifyVideoError({ mediaErrorCode: 2 }).kind, 'waking');
});
