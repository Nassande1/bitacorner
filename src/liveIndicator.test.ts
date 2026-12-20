import assert from 'node:assert/strict';
import test from 'node:test';
import { deriveLiveIndicatorView } from './liveIndicator.ts';

test('deriveLiveIndicatorView renders Live with active count when signed in and online', () => {
  const view = deriveLiveIndicatorView({
    connectionState: 'live',
    activeMembersCount: 3,
    isSignedIn: true,
  });
  assert.equal(view.state, 'live');
  assert.equal(view.shortLabel, 'Live');
  assert.equal(view.label, 'Live · 3 active');
  assert.match(view.toastMessage, /3 active members/);
});

test('deriveLiveIndicatorView omits active count when signed out or zero', () => {
  const signedOut = deriveLiveIndicatorView({
    connectionState: 'live',
    activeMembersCount: 5,
    isSignedIn: false,
  });
  assert.equal(signedOut.label, 'Live');
  assert.doesNotMatch(signedOut.toastMessage, /5 active/);

  const single = deriveLiveIndicatorView({
    connectionState: 'live',
    activeMembersCount: 1,
    isSignedIn: true,
  });
  assert.equal(single.label, 'Live · 1 active');
  assert.match(single.toastMessage, /1 active member\)/);
});

test('deriveLiveIndicatorView reports offline, checking, and reconnecting states cleanly', () => {
  const offline = deriveLiveIndicatorView({
    connectionState: 'offline',
    activeMembersCount: 4,
    isSignedIn: true,
  });
  assert.equal(offline.label, 'Offline');

  const checking = deriveLiveIndicatorView({
    connectionState: 'checking',
    activeMembersCount: 0,
    isSignedIn: false,
  });
  assert.equal(checking.shortLabel, 'Checking');

  const reconnecting = deriveLiveIndicatorView({
    connectionState: 'reconnecting',
    activeMembersCount: 0,
    isSignedIn: false,
  });
  assert.equal(reconnecting.label, 'Reconnecting');
});
