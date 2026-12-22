import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveStreamJoinUrl,
  formatLiveElapsed,
  getStreamSourceDetails,
  isExternalMeetingOrStreamHost,
  isValidLiveStreamHttpsUrl,
  parseLiveStreamSource,
  sortLiveStreams,
} from './liveStreamUtils';

test('liveStreamUtils accepts only Bitacorner native meeting rooms and rejects external links', () => {
  const nativeRoom = parseLiveStreamSource('https://bitacorn.cfd/?meet=team-abcde23456');
  assert.equal(nativeRoom.kind, 'bitacorner');
  assert.equal(nativeRoom.roomId, 'team-abcde23456');
  assert.equal(getStreamSourceDetails(nativeRoom).ctaLabel, 'Join Video Room');
  assert.equal(getStreamSourceDetails(nativeRoom).isMeeting, true);
  assert.equal(isValidLiveStreamHttpsUrl('https://bitacorn.cfd/?meet=team-abcde23456'), true);

  const localRoom = parseLiveStreamSource('http://localhost:3000/?meet=team-abcde23456');
  assert.equal(localRoom.kind, 'bitacorner');
  assert.equal(isValidLiveStreamHttpsUrl('http://localhost:3000/?meet=team-abcde23456'), true);

  const rejectedUrls = [
    'https://us02web.zoom.us/j/1234567890',
    'https://zoom.us/j/9999999999?meet=team-abcde23456',
    'https://meet.google.com/abc-defg-hij',
    'https://meet.jit.si/Bitacorner-abcde23456',
    'https://teams.microsoft.com/l/meetup-join/12345',
    'https://twitch.tv/bitacorner',
    'https://www.youtube.com/live/dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ',
    'https://cdn.example.com/session.mp4',
    'https://example.com/room',
    'http://insecure.example.com/?meet=team-abcde23456',
  ];

  for (const url of rejectedUrls) {
    assert.equal(isValidLiveStreamHttpsUrl(url), false, `Expected rejected: ${url}`);
    assert.equal(parseLiveStreamSource(url).kind, 'none', `Expected kind none: ${url}`);
  }

  assert.equal(isExternalMeetingOrStreamHost('us02web.zoom.us'), true);
  assert.equal(isExternalMeetingOrStreamHost('meet.google.com'), true);
  assert.equal(isExternalMeetingOrStreamHost('meet.jit.si'), true);
  assert.equal(isExternalMeetingOrStreamHost('twitch.tv'), true);
  assert.equal(isExternalMeetingOrStreamHost('bitacorn.cfd'), false);

  // Empty URL is allowed for chat/Q&A rooms created before attaching a Bitacorner video room
  assert.equal(isValidLiveStreamHttpsUrl(''), true);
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
