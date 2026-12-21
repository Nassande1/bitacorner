import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveStreamJoinUrl,
  formatLiveElapsed,
  getStreamSourceDetails,
  parseLiveStreamSource,
  sortLiveStreams,
} from './liveStreamUtils';

test('parseLiveStreamSource recognizes Zoom, Google Meet, Jitsi, YouTube, Twitch, and direct MP4', () => {
  const zoom = parseLiveStreamSource('https://us02web.zoom.us/j/1234567890');
  assert.equal(zoom.kind, 'zoom');
  assert.equal(getStreamSourceDetails(zoom).ctaLabel, 'Join on Zoom');
  assert.equal(getStreamSourceDetails(zoom).isMeeting, true);

  const meet = parseLiveStreamSource('https://meet.google.com/abc-defg-hij');
  assert.equal(meet.kind, 'meet');
  assert.equal(getStreamSourceDetails(meet).ctaLabel, 'Join on Google Meet');

  const jitsi = parseLiveStreamSource('https://meet.jit.si/Bitacorner-abcde23456');
  assert.equal(jitsi.kind, 'jitsi');
  assert.equal(getStreamSourceDetails(jitsi).ctaLabel, 'Join on Jitsi Meet');
  assert.equal(getStreamSourceDetails(jitsi).isMeeting, true);

  const yt = parseLiveStreamSource('https://www.youtube.com/live/dQw4w9WgXcQ');
  assert.equal(yt.kind, 'youtube');
  if (yt.kind === 'youtube') {
    assert.equal(yt.embedUrl, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0&rel=0');
  }

  const twitch = parseLiveStreamSource('https://twitch.tv/bitacorner');
  assert.equal(twitch.kind, 'twitch');
  assert.equal(getStreamSourceDetails(twitch).ctaLabel, 'Watch on Twitch');

  const mp4 = parseLiveStreamSource('https://cdn.example.com/session.mp4');
  assert.equal(mp4.kind, 'video');

  assert.equal(parseLiveStreamSource('http://insecure.example.com').kind, 'none');
  assert.equal(parseLiveStreamSource('').kind, 'none');
});

test('formatLiveElapsed, sortLiveStreams, and buildLiveStreamJoinUrl behave cleanly', () => {
  assert.equal(formatLiveElapsed(65), '01:05');
  assert.equal(formatLiveElapsed(3661), '1:01:01');

  const sorted = sortLiveStreams([
    { status: 'ended', createdAt: { seconds: 100 } },
    { status: 'scheduled', startsAtIso: '2026-12-22T12:00:00Z' },
    { status: 'live', createdAt: { seconds: 50 } },
  ]);
  assert.deepEqual(
    sorted.map((s) => s.status),
    ['live', 'scheduled', 'ended']
  );

  assert.equal(
    buildLiveStreamJoinUrl('https://bitacorn.cfd/', 'stream 1'),
    'https://bitacorn.cfd/?live=stream%201'
  );
});
