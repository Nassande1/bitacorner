import { CHAT_MESSAGE_MAX } from './validation';

export type ChatWallpaperId = 'default' | 'mint' | 'paper' | 'dusk' | 'ocean';
export type ChatToneId = 'default' | 'chime' | 'pop' | 'pulse' | 'silent';
export type VoiceEffectId = 'normal' | 'fast' | 'chipmunk' | 'deep';

export interface QuotedMessageRef {
  senderUsername: string;
  text: string;
}

export interface ScheduledChatMessage {
  id: string;
  chatId: string;
  chatTitle: string;
  text: string;
  sendAtMs: number;
  createdAtMs: number;
}

export interface AutoReplyRule {
  enabled: boolean;
  message: string;
  scope: 'direct' | 'all';
  enabledAtMs: number;
}

export interface ChatToneSpec {
  id: ChatToneId;
  label: string;
  description: string;
  frequencies: number[];
  vibratePattern: number[];
}

export interface VoiceEffectSpec {
  id: VoiceEffectId;
  label: string;
  playbackRate: number;
  preservesPitch: boolean;
}

export const CHAT_REACTION_EMOJIS = ['👍', '❤️', '😂', '🔥', '🙏'] as const;

export const CHAT_WALLPAPERS: Array<{ id: ChatWallpaperId; label: string; swatch: string }> = [
  { id: 'default', label: 'Clean', swatch: '#ffffff' },
  { id: 'mint', label: 'Mint', swatch: '#eef7f3' },
  { id: 'paper', label: 'Paper', swatch: '#f7f4ec' },
  { id: 'ocean', label: 'Sky', swatch: '#eef4fb' },
  { id: 'dusk', label: 'Dusk', swatch: '#17231e' },
];

export const CHAT_TONES: ChatToneSpec[] = [
  {
    id: 'default',
    label: 'Soft Chime',
    description: 'Gentle double note',
    frequencies: [523.25, 659.25],
    vibratePattern: [80, 40, 80],
  },
  {
    id: 'chime',
    label: 'Bright Bell',
    description: 'Crisp high tone',
    frequencies: [783.99, 1046.5],
    vibratePattern: [120],
  },
  {
    id: 'pop',
    label: 'Quick Pop',
    description: 'Short single tap',
    frequencies: [440],
    vibratePattern: [50],
  },
  {
    id: 'pulse',
    label: 'Triple Pulse',
    description: '3 quick alerts',
    frequencies: [587.33, 587.33, 739.99],
    vibratePattern: [60, 40, 60, 40, 100],
  },
  {
    id: 'silent',
    label: 'Silent',
    description: 'No sound or vibration',
    frequencies: [],
    vibratePattern: [],
  },
];

export const VOICE_EFFECTS: VoiceEffectSpec[] = [
  { id: 'normal', label: '1×', playbackRate: 1.0, preservesPitch: true },
  { id: 'fast', label: '1.5×', playbackRate: 1.5, preservesPitch: true },
  { id: 'chipmunk', label: 'High', playbackRate: 1.45, preservesPitch: false },
  { id: 'deep', label: 'Deep', playbackRate: 0.78, preservesPitch: false },
];

export const DEFAULT_AUTO_REPLY_MESSAGE =
  'Thanks for your message. I am away right now and will reply soon.';

export function sanitizeQuoteSnippet(text: string, maxLen = 84): string {
  const singleLine = text.replace(/\s+/g, ' ').trim();
  if (!singleLine) return 'Attachment';
  if (singleLine.length <= maxLen) return singleLine;
  return `${singleLine.slice(0, maxLen - 1).trimEnd()}…`;
}

export function formatQuotedMessageText(reply: QuotedMessageRef, body: string): string {
  const safeSender = (reply.senderUsername || 'member').replace(/[\s:>\n\r]+/g, '').slice(0, 32) || 'member';
  const snippet = sanitizeQuoteSnippet(reply.text, 80);
  const header = `> @${safeSender}: ${snippet}\n`;
  const maxBody = Math.max(1, CHAT_MESSAGE_MAX - header.length);
  const cleanBody = body.trim().slice(0, maxBody);
  if (!cleanBody) return '';
  return `${header}${cleanBody}`;
}

export function parseQuotedMessageText(raw: string): {
  quote: { sender: string; snippet: string } | null;
  body: string;
} {
  const normalized = (raw || '').replace(/\r\n/g, '\n');
  const match = normalized.match(/^>\s*@([^:\n]+):\s*([^\n]+)\n([\s\S]*)$/);
  if (!match) {
    return { quote: null, body: normalized };
  }
  return {
    quote: {
      sender: match[1].trim(),
      snippet: match[2].trim(),
    },
    body: match[3].trim(),
  };
}

export function formatForwardedMessageText(fromName: string, raw: string): string {
  const cleanFrom = (fromName || 'member').replace(/[\r\n:]+/g, '').trim().slice(0, 40) || 'member';
  const header = `↪ Forwarded from ${cleanFrom}:\n`;
  const maxBody = Math.max(1, CHAT_MESSAGE_MAX - header.length);
  const cleanBody = (raw || '').trim().slice(0, maxBody);
  if (!cleanBody) return '';
  return `${header}${cleanBody}`;
}

export function parseForwardedMessageText(raw: string): {
  forwardedFrom: string | null;
  body: string;
} {
  const normalized = (raw || '').replace(/\r\n/g, '\n');
  const match = normalized.match(/^↪\s*Forwarded from\s+([^:\n]+):\n([\s\S]*)$/);
  if (!match) {
    return { forwardedFrom: null, body: normalized };
  }
  return {
    forwardedFrom: match[1].trim(),
    body: match[2].trim(),
  };
}

export function isValidVaultPin(pin: string): boolean {
  return /^\d{4,6}$/.test(pin.trim());
}

/**
 * Deterministic pure hash for local chat-vault PIN verification (no Node-only deps).
 */
export function hashVaultPin(pin: string, salt: string): string {
  const input = `bc-vault:${salt}:${pin.trim()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let round = 0; round < 64; round++) {
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i);
      h1 ^= c + round;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= (c << 3) ^ (h1 >>> 5) ^ round;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    h1 ^= h2 >>> 13;
    h2 ^= h1 >>> 15;
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function verifyVaultPin(pin: string, salt: string, expectedHash: string): boolean {
  if (!isValidVaultPin(pin) || !salt || !expectedHash) return false;
  return hashVaultPin(pin, salt) === expectedHash;
}

export function getDueScheduledMessages(
  queue: ScheduledChatMessage[],
  nowMs: number
): ScheduledChatMessage[] {
  return queue.filter((item) => item.sendAtMs <= nowMs).sort((a, b) => a.sendAtMs - b.sendAtMs);
}

export function getPendingScheduledMessages(
  queue: ScheduledChatMessage[],
  nowMs: number
): ScheduledChatMessage[] {
  return queue.filter((item) => item.sendAtMs > nowMs).sort((a, b) => a.sendAtMs - b.sendAtMs);
}

export function formatScheduleCountdown(sendAtMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.ceil((sendAtMs - nowMs) / 1000));
  if (diffSec === 0) return 'Sending now';
  if (diffSec < 60) return `In ${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  const remSec = diffSec % 60;
  if (mins < 60) return remSec > 0 ? `In ${mins}m ${remSec}s` : `In ${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMin = mins % 60;
  return remMin > 0 ? `In ${hours}h ${remMin}m` : `In ${hours}h`;
}

export function shouldTriggerAutoReply(
  rule: AutoReplyRule,
  input: {
    chatId: string;
    isGroup: boolean;
    latestIncomingId: string;
    latestIncomingMs: number;
    repliedMessageIds: ReadonlySet<string>;
    lastAutoReplyAtMsByChat: Record<string, number>;
    nowMs: number;
    isSelf: boolean;
    cooldownMs?: number;
  }
): boolean {
  if (!rule.enabled || !rule.message.trim()) return false;
  if (input.isSelf || !input.latestIncomingId) return false;
  if (rule.scope === 'direct' && input.isGroup) return false;
  if (input.latestIncomingMs <= 0 || input.latestIncomingMs < rule.enabledAtMs) return false;
  if (input.repliedMessageIds.has(input.latestIncomingId)) return false;
  const cooldownMs = input.cooldownMs ?? 60_000;
  const lastAt = input.lastAutoReplyAtMsByChat[input.chatId] ?? 0;
  if (lastAt > 0 && input.nowMs - lastAt < cooldownMs) return false;
  return true;
}

export function formatChatExportText(
  chatTitle: string,
  messages: Array<{
    senderUsername: string;
    text: string;
    createdLabel: string;
    hasImage?: boolean;
    hasAudio?: boolean;
    audioDurationSec?: number;
  }>
): string {
  const header = [
    `Bitacorner Chat Export: ${chatTitle}`,
    `Messages: ${messages.length}`,
    `----------------------------------------`,
  ];
  const lines = messages.map((m) => {
    const attachments: string[] = [];
    if (m.hasImage) attachments.push('[Photo]');
    if (m.hasAudio) {
      attachments.push(
        m.audioDurationSec ? `[Voice note ${m.audioDurationSec}s]` : '[Voice note]'
      );
    }
    const content = [m.text.trim(), ...attachments].filter(Boolean).join(' ');
    return `[${m.createdLabel}] @${m.senderUsername}: ${content || '(empty)'}`;
  });
  return [...header, ...lines].join('\n');
}

export function getVoiceEffectSpec(id: VoiceEffectId): VoiceEffectSpec {
  return VOICE_EFFECTS.find((e) => e.id === id) ?? VOICE_EFFECTS[0];
}

export function getChatToneSpec(id: ChatToneId): ChatToneSpec {
  return CHAT_TONES.find((t) => t.id === id) ?? CHAT_TONES[0];
}
