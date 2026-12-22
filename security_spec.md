# TikOverlay Security Specification

## 1. Data Invariants
1. User profiles (`users/{userId}`) contain PII (email) and are readable/writable only by `isOwner(userId)` or `isAdmin()`.
2. A regular user can never set or escalate `role` to `'admin'`.
3. Owner-scoped dashboard records (`users/{userId}/items/{itemId}`) must always have `ownerId == userId == request.auth.uid`.
4. All writes require verified identity (`request.auth.token.email_verified == true`), bounded string lengths, and valid document IDs (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
5. Support tickets are readable only by the ticket creator or admin; only admins can change `adminReply` or close another user's ticket.
6. Public OBS overlay snapshots (`publicOverlays/{token}`) allow exact-document `get` (no blanket `list`) and contain zero PII; only the owning creator or admin may write or update them.
7. Platform catalog documents (`plans`, `storeAlerts`) are publicly readable and writable only by admins.

## 2. Adversarial Scenarios ("Dirty Dozen")
1. Self-assigning `role: "admin"` during `users/{uid}` creation -> DENIED.
2. Updating another user's `users/{otherUid}` profile -> DENIED.
3. Unverified email matching admin address attempting admin read -> DENIED.
4. Blanket `list` query against `users` by a regular user -> DENIED.
5. Blanket `list` query against `publicOverlays` -> DENIED.
6. Injecting a 2KB invalid document ID -> DENIED via `isValidId()`.
7. Creating a `users/{uid}/items/{id}` doc with mismatched `ownerId` -> DENIED.
8. Injecting unexpected shadow fields (e.g. `isVerified: true`) into `users/{uid}` -> DENIED via `keys().hasOnly(...)`.
9. Modifying `createdAt` during user profile update -> DENIED.
10. Regular user writing to `plans/{planId}` or `storeAlerts/{id}` -> DENIED.
11. Regular user reading another user's `supportTickets/{id}` -> DENIED.
12. Deleting a `publicOverlays/{token}` belonging to another creator -> DENIED.
