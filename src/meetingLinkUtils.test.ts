import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInstantMeetingUrl,
  buildMeetingShareText,
  createInstantMeeting,
  extractMeetingRoomId,
  extractMeetingTitleFromUrl,
  generateMeetingRoomId,
  isValidInstantMeetingUrl,
  slugifyMeetingTitle,
} from './meetingLinkUtils';

test('generateMeetingRoomId produces safe, unique alphanumeric codes', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const id = generateMeetingRoomId();
    assert.match(id, /^[a-z0-9]{10}$/);
    seen.add(id);
  }
  assert.equal(seen.size, 40);
});

test('slugifyMeetingTitle strips unsafe characters and trims length', () => {
  assert.equal(slugifyMeetingTitle('  Team Standup! #2  '), 'team-standup-2');
  assert.equal(slugifyMeetingTitle('***///'), '');
  assert.equal(slugifyMeetingTitle('A very long community planning call for Kampala makers'), 'a-very-long-communit');
});

test('buildInstantMeetingUrl generates native Bitacorner meeting links', () => {
  const plain = buildInstantMeetingUrl('abcde23456', '', 'https://bitacorn.cfd');
  assert.equal(plain, 'https://bitacorn.cfd/?meet=abcde23456');
  assert.equal(isValidInstantMeetingUrl(plain), true);
  assert.equal(extractMeetingRoomId(plain), 'abcde23456');

  const titled = buildInstantMeetingUrl('family-abcde23456', 'Family Call', 'https://bitacorn.cfd');
  assert.equal(titled, 'https://bitacorn.cfd/?meet=family-abcde23456&title=Family%20Call');
  assert.equal(extractMeetingTitleFromUrl(titled), 'Family Call');

  const local = buildInstantMeetingUrl('abcde23456', '', 'http://localhost:3000');
  assert.equal(isValidInstantMeetingUrl(local), true);

  assert.throws(() => buildInstantMeetingUrl('../bad!'));
});

test('isValidInstantMeetingUrl rejects unsafe protocols and missing room IDs', () => {
  assert.equal(isValidInstantMeetingUrl('javascript:alert(1)'), false);
  assert.equal(isValidInstantMeetingUrl('http://evil.example/?meet=abcde23456'), false);
  assert.equal(isValidInstantMeetingUrl('https://bitacorn.cfd/?meet=short'), false);
  assert.equal(isValidInstantMeetingUrl('https://bitacorn.cfd/'), false);
});

test('buildMeetingShareText and createInstantMeeting format cleanly', () => {
  const meeting = createInstantMeeting('  Friday Sync  ', 'k7m9p2q4r6', 'https://bitacorn.cfd');
  assert.equal(meeting.title, 'Friday Sync');
  assert.equal(meeting.url, 'https://bitacorn.cfd/?meet=k7m9p2q4r6&title=Friday%20Sync');
  assert.equal(
    meeting.shareText,
    'Join "Friday Sync" inside Bitacorner (no sign-in needed): https://bitacorn.cfd/?meet=k7m9p2q4r6&title=Friday%20Sync'
  );
  assert.equal(
    buildMeetingShareText('https://bitacorn.cfd/?meet=k7m9p2q4r6'),
    'Join my Bitacorner meeting (no sign-in needed): https://bitacorn.cfd/?meet=k7m9p2q4r6'
  );
});
