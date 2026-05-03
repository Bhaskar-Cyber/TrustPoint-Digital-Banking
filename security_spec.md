# Security Specification - TrustPoint Banking

## 1. Data Invariants
- **Identity Isolation**: A user can only access their own profile and private data.
- **Relational Integrity**: Transactions must involve the authenticated user as either `fromUid` or `toUid`.
- **Immutability**: Once a transaction is created, its `amount`, `fromUid`, and `toUid` cannot be changed.
- **System Integrity**: `role`, `isBlocked`, and `balance` are sensitive fields that cannot be modified by the user directly.
- **Timestamp Accuracy**: `createdAt` and `updatedAt` must always match `request.time`.

## 2. The Dirty Dozen (Logic-Breaking Payloads)

1. **Privilege Escalation**: `PATCH /users/user-123 { role: "admin" }` - User trying to become admin.
2. **Identity Spoofing**: `POST /transactions { fromUid: "victim-456", amount: 1000 }` - User sending money from someone else's account.
3. **Shadow Field Injection**: `POST /users/user-123 { fullName: "Hacker", isVerified: true }` - Injecting non-existent validation fields.
4. **Balance Manipulation**: `PATCH /users/user-123 { balance: 999999 }` - User self-enriching.
5. **Orphaned Write**: `POST /transactions { fromUid: "user-123", toUid: "non-existent-999" }` - Sending money to void.
6. **Negative Transfer**: `POST /transactions { amount: -500 }` - Trying to pull money from receiver's account.
7. **Resource Exhaustion**: `POST /users/user-123 { fullName: [1MB String] }` - Denial of wallet via document size.
8. **Blanket Read (Query Scraping)**: `GET /transactions` - Attempting to list all transfers without a `where` clause.
9. **State Shortcutting**: `PATCH /transactions/tx-1 { status: "success" }` - User manually marking a failed tx as success.
10. **Temporal Spoofing**: `POST /users/user-123 { createdAt: "2000-01-01T00:00:00Z" }` - Faking antiquity.
11. **Self-Unblocking**: `PATCH /users/blocked-123 { isBlocked: false }` - Blocked user restoring access.
12. **Cross-User Leak**: `GET /users/victim-456` - Reading another user's private info.

## 3. Test Runner Strategy
Tests will be implemented in `firestore.rules.test.ts` using `@firebase/rules-unit-testing`.
Each test will verify that these payloads result in `PERMISSION_DENIED`.
