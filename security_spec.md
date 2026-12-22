# CommunityOS Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Tenant / Owner Isolation**: Every operational document in `properties`, `payments`, `complaints`, `visitors`, `events`, `notifications`, `gateLogs`, and `reconciliations` must contain `ownerId == request.auth.uid`. Cross-user reads, lists, and writes are strictly denied.
2. **PII Isolation**: `users/{userId}` contains `email` and workspace preferences and is readable/writable strictly by `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`).
3. **Referential Integrity**: Payments, complaints, and visitors must reference an existing (or atomically created via batch) `properties/{propertyId}` document; `gateLogs` must reference an existing (or atomically created) `visitors/{visitorId}` document.
4. **Immutability & Temporal Integrity**: `ownerId` and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update. `gateLogs` are strictly append-only (no client update/delete).
5. **Terminal State Locking**: Once a visitor reaches `checked_out`, `rejected`, or `expired`, no further status transitions are permitted. Once a reconciliation reaches `submitted`, it cannot be mutated.
6. **Strict Schema Enforcement**: Every write is validated through a standalone `isValid[Entity](data)` helper enforcing exact `hasAll`, `hasOnly`, string `.size()`, numeric ranges, and regex patterns synchronized with `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)

1. **Unverified Email Spoof**: Write to `/properties/p1` with `request.auth.token.email_verified == false`.
2. **Identity Spoofing on Create**: Create `/payments/pay1` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
3. **Shadow Field Injection**: Update `/users/{uid}` injecting unexpected key `isAdmin: true`.
4. **Path ID Poisoning**: Create `/complaints/../../evil$id` violating `^[a-zA-Z0-9_\-]+$` or exceeding 128 chars.
5. **PII Cross-User Read**: `get` on `/users/victim_uid` as authenticated `"attacker_uid"`.
6. **Unscoped List Scrape**: `list` on `/properties` without filtering `ownerId == request.auth.uid`.
7. **Timestamp Forgery**: Create `/complaints/c1` with client-supplied past timestamp instead of `request.time`.
8. **Immutable Field Hijack**: Update `/properties/p1` attempting to modify `ownerId` or `createdAt`.
9. **Terminal State Violation (Visitor)**: Update `/visitors/v1` transitioning from `checked_out` back to `inside`.
10. **Terminal State Violation (GateLog)**: Update or delete an existing `/gateLogs/log1` audit record.
11. **Value Poisoning / Denial of Wallet**: Create `/complaints/c2` with a 50KB `description` exceeding `maxLength: 1000`.
12. **Orphaned Relational Record**: Create `/payments/pay2` referencing nonexistent `propertyId: "nonexistent_prop"`.
