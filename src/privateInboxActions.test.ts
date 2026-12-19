import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatChatExportText,
  formatForwardedMessageText,
  formatQuotedMessageText,
  formatScheduleCountdown,
  getDueScheduledMessages,
  getPendingScheduledMessages,
  hashVaultPin,
  isValidVaultPin,
  parseForwardedMessageText,
  parseQuotedMessageText,
  shouldTriggerAutoReply,
  verifyVaultPin,
} from './privateInboxActions';

test('quote reply codec formats and parses replies cleanly', () => {
  const encoded = formatQuotedMessageText(
    { senderUsername: 'sarah_k', text: 'Are we meeting at Acacia Mall at 4pm?' },
    'Yes, I will be there!'
  );
  const parsed = parseQuotedMessageText(encoded);
  assert.deepEqual(parsed.quote, {
    sender: 'sarah_k',
    snippet: 'Are we meeting at Acacia Mall at 4pm?',
  });
  assert.equal(parsed.body, 'Yes, I will be there!');
});

test('forward codec formats and parses forwarded messages', () => {
  const encoded = formatForwardedMessageText('david', 'Check out the new meetup schedule.');
  const parsed = parseForwardedMessageText(encoded);
  assert.equal(parsed.forwardedFrom, 'david');
  assert.equal(parsed.body, 'Check out the new meetup schedule.');
});

test('vault PIN validation and salted hash verification work reliably', () => {
  assert.equal(isValidVaultPin('1234'), true);
  assert.equal(isValidVaultPin('987654'), true);
  assert.equal(isValidVaultPin('12'), false);
  assert.equal(isValidVaultPin('abcd'), false);

  const hash = hashVaultPin('4580', 'user-salt-1');
  assert.equal(verifyVaultPin('4580', 'user-salt-1', hash), true);
  assert.equal(verifyVaultPin('4581', 'user-salt-1', hash), false);
  assert.equal(verifyVaultPin('4580', 'user-salt-2', hash), false);
});

test('scheduled queue splits due and pending messages and formats countdowns', () => {
  const now = 1_000_000;
  const queue = [
    { id: 'a', chatId: 'c1', chatTitle: 'A', text: 'later', sendAtMs: now + 90_000, createdAtMs: now - 1000 },
    { id: 'b', chatId: 'c1', chatTitle: 'A', text: 'now', sendAtMs: now - 500, createdAtMs: now - 5000 },
    { id: 'c', chatId: 'c2', chatTitle: 'B', text: 'earlier', sendAtMs: now - 2000, createdAtMs: now - 6000 },
  ];
  assert.deepEqual(
    getDueScheduledMessages(queue, now).map((i) => i.id),
    ['c', 'b']
  );
  assert.deepEqual(
    getPendingScheduledMessages(queue, now).map((i) => i.id),
    ['a']
  );
  assert.equal(formatScheduleCountdown(now + 45_000, now), 'In 45s');
  assert.equal(formatScheduleCountdown(now + 125_000, now), 'In 2m 5s');
  assert.equal(formatScheduleCountdown(now + 3_900_000, now), 'In 1h 5m');
});

test('auto-reply triggers only for fresh eligible messages outside cooldown', () => {
  const rule = {
    enabled: true,
    message: 'Busy right now',
    scope: 'direct' as const,
    enabledAtMs: 10_000,
  };
  assert.equal(
    shouldTriggerAutoReply(rule, {
      chatId: 'c1',
      isGroup: false,
      latestIncomingId: 'm1',
      latestIncomingMs: 12_000,
      repliedMessageIds: new Set(),
      lastAutoReplyAtMsByChat: {},
      nowMs: 12_500,
      isSelf: false,
    }),
    true
  );
  assert.equal(
    shouldTriggerAutoReply(rule, {
      chatId: 'c1',
      isGroup: true,
      latestIncomingId: 'm2',
      latestIncomingMs: 12_000,
      repliedMessageIds: new Set(),
      lastAutoReplyAtMsByChat: {},
      nowMs: 12_500,
      isSelf: false,
    }),
    false
  );
  assert.equal(
    shouldTriggerAutoReply(rule, {
      chatId: 'c1',
      isGroup: false,
      latestIncomingId: 'm3',
      latestIncomingMs: 9_000,
      repliedMessageIds: new Set(),
      lastAutoReplyAtMsByChat: {},
      nowMs: 12_500,
      isSelf: false,
    }),
    false
  );
  assert.equal(
    shouldTriggerAutoReply(rule, {
      chatId: 'c1',
      isGroup: false,
      latestIncomingId: 'm4',
      latestIncomingMs: 15_000,
      repliedMessageIds: new Set(),
      lastAutoReplyAtMsByChat: { c1: 12_000 },
      nowMs: 25_000,
      isSelf: false,
    }),
    false
  );
});

test('chat export text includes header, timestamps, text, and attachments', () => {
  const out = formatChatExportText('Design Team', [
    { senderUsername: 'alice', text: 'Hello!', createdLabel: '10:02 AM' },
    {
      senderUsername: 'bob',
      text: '',
      createdLabel: '10:03 AM',
      hasImage: true,
      hasAudio: true,
      audioDurationSec: 12,
    },
  ]);
  assert.match(out, /Bitacorner Chat Export: Design Team/);
  assert.match(out, /\[10:02 AM\] @alice: Hello!/);
  assert.match(out, /\[10:03 AM\] @bob: \[Photo\] \[Voice note 12s\]/);
});
