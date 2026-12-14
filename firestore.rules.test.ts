/**
 * Security Rules Specification Verification (Dirty Dozen Test Matrix)
 * Mirrors the 12 adversarial payloads defined in security_spec.md.
 * Run against Firebase Emulator Suite (@firebase/rules-unit-testing) when testing locally.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actorUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read of private profile',
    operation: 'get',
    path: 'users/userA',
    actorUid: null,
    emailVerified: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-user PII read',
    operation: 'get',
    path: 'users/userA',
    actorUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Blanket list on private users',
    operation: 'list',
    path: 'users',
    actorUid: 'userA',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified email write',
    operation: 'create',
    path: 'publicProfiles/userA',
    actorUid: 'userA',
    emailVerified: false,
    payload: { uid: 'userA', name: 'Alice', username: 'alice1', verified: false, tier: 'Basic' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Ghost field / self-verification escalation',
    operation: 'create',
    path: 'publicProfiles/userA',
    actorUid: 'userA',
    emailVerified: true,
    payload: { uid: 'userA', name: 'Alice', username: 'alice1', verified: true, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Username regex bypass',
    operation: 'create',
    path: 'users/userA',
    actorUid: 'userA',
    emailVerified: true,
    payload: { uid: 'userA', name: 'Alice', username: 'Admin_User!', email: 'a@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Bio size overflow',
    operation: 'update',
    path: 'publicProfiles/userA',
    actorUid: 'userA',
    emailVerified: true,
    payload: { bio: 'x'.repeat(600) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Post author spoofing',
    operation: 'create',
    path: 'posts/post1',
    actorUid: 'userA',
    emailVerified: true,
    payload: { authorUid: 'userB', authorName: 'Bob', authorUsername: 'bob1', text: 'Spoofed', visibility: 'public' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client timestamp forgery',
    operation: 'create',
    path: 'posts/post1',
    actorUid: 'userA',
    emailVerified: true,
    payload: { authorUid: 'userA', authorName: 'Alice', authorUsername: 'alice1', text: 'Hi', visibility: 'public', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Request sender accepting own request',
    operation: 'update',
    path: 'requests/req1',
    actorUid: 'userA',
    emailVerified: true,
    payload: { status: 'accepted' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Terminal state mutation on accepted request',
    operation: 'update',
    path: 'requests/req1',
    actorUid: 'userB',
    emailVerified: true,
    payload: { status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unauthorized chat message injection by non-participant',
    operation: 'create',
    path: 'chats/chatAB/messages/msg1',
    actorUid: 'userC',
    emailVerified: true,
    payload: { chatId: 'chatAB', senderUid: 'userC', senderUsername: 'userc', text: 'Intrusion' },
    expected: 'PERMISSION_DENIED',
  },
];
