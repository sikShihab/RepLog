// Adversarial security test suite covering the Dirty Dozen payloads against firestore.rules
export const dirtyDozenSecurityCases = [
  {
    name: "1. Unauthenticated Profile Read",
    auth: null,
    operation: "get",
    path: "users/userA",
    expected: "PERMISSION_DENIED"
  },
  {
    name: "2. Cross-User PII Read",
    auth: { uid: "userB", token: { email_verified: true } },
    operation: "get",
    path: "users/userA",
    expected: "PERMISSION_DENIED"
  },
  {
    name: "3. Blanket User List Scraping",
    auth: { uid: "userB", token: { email_verified: true } },
    operation: "list",
    path: "users",
    expected: "PERMISSION_DENIED"
  },
  {
    name: "4. Unverified Email Write",
    auth: { uid: "userB", token: { email_verified: false } },
    operation: "create",
    path: "users/userB",
    payload: { id: "userB", email: "b@example.com", name: "User B" },
    expected: "PERMISSION_DENIED"
  },
  {
    name: "5. Shadow Field Injection on Hydration Create",
    auth: { uid: "userA", token: { email_verified: true } },
    operation: "create",
    path: "users/userA/hydration/hydration-2026-11-29",
    payload: { id: "hydration-2026-11-29", userId: "userA", glasses: 4, isAdmin: true },
    expected: "PERMISSION_DENIED"
  },
  {
    name: "6. Shadow Field Injection on Profile Update",
    auth: { uid: "userA", token: { email_verified: true } },
    operation: "update",
    path: "users/userA",
    payload: { tier: "pro" },
    expected: "PERMISSION_DENIED"
  },
  {
    name: "7. Immutable dateKey Tampering on Hydration Update",
    auth: { uid: "userA", token: { email_verified: true } },
    operation: "update",
    path: "users/userA/hydration/hydration-2026-11-29",
    payload: { dateKey: "1999-01-01" },
    expected: "PERMISSION_DENIED"
  },
  {
    name: "8. Client-Forged Timestamp on Wearable Snapshot Create",
    auth: { uid: "userA", token: { email_verified: true } },
    operation: "create",
    path: "users/userA/wearables/snap-1",
    payload: { id: "snap-1", userId: "userA", syncedAt: "2020-01-01T00:00:00Z" },
    expected: "PERMISSION_DENIED"
  },
  {
    name: "9. Identity Spoofing in Routes Subcollection",
    auth: { uid: "userB", token: { email_verified: true } },
    operation: "create",
    path: "users/userB/routes/route-1",
    payload: { id: "route-1", userId: "userA" },
    expected: "PERMISSION_DENIED"
  },
  {
    name: "10. ID Poisoning",
    auth: { uid: "userA", token: { email_verified: true } },
    operation: "create",
    path: "users/userA/workouts/invalid$id",
    payload: { id: "invalid$id", userId: "userA" },
    expected: "PERMISSION_DENIED"
  },
  {
    name: "11. Terminal Meal/Workout Mutation",
    auth: { uid: "userA", token: { email_verified: true } },
    operation: "update",
    path: "users/userA/meals/m1",
    payload: { calories: 50 },
    expected: "PERMISSION_DENIED"
  },
  {
    name: "12. Unbounded Route Points / Oversized Field",
    auth: { uid: "userA", token: { email_verified: true } },
    operation: "create",
    path: "users/userA/routes/route-1",
    payload: { id: "route-1", userId: "userA", pointsCount: 250 },
    expected: "PERMISSION_DENIED"
  }
];
