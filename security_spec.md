# SetLog Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership & Verified Auth**: Every user profile (`/users/{userId}`) and sub-collection document (`workouts`, `drafts`, `meals`, `hydration`, `wearables`, `routes`) can only be read or mutated by the verified authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **No PII Enumeration**: Root `/users` collection denies all `list` operations. Individual `get` is restricted exclusively to the owner.
3. **Parent Integrity**: All sub-collection creates (`workouts`, `drafts`, `meals`, `hydration`, `wearables`, `routes`) verify `exists(/databases/$(database)/documents/users/$(userId))` so orphaned sub-documents cannot be written without a parent user profile.
4. **Immutable Terminal History & Temporal Integrity**: Completed workouts (`completed == true`), meals, and wearable snapshots cannot be updated after creation (`allow update: if false`). Server timestamps (`createdAt`, `updatedAt`, `syncedAt`) are enforced against `request.time`, and `createdAt`, `id`, and `userId` remain immutable on update.
5. **Bounded Payloads & Strict Schemas**: Every string enforces `.size()` bounds, every ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every document create/update enforces `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`, `exercises` arrays are bounded (`1..20`), and GPS route `points` arrays are bounded (`2..120`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Profile Read**: Unauthenticated client requests `get(/users/userA)` -> `PERMISSION_DENIED`.
2. **Cross-User PII Read**: `userB` requests `get(/users/userA)` -> `PERMISSION_DENIED`.
3. **Blanket User List Scraping**: `userB` runs `list(/users)` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` tries `create(/users/userB)` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Create**: `userA` creates `/users/userA` or `/users/userA/hydration/h1` with extra ghost key `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection on Update**: `userA` updates `/users/userA` or `/users/userA/hydration/h1` adding `tier: "pro"` -> `PERMISSION_DENIED`.
7. **Immutable `createdAt` Tampering**: `userA` updates `/users/userA` modifying `createdAt` -> `PERMISSION_DENIED`.
8. **Client-Forged Timestamp**: `userA` creates workout, hydration, wearable snapshot, or route with a client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
9. **Identity Spoofing in Subcollection**: `userB` writes `/users/userB/meals/m1` or `/users/userB/routes/r1` with `userId: "userA"` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: `userA` writes `/users/userA/workouts/invalid$id` -> `PERMISSION_DENIED`.
11. **Terminal Workout/Meal Mutation**: `userA` attempts to `update` a completed workout log or meal entry -> `PERMISSION_DENIED`.
12. **Unbounded Array / Denial-of-Wallet**: `userA` creates a draft with 25 exercises (`exercises.size() > 20`) or a route with 250 points (`points.size() > 120`) -> `PERMISSION_DENIED`.
