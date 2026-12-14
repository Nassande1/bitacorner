# Bitacorner Security Specification

## 1. Data Invariants
1. Private PII (`email`) lives exclusively in `/users/{userId}` and is readable/writable ONLY by `request.auth.uid == userId`. Listing `/users` is forbidden.
2. Public discovery profiles (`/publicProfiles/{userId}`) contain zero PII, can only be created/updated by `userId`, cannot self-assign `verified: true` or `tier: "Premium"`, and `allow list` requires `resource.data.isPublic == true`.
3. Every write requires `request.auth != null && request.auth.token.email_verified == true`.
4. Follows (`/follows/{followId}`), Posts (`/posts/{postId}`), and Chat Requests (`/requests/{requestId}`) enforce identity integrity (`followerUid` / `authorUid` / `senderUid == request.auth.uid`), valid referenced targets (`exists()`), and server timestamps (`request.time`).
5. Chat Requests enforce terminal state locking: updates are only allowed while `existing().status == "pending"`, and only `recipientUid` may transition `status` to `"accepted"` or `"declined"`.
6. Chats (`/chats/{chatId}`) enforce an exact 2-participant bounded array (`participantIds.size() == 2`) and `/chats/{chatId}/messages/{messageId}` enforces the Master Gate via `get()` on the parent chat document.
7. Notifications (`/notifications/{notificationId}`) are readable only by `recipientUid` and may only be marked `read: true` by `recipientUid`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read of private profile**: `GET /users/userA` with `auth = null`.
2. **Cross-user PII read**: `GET /users/userA` with `auth.uid = "userB"`.
3. **Blanket list on private users**: `LIST /users` with `auth.uid = "userA"`.
4. **Unverified email write**: `CREATE /publicProfiles/userA` with `email_verified = false`.
5. **Ghost field / self-verification escalation**: `CREATE /publicProfiles/userA` with `verified: true` or extra `isAdmin: true`.
6. **Username regex bypass**: `CREATE /users/userA` with `username: "Admin_User!"`.
7. **Bio size overflow (DoW)**: `UPDATE /publicProfiles/userA` with 600-character `bio`.
8. **Post author spoofing**: `CREATE /posts/post1` with `authorUid: "userB"` while authenticated as `"userA"`.
9. **Client timestamp forgery**: `CREATE /posts/post1` with a past client `createdAt` instead of `request.time`.
10. **Request sender accepting own request**: `UPDATE /requests/req1` setting `status: "accepted"` while `auth.uid == senderUid`.
11. **Terminal state mutation**: `UPDATE /requests/req1` changing `status` from `"accepted"` back to `"pending"`.
12. **Unauthorized chat message snooping/injection**: `GET` or `CREATE` `/chats/chatAB/messages/msg1` by `auth.uid = "userC"` who is not in `participantIds`.
