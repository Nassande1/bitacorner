import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInstantMeetingUrl,
  buildMeetingShareText,
  createInstantMeeting,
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
  assert.equal(slugifyMeetingTitle('A very long community planning call for Kampala makers'), 'a-very-long-community-pl');
});

test('buildInstantMeetingUrl builds clean Jitsi URLs with or without title', () => {
  const plain = buildInstantMeetingUrl('abcde23456');
  assert.equal(plain, 'https://meet.jit.si/Bitacorner-abcde23456');
  assert.equal(isValidInstantMeetingUrl(plain), true);

  const titled = buildInstantMeetingUrl('abcde23456', 'Family Meeting');
  assert.equal(titled, 'https://meet.jit.si/Bitacorner-family-meeting-abcde23456');
  assert.equal(isValidInstantMeetingUrl(titled), true);

  assert.throws(() => buildInstantMeetingUrl('../bad!'));
});

test('isValidInstantMeetingUrl rejects unsafe protocols, hosts, and extra params', () => {
  assert.equal(isValidInstantMeetingUrl('javascript:alert(1)'), false);
  assert.equal(isValidInstantMeetingUrl('http://meet.jit.si/Bitacorner-abcde23456'), false);
  assert.equal(isValidInstantMeetingUrl('https://evil.example/Bitacorner-abcde23456'), false);
  assert.equal(isValidInstantMeetingUrl('https://meet.jit.si/Bitacorner-abcde23456?x=1'), false);
  assert.equal(isValidInstantMeetingUrl('https://meet.jit.si/Other-abcde23456'), false);
  assert.equal(isValidInstantMeetingUrl('https://meet.jit.si/Bitacorner-short'), false);
});

test('buildMeetingShareText and createInstantMeeting format cleanly', () => {
  const meeting = createInstantMeeting('  Friday Sync  ', 'k7m9p2q4r6');
  assert.equal(meeting.title, 'Friday Sync');
  assert.equal(meeting.url, 'https://meet.jit.si/Bitacorner-friday-sync-k7m9p2q4r6');
  assert.equal(
    meeting.shareText,
    'Join "Friday Sync" on Bitacorner (no sign-in needed): https://meet.jit.si/Bitacorner-friday-sync-k7m9p2q4r6'
  );
  assert.equal(
    buildMeetingShareText('https://meet.jit.si/Bitacorner-k7m9p2q4r6'),
    'Join my Bitacorner meeting (no sign-in needed): https://meet.jit.si/Bitacorner-k7m9p2q4r6'
  );
});
