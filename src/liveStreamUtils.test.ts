import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLiveStreamJoinUrl,
  extractYouTubeVideoId,
  formatLiveElapsed,
  isValidLiveStreamHttpsUrl,
  parseLiveStreamSource,
  sortLiveStreams,
} from './liveStreamUtils.ts';

test('extractYouTubeVideoId parses watch, live, youtu.be, and embed HTTPS links safely', () => {
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtube.com/live/dQw4w9WgXcQ?feature=share'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeVideoId('http://youtu.be/dQw4w9WgXcQ'), null);
  assert.equal(extractYouTubeVideoId('javascript:alert(1)'), null);
  assert.equal(extractYouTubeVideoId('https://youtube.com/watch?v=short'), null);
});

test('parseLiveStreamSource classifies YouTube, Meet, Zoom, Twitch, MP4, and rejects non-HTTPS', () => {
  const yt = parseLiveStreamSource('https://www.youtube.com/live/dQw4w9WgXcQ');
  assert.equal(yt.kind, 'youtube');
  if (yt.kind === 'youtube') {
    assert.equal(yt.embedUrl, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0&rel=0');
  }

  assert.equal(parseLiveStreamSource('https://meet.google.com/abc-defg-hij').kind, 'meet');
  assert.equal(parseLiveStreamSource('https://us02web.zoom.us/j/123456789').kind, 'zoom');
  assert.equal(parseLiveStreamSource('https://www.twitch.tv/bitacorner').kind, 'twitch');
  assert.equal(parseLiveStreamSource('https://cdn.example.com/class.mp4').kind, 'video');
  assert.equal(parseLiveStreamSource('http://insecure.example.com/live.mp4').kind, 'none');
  assert.equal(isValidLiveStreamHttpsUrl(''), true);
  assert.equal(isValidLiveStreamHttpsUrl('javascript:void(0)'), false);
});

test('formatLiveElapsed and sortLiveStreams format timer and prioritize live rooms first', () => {
  assert.equal(formatLiveElapsed(65), '01:05');
  assert.equal(formatLiveElapsed(3661), '1:01:01');

  const sorted = sortLiveStreams([
    { id: 'e', status: 'ended', createdAt: { seconds: 500 } },
    { id: 's2', status: 'scheduled', startsAtIso: '2026-12-25T10:00:00Z' },
    { id: 's1', status: 'scheduled', startsAtIso: '2026-12-21T09:00:00Z' },
    { id: 'l1', status: 'live', createdAt: { seconds: 100 } },
    { id: 'l2', status: 'live', createdAt: { seconds: 300 } },
  ]);
  assert.deepEqual(sorted.map((x) => x.id), ['l2', 'l1', 's1', 's2', 'e']);
});

test('buildLiveStreamJoinUrl creates direct member join URLs safely', () => {
  assert.equal(
    buildLiveStreamJoinUrl('https://muyimbwad3gmail.com.bitacorn.cfd', 'room_123'),
    'https://muyimbwad3gmail.com.bitacorn.cfd/?live=room_123'
  );
  assert.equal(
    buildLiveStreamJoinUrl('http://localhost:3000', 'abc def'),
    'http://localhost:3000/?live=abc%20def'
  );
  assert.equal(
    buildLiveStreamJoinUrl('invalid-origin', 'room_9'),
    'https://bitacorn.cfd/?live=room_9'
  );
  assert.equal(
    buildLiveStreamJoinUrl('https://bitacorn.cfd', '  '),
    'https://bitacorn.cfd/?tab=Timeline'
  );
});

