import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildChatSuggestions,
  buildSearchSuggestions,
  buildSuggestedPeople,
  type SuggestionProfileInput,
} from './suggestions.ts';

const alice: SuggestionProfileInput = {
  uid: 'u1',
  name: 'Alice Namukasa',
  username: 'alice_dev',
  bio: 'Fullstack TypeScript engineer in Kampala',
  category: 'Tech',
  availableToTalk: true,
  updatedAtSeconds: 1_750_000_000,
};

const bob: SuggestionProfileInput = {
  uid: 'u2',
  name: 'Bob Kato',
  username: 'bob_music',
  bio: 'Audio producer & live events',
  category: 'Music',
  availableToTalk: false,
  updatedAtSeconds: 1_740_000_000,
};

const carol: SuggestionProfileInput = {
  uid: 'u3',
  name: 'Carol Nabirye',
  username: 'carol_ts',
  bio: 'TypeScript & mobile developer',
  category: 'Tech',
  availableToTalk: true,
  updatedAtSeconds: 1_760_000_000,
};

test('buildChatSuggestions suggests location reply and GPS action on meetup questions', () => {
  const res = buildChatSuggestions({
    draftText: '',
    latestIncomingText: 'Where should we meet today?',
    isGroup: false,
    participants: [alice, bob],
    selfUid: 'u1',
  });
  assert.ok(res.some((r) => r.kind === 'action' && r.action === 'place'));
  assert.ok(res.some((r) => r.kind === 'text' && r.text?.includes('way')));
});

test('buildChatSuggestions autocompletes @mentions inside draft text', () => {
  const res = buildChatSuggestions({
    draftText: 'Hey @bo',
    latestIncomingText: 'Hello',
    isGroup: true,
    participants: [alice, bob, carol],
    selfUid: 'u1',
  });
  assert.equal(res[0]?.kind, 'mention');
  assert.equal(res[0]?.label, '@bob_music');
});

test('buildChatSuggestions predicts full phrases as user types partial text', () => {
  const res = buildChatSuggestions({
    draftText: 'web',
    latestIncomingText: '',
    isGroup: false,
    participants: [alice, bob],
    selfUid: 'u1',
  });
  assert.ok(res.some((r) => r.text?.toLowerCase().includes('webale')));
});

test('buildSuggestedPeople prioritizes same category and available members not yet followed', () => {
  const ranked = buildSuggestedPeople({
    self: alice,
    candidates: [alice, bob, carol],
    followingUids: new Set(),
    blockedUids: new Set(),
  });
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0]?.profile.uid, 'u3');
  assert.ok(ranked[0]?.reason.includes('Tech'));
});

test('buildSearchSuggestions returns matching people and categories', () => {
  const items = buildSearchSuggestions({
    query: 'tech',
    profiles: [alice, bob, carol],
    categories: ['Tech', 'Music', 'Business'],
    blockedUids: new Set(),
  });
  assert.ok(items.some((i) => i.kind === 'person' && i.value === 'u1'));
  assert.ok(items.some((i) => i.kind === 'category' && i.value === 'Tech'));
});
