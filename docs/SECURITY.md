# Security Architecture & Controls

- **Password Hashing:** `crypto.scryptSync` with 16-byte random hex salt and 64-byte derived key, verified using `crypto.timingSafeEqual`. Passwords are never stored in plaintext or returned in API payloads.
- **Session Tokens:** HMAC-SHA256 signed tokens (`SESSION_SECRET`, 7-day TTL) carrying `uid`, `role`, `modUnlocked`, `exp`, and `jti`. Production fails fast or warns loudly if `SESSION_SECRET` is unset; dev falls back to an ephemeral secret per process. Logout and account deletion persist `jti` to `revoked_tokens` (TTL auto-cleanup).
- **Verification & Reset Codes:** Cryptographically random 6-digit codes (`crypto.randomInt`), hashed at rest (`SHA-256` or `scrypt`), single-use, and time-limited (30 min verification, 15 min reset). Dev hints are suppressed in `NODE_ENV=production`.
- **RBAC & Object-Level Authorization:**
  - `userId` is always derived from `req.currentUser.id`, never trusted from request bodies.
  - Unverified users cannot publish reviews or submit reports.
  - Suspended/deleted users are rejected during auth resolution.
  - Moderators/Admins/unlocked moderator sessions are required for `/api/moderation/queue`, `/api/moderation/reports/:reportId/resolve`, and `/api/admin/users/:userId/restore`.
  - Review deletion checks `review.userId === user.id || isModerator`.
- **HTTP Security:** `helmet` headers (with CSP configured cleanly for Vite/React), `cors` allowlist via `APP_URL`/`CORS_ORIGIN`, JSON body limit (`1mb`), and tiered rate limiting (`auth`, `write`, `read`/search).
- **Input & Query Safety:** All incoming params, queries, and bodies validated with Zod; regex characters in book search queries are escaped before querying MongoDB.
- **Logging Hygiene:** Structured JSON logger strips/never logs `password`, `passwordHash`, `Authorization` headers, `verificationCode`, `resetCode`, or `MODERATOR_PASSCODE`.
