export interface SuggestionProfileInput {
  uid: string;
  name: string;
  username: string;
  bio: string;
  category: string;
  availableToTalk: boolean;
  updatedAtSeconds?: number;
}

export interface ChatSuggestionItem {
  id: string;
  label: string;
  kind: 'text' | 'mention' | 'sticker' | 'action';
  text?: string;
  action?: 'place' | 'voice' | 'meet';
}

export interface SuggestedPersonMatch<T extends SuggestionProfileInput> {
  profile: T;
  reason: string;
  score: number;
}

export interface SearchSuggestionItem {
  id: string;
  kind: 'person' | 'category' | 'query';
  title: string;
  subtitle: string;
  value: string;
}

const PHRASE_COMPLETIONS: Array<{ triggers: string[]; text: string; label?: string }> = [
  { triggers: ['on m', 'omw', 'coming', 'way'], text: 'On my way now!', label: 'On my way now!' },
  { triggers: ['oli', 'oty', 'gyeb', 'how a'], text: 'Oli otya? Doing well over here!', label: 'Oli otya?' },
  { triggers: ['web', 'tha', 'tx', 'apprec'], text: 'Webale nnyo, appreciate it!', label: 'Webale nnyo!' },
  { triggers: ['whe', 'loc', 'plac', 'map', 'wa'], text: 'Where should we meet?', label: 'Where should we meet?' },
  { triggers: ['when', 'time', 'saaw', 'free'], text: 'What time works best for you?', label: 'What time works?' },
  { triggers: ['how m', 'pric', 'cost', 'ssent'], text: 'How much does it cost?', label: 'How much?' },
  { triggers: ['ok', 'sou', 'goo', 'alr', 'sure'], text: 'Sounds good, let’s do that!', label: 'Sounds good!' },
  { triggers: ['cal', 'mee', 'talk', 'zoo'], text: 'Can we jump on a quick Meet?', label: 'Quick Meet?' },
  { triggers: ['sen', 'sha', 'voi', 'pho'], text: 'Sending it to you right now.', label: 'Sending now' },
  { triggers: ['wait', 'min', 'sec', 'hol'], text: 'Give me a few minutes, checking now.', label: 'Few minutes' },
  { triggers: ['sor', 'my b', 'lat'], text: 'Sorry for the delay, back now!', label: 'Sorry for delay' },
  { triggers: ['yes', 'yeh', 'yep', 'def'], text: 'Yes, that works for me.', label: 'Yes, works' },
  { triggers: ['no ', 'can', 'bus', 'not'], text: 'Not available right now, let’s reschedule.', label: 'Reschedule' },
];

function tokenizeKeywords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3)
  );
}

export function buildChatSuggestions(params: {
  draftText: string;
  latestIncomingText: string;
  isGroup: boolean;
  participants: SuggestionProfileInput[];
  selfUid?: string;
}): ChatSuggestionItem[] {
  const { draftText, latestIncomingText, isGroup, participants, selfUid } = params;

  // 1. Live @mention autocomplete when typing @...
  const mentionMatch = draftText.match(/(?:^|\s)@([a-zA-Z0-9_.-]{0,24})$/);
  if (mentionMatch) {
    const partial = mentionMatch[1].toLowerCase();
    const candidates = participants
      .filter((p) => p.uid !== selfUid)
      .filter(
        (p) =>
          !partial ||
          p.username.toLowerCase().includes(partial) ||
          p.name.toLowerCase().includes(partial)
      )
      .slice(0, 5);
    if (candidates.length) {
      return candidates.map((p) => ({
        id: `mention-${p.uid}`,
        kind: 'mention',
        label: `@${p.username}`,
        text: `@${p.username} `,
      }));
    }
  }

  const trimmedDraft = draftText.trim().toLowerCase();

  // 2. Predictive typing suggestions when the user has typed at least 2 characters
  if (trimmedDraft.length >= 2) {
    const matches: ChatSuggestionItem[] = [];
    for (const item of PHRASE_COMPLETIONS) {
      const hit =
        item.triggers.some((tr) => trimmedDraft.startsWith(tr) || trimmedDraft.endsWith(tr)) ||
        item.text.toLowerCase().startsWith(trimmedDraft);
      if (hit && item.text.toLowerCase() !== trimmedDraft) {
        matches.push({
          id: `phrase-${item.text}`,
          kind: 'text',
          label: item.label || item.text,
          text: item.text,
        });
      }
      if (matches.length >= 4) break;
    }

    if (/(place|gps|map|loc|where|address)/.test(trimmedDraft)) {
      matches.push({
        id: 'act-place',
        kind: 'action',
        label: 'Share GPS Place',
        action: 'place',
      });
    } else if (/(meet|call|video|zoom)/.test(trimmedDraft)) {
      matches.push({
        id: 'act-meet',
        kind: 'action',
        label: 'Create Meet',
        action: 'meet',
      });
    } else if (/(voice|audio|rec|speak)/.test(trimmedDraft)) {
      matches.push({
        id: 'act-voice',
        kind: 'action',
        label: 'Record Voice',
        action: 'voice',
      });
    }

    if (matches.length) return matches.slice(0, 4);
  }

  // 3. Context-aware smart replies based on latest incoming message
  const incoming = latestIncomingText.trim().toLowerCase();
  if (!incoming) {
    return isGroup
      ? [
          { id: 's-hi-all', kind: 'text', label: 'Hello everyone!', text: 'Hello everyone!' },
          { id: 's-avail', kind: 'text', label: 'Who is available?', text: 'Who is available today?' },
          { id: 's-place', kind: 'action', label: 'Share GPS Place', action: 'place' },
          { id: 's-voice', kind: 'action', label: 'Record Voice', action: 'voice' },
        ]
      : [
          { id: 's-hey', kind: 'text', label: 'Hey! Oli otya?', text: 'Hey! Oli otya?' },
          { id: 's-talk', kind: 'text', label: 'Free to talk?', text: 'Are you free to talk today?' },
          { id: 's-place', kind: 'action', label: 'Share GPS Place', action: 'place' },
          { id: 's-sticker-wave', kind: 'sticker', label: '👋 Wave', text: '[Sticker]Wave' },
        ];
  }

  if (/(where|location|place|map|meet|address|direction|\bwa\b|spot)/.test(incoming)) {
    return [
      { id: 'r-omw', kind: 'text', label: 'On my way!', text: 'On my way now!' },
      { id: 'r-gps', kind: 'action', label: 'Share GPS Place', action: 'place' },
      { id: 'r-send-loc', kind: 'text', label: 'Send me the pin', text: 'Please share the location pin here.' },
      { id: 'r-5min', kind: 'text', label: '5 mins away', text: 'I am about 5 minutes away.' },
    ];
  }

  if (/(when|what time|today|tomorrow|schedule|free|available|saawa|dduka)/.test(incoming)) {
    return [
      { id: 'r-free-today', kind: 'text', label: 'Free today', text: 'I am available today — what time works?' },
      { id: 'r-later', kind: 'text', label: 'Later works', text: 'Later today works great for me.' },
      { id: 'r-meet', kind: 'action', label: 'Create Meet', action: 'meet' },
      { id: 'r-confirm', kind: 'text', label: 'Works for me', text: 'That time works for me 👍' },
    ];
  }

  if (/(price|how much|cost|pay|quote|amount|ssente|fee|rate)/.test(incoming)) {
    return [
      { id: 'r-share-quote', kind: 'text', label: 'Let me confirm', text: 'Let me confirm the exact price and reply shortly.' },
      { id: 'r-fair', kind: 'text', label: 'Sounds fair', text: 'Sounds fair, let’s go ahead.' },
      { id: 'r-details', kind: 'text', label: 'Send details', text: 'Please share full details here.' },
      { id: 'r-deal', kind: 'sticker', label: '🤝 Deal', text: '[Sticker]Deal' },
    ];
  }

  if (/(thank|thanks|webale|appreciate|grateful|nyo)/.test(incoming)) {
    return [
      { id: 'r-welcome', kind: 'text', label: 'You’re welcome!', text: 'You’re welcome!' },
      { id: 'r-anytime', kind: 'text', label: 'Anytime!', text: 'Anytime, happy to help.' },
      { id: 'r-thanks-st', kind: 'sticker', label: '🙏 Thanks', text: '[Sticker]Thanks' },
      { id: 'r-thumb-st', kind: 'sticker', label: '👍 Ok', text: '[Sticker]Ok' },
    ];
  }

  if (/(hello|\bhi\b|\bhey\b|oli otya|gyebale|mambo|good morning|good evening)/.test(incoming)) {
    return [
      { id: 'r-hi-back', kind: 'text', label: 'Doing great!', text: 'Hey! Doing great, how are you?' },
      { id: 'r-oli', kind: 'text', label: 'Gyendi bulungi!', text: 'Gyendi bulungi! What’s the update?' },
      { id: 'r-voice', kind: 'action', label: 'Reply by Voice', action: 'voice' },
      { id: 'r-wave', kind: 'sticker', label: '👋 Wave', text: '[Sticker]Wave' },
    ];
  }

  if (incoming.includes('?')) {
    return [
      { id: 'r-yes', kind: 'text', label: 'Yes, definitely', text: 'Yes, definitely!' },
      { id: 'r-checking', kind: 'text', label: 'Checking now', text: 'Give me a moment to check.' },
      { id: 'r-voice-q', kind: 'action', label: 'Explain by Voice', action: 'voice' },
      { id: 'r-no', kind: 'text', label: 'Let’s try later', text: 'Not right now, let’s do it a bit later.' },
    ];
  }

  return [
    { id: 'r-got-it', kind: 'text', label: 'Got it 👍', text: 'Got it 👍' },
    { id: 'r-sounds-good', kind: 'text', label: 'Sounds good!', text: 'Sounds good, let’s keep in touch.' },
    { id: 'r-voice-def', kind: 'action', label: 'Record Voice', action: 'voice' },
    { id: 'r-fire', kind: 'sticker', label: '🔥 Fire', text: '[Sticker]Fire' },
  ];
}

export function buildSuggestedPeople<T extends SuggestionProfileInput>(params: {
  self: SuggestionProfileInput | null;
  candidates: T[];
  followingUids: Set<string>;
  blockedUids: Set<string>;
  limit?: number;
}): Array<SuggestedPersonMatch<T>> {
  const { self, candidates, followingUids, blockedUids, limit = 6 } = params;
  const selfKeywords = self ? tokenizeKeywords(`${self.bio} ${self.category}`) : new Set<string>();
  const myCategory = self?.category?.trim() || '';

  const scored: Array<SuggestedPersonMatch<T>> = [];

  for (const person of candidates) {
    if (!person.uid || person.uid === self?.uid) continue;
    if (followingUids.has(person.uid) || blockedUids.has(person.uid)) continue;

    let score = 0;
    const reasons: string[] = [];

    if (myCategory && person.category === myCategory) {
      score += 40;
      reasons.push(`Same field (${myCategory})`);
    }
    if (person.availableToTalk) {
      score += 25;
      reasons.push('Available now');
    }

    const personKeywords = tokenizeKeywords(`${person.bio} ${person.category}`);
    let sharedWords = 0;
    for (const kw of personKeywords) {
      if (selfKeywords.has(kw)) sharedWords += 1;
    }
    if (sharedWords > 0) {
      score += Math.min(20, sharedWords * 7);
      if (!reasons.length) reasons.push('Shared interests');
    }

    if (person.bio.trim().length >= 16) score += 8;
    if (person.updatedAtSeconds) {
      score += Math.min(12, Math.floor(person.updatedAtSeconds / 1e8));
    }
    if (!reasons.length) {
      reasons.push(person.category ? `Active in ${person.category}` : 'New on Bitacorner');
    }

    scored.push({
      profile: person,
      reason: reasons.slice(0, 2).join(' · '),
      score,
    });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function buildSearchSuggestions(params: {
  query: string;
  profiles: SuggestionProfileInput[];
  categories: string[];
  blockedUids: Set<string>;
  recentTopics?: string[];
  limit?: number;
}): SearchSuggestionItem[] {
  const q = params.query.trim().toLowerCase();
  if (!q) return [];
  const limit = params.limit ?? 6;
  const items: SearchSuggestionItem[] = [];

  // Matching members first
  for (const p of params.profiles) {
    if (params.blockedUids.has(p.uid)) continue;
    const hay = `${p.name} ${p.username} ${p.category} ${p.bio}`.toLowerCase();
    if (hay.includes(q)) {
      items.push({
        id: `person-${p.uid}`,
        kind: 'person',
        title: p.name || p.username,
        subtitle: `@${p.username}${p.category ? ` · ${p.category}` : ''}`,
        value: p.uid,
      });
    }
    if (items.length >= 4) break;
  }

  // Matching categories
  for (const cat of params.categories) {
    if (cat === 'Following Activity') continue;
    if (cat.toLowerCase().includes(q)) {
      items.push({
        id: `cat-${cat}`,
        kind: 'category',
        title: cat,
        subtitle: 'Browse category',
        value: cat,
      });
    }
    if (items.length >= limit) break;
  }

  // Matching post/chat topics
  for (const topic of params.recentTopics ?? []) {
    const clean = topic.trim();
    if (!clean) continue;
    if (clean.toLowerCase().includes(q) && !items.some((x) => x.title.toLowerCase() === clean.toLowerCase())) {
      items.push({
        id: `topic-${clean.slice(0, 24)}`,
        kind: 'query',
        title: clean,
        subtitle: 'Search topic',
        value: clean,
      });
    }
    if (items.length >= limit) break;
  }

  return items.slice(0, limit);
}
