# Testing Strategy

## Test Layers
1. **Unit Tests (`tests/unit/`):**
   - Security/crypto helpers (`hashSecret`, `verifySecret`, `signSessionToken`, `verifySessionToken`, expiration & tampering).
   - Domain rules (`normalizeStatusTransition`, `computeBookStats`, regex search escaping).
2. **API Integration Tests (`tests/integration/`):**
   - Authentication flow: register, duplicate email `409`, verify email, unverified publishing blocked `403`, login (valid/invalid/suspended), forgot/reset password, logout `jti` revocation.
   - Books & Discovery: search, special-character safety, genre filter, pagination without duplicates, sorting, `404` for unknown book.
   - Personal Library: upsert shelf entry, page bounds validation (`<0` or `>totalPages` rejected), marking `read` sets `currentPage = totalPages`, delete entry.
   - Reviews & Spoilers: publish, single active review per user+book update semantics, spoiler metadata preserved, helpful vote toggle idempotency, owner vs non-owner vs moderator deletion authorization.
   - Profile, Follow, Block & Account Deletion: private shelves hidden from other users, follow/unfollow, block removes follows and blocks profile/reviews access, account deletion anonymizes non-demo user and revokes token.
   - Reporting & Moderation: duplicate report prevention (`429`), passcode claim/unlock, RBAC blocking reader from queue/resolve/restore (`403`), resolve (`dismiss`, `remove`, `suspend`), audit log creation, user restore.

## Running Tests
- Uses Node's built-in `node --test` runner (via `tsx --test` or `vitest` — using `tsx --test` avoids extra test-runner bloat, or `vitest` + `supertest` if installed).
- Integration tests run against an isolated MongoDB test database (`readcircle_test` or `MONGODB_URI_TEST`) and clean up collections before each suite.
