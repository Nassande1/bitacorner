export type LiveConnectionState = 'live' | 'checking' | 'reconnecting' | 'offline';

export interface LiveIndicatorInput {
  connectionState: LiveConnectionState;
  activeMembersCount: number;
  isSignedIn: boolean;
}

export interface LiveIndicatorView {
  state: LiveConnectionState;
  shortLabel: string;
  label: string;
  ariaLabel: string;
  toastMessage: string;
}

export function deriveLiveIndicatorView(input: LiveIndicatorInput): LiveIndicatorView {
  const safeCount =
    input.isSignedIn && Number.isFinite(input.activeMembersCount) && input.activeMembersCount > 0
      ? Math.floor(input.activeMembersCount)
      : 0;

  if (input.connectionState === 'offline') {
    return {
      state: 'offline',
      shortLabel: 'Offline',
      label: 'Offline',
      ariaLabel: 'Connection status: Offline. Tap to retry.',
      toastMessage: 'You are offline — updates pause until connection returns.',
    };
  }

  if (input.connectionState === 'checking') {
    return {
      state: 'checking',
      shortLabel: 'Checking',
      label: 'Checking…',
      ariaLabel: 'Connection status: Checking live connection.',
      toastMessage: 'Checking live connection…',
    };
  }

  if (input.connectionState === 'reconnecting') {
    return {
      state: 'reconnecting',
      shortLabel: 'Reconnecting',
      label: 'Reconnecting',
      ariaLabel: 'Connection status: Reconnecting to server. Tap to retry.',
      toastMessage: 'Reconnecting to Bitacorner… tap again to retry.',
    };
  }

  const label = safeCount > 0 ? `Live · ${safeCount} active` : 'Live';
  const toastMessage =
    safeCount > 0
      ? `Live — connected now (${safeCount} active ${safeCount === 1 ? 'member' : 'members'}).`
      : 'Live — connected and up to date.';

  return {
    state: 'live',
    shortLabel: 'Live',
    label,
    ariaLabel:
      safeCount > 0
        ? `Live status: connected, ${safeCount} active ${safeCount === 1 ? 'member' : 'members'}. Tap to check now.`
        : 'Live status: connected. Tap to check now.',
    toastMessage,
  };
}
