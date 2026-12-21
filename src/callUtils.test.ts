import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCallPushUrl,
  canTransitionCallStatus,
  extractTimestampMs,
  formatCallDuration,
  getCallStatusLabel,
  isCallStale,
  isValidCallSdp,
  isValidIceCandidateJson,
} from './callUtils';

test('formatCallDuration formats seconds, minutes, and hours cleanly', () => {
  assert.equal(formatCallDuration(0), '00:00');
  assert.equal(formatCallDuration(-5), '00:00');
  assert.equal(formatCallDuration(9), '00:09');
  assert.equal(formatCallDuration(65), '01:05');
  assert.equal(formatCallDuration(3661), '1:01:01');
});

test('canTransitionCallStatus enforces strict caller and callee transitions', () => {
  assert.equal(canTransitionCallStatus('ringing', 'accepted', 'callee'), true);
  assert.equal(canTransitionCallStatus('ringing', 'declined', 'callee'), true);
  assert.equal(canTransitionCallStatus('ringing', 'accepted', 'caller'), false);
  assert.equal(canTransitionCallStatus('ringing', 'declined', 'caller'), false);
  assert.equal(canTransitionCallStatus('ringing', 'ended', 'caller'), true);
  assert.equal(canTransitionCallStatus('ringing', 'missed', 'caller'), true);
  assert.equal(canTransitionCallStatus('accepted', 'ended', 'caller'), true);
  assert.equal(canTransitionCallStatus('accepted', 'ended', 'callee'), true);
  assert.equal(canTransitionCallStatus('ended', 'accepted', 'callee'), false);
  assert.equal(canTransitionCallStatus('declined', 'ringing', 'caller'), false);
});

test('isCallStale ignores fresh rings and flags old unanswered calls', () => {
  const now = 1_700_000_000_000;
  assert.equal(isCallStale(now - 5_000, now), false);
  assert.equal(isCallStale(now - 40_000, now), false);
  assert.equal(isCallStale(now - 65_000, now), true);
  assert.equal(isCallStale(0, now), false);
});

test('extractTimestampMs supports numbers, seconds objects, and toMillis()', () => {
  assert.equal(extractTimestampMs(12345), 12345);
  assert.equal(extractTimestampMs({ seconds: 100 }), 100_000);
  assert.equal(extractTimestampMs({ toMillis: () => 456789 }), 456789);
  assert.equal(extractTimestampMs(null), 0);
});

test('isValidCallSdp and isValidIceCandidateJson validate serialized WebRTC payloads', () => {
  assert.equal(isValidCallSdp(JSON.stringify({ type: 'offer', sdp: 'v=0\r\no=- 1 2' })), true);
  assert.equal(isValidCallSdp(JSON.stringify({ type: 'answer', sdp: 'v=0\r\n' })), true);
  assert.equal(isValidCallSdp(JSON.stringify({ type: 'pranswer', sdp: 'v=0' })), false);
  assert.equal(isValidCallSdp('not-json'), false);
  assert.equal(isValidCallSdp(''), false);

  assert.equal(
    isValidIceCandidateJson(JSON.stringify({ candidate: 'candidate:1 1 UDP 2122252543 127.0.0.1 5000 typ host' })),
    true
  );
  assert.equal(isValidIceCandidateJson(JSON.stringify({ candidate: '' })), false);
  assert.equal(isValidIceCandidateJson('bad'), false);
});

test('buildCallPushUrl and getCallStatusLabel return crisp user-facing values', () => {
  assert.equal(buildCallPushUrl('call_abc', 'video'), '/?call=call_abc&mode=video');
  assert.equal(buildCallPushUrl('call 1', 'audio'), '/?call=call%201&mode=audio');
  assert.equal(getCallStatusLabel('ringing', true, 'audio'), 'Ringing…');
  assert.equal(getCallStatusLabel('ringing', false, 'audio'), 'Incoming voice call');
  assert.equal(getCallStatusLabel('ringing', false, 'video'), 'Incoming video call');
  assert.equal(getCallStatusLabel('accepted', true, 'video', 12, true), 'Connecting…');
  assert.equal(getCallStatusLabel('accepted', true, 'video', 12, false), '00:12');
  assert.equal(getCallStatusLabel('declined', true, 'audio'), 'Call declined');
  assert.equal(getCallStatusLabel('missed', true, 'audio'), 'No answer');
});
