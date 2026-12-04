# Architecture Decision Log

## DEC-001
- **Decision:** Keep `/api/...` route prefix instead of migrating to `/api/v1/...`.
- **Why:** Existing React frontend (`src/pages/*`, `src/context/AppContext.tsx`, `src/components/AppShell.tsx`) calls `/api/...` directly across 20+ endpoints. Preserving `/api/...` guarantees zero-breakage frontend compatibility.
- **Alternatives considered:** Changing all frontend calls to `/api/v1/...` or maintaining dual prefixes.
- **Impact:** All backend routes mount under `/api`; future versioning can mount `/api/v2` when breaking changes are needed.
- **Date:** 2026-12-04

## DEC-002
- **Decision:** Use MongoDB with Mongoose ODM (`mongodb://127.0.0.1:27017/readcircle` default) and repository abstraction.
- **Why:** Both the PRD (Section 7.4) and Architecture PDF (Section 1 & 6) mandate MongoDB as the primary database, and local MongoDB is available on port 27017. Mongoose provides schema validation, index management, and clean TypeScript typing.
- **Alternatives considered:** Native `mongodb` driver without schema layer; keeping `data/readcircle.json` file store.
- **Impact:** Requires `mongoose` dependency and running MongoDB instance; replaces single-process JSON file persistence with production-grade indexed collections.
- **Date:** 2026-12-04

## DEC-003
- **Decision:** Return both `error` and standardized error envelope fields (`success: false`, `message`, `code`, `error`, `errors`, `requestId`) on API failures.
- **Why:** Frontend (`AppContext.tsx:96`) reads `data.error`, while backend standards require `success`, `message`, `code`, and `errors`. Returning both satisfies the frontend without losing structured API error semantics.
- **Alternatives considered:** Rewriting frontend `apiFetch` error handling.
- **Impact:** Backward-compatible error payloads across all endpoints.
- **Date:** 2026-12-04

## DEC-004
- **Decision:** Use HMAC-SHA256 signed stateless session tokens + persisted `RevokedToken` collection in MongoDB (with `scrypt` password hashing).
- **Why:** Preserves existing frontend `Authorization: Bearer <token>` contract (`AppContext.tsx`), works across multiple server instances (unlike in-memory `revokedJtis`), and uses Node's built-in `crypto.scryptSync` + `timingSafeEqual` with zero extra native build dependencies.
- **Alternatives considered:** Cookie sessions + CSRF tokens (would require frontend `credentials: 'include'` changes); `bcrypt`/`argon2` native addons.
- **Impact:** Stateless verification with server-side revocation check on MongoDB (`revoked_tokens` TTL index on `expiresAt`).
- **Date:** 2026-12-04

## DEC-005
- **Decision:** Gate `verificationCodeHint` / `resetCodeHint` in auth responses behind non-production mode (`EXPOSE_DEV_EMAIL_HINTS=true` or `NODE_ENV !== 'production'`).
- **Why:** Existing `AuthPage.tsx` displays dev code hints because no external SMTP provider is configured yet (PRD Section 7.5). Returning verification/reset codes in production HTTP responses would be a critical security vulnerability.
- **Alternatives considered:** Removing hints completely (breaks local email verification testing without SMTP); always returning hints (unsafe in production).
- **Impact:** Local dev/test flow continues to work out of the box via an `EmailService` abstraction while production suppresses codes from HTTP responses.
- **Date:** 2026-12-04

## DEC-006
- **Decision:** Preserve existing moderation workspace unlock (`/api/moderation/access-status`, `/claim-access`, `/unlock`) and allow `moderator` / `admin` / `modUnlocked` session to resolve reports while enforcing strict audit logging and `admin`-aware role checks.
- **Why:** `ModerationPage.tsx` integrates queue resolution (`dismiss`, `remove`, `suspend`) and user restoration (`/api/admin/users/:userId/restore`) via the moderation workspace flow. PRD `FR-ADM-03` specifies admin-level suspension; we preserve frontend compatibility while ensuring every suspension/restoration is authorized via server-side privilege checks and immutably audited, and additionally support explicit `admin` role checks.
- **Alternatives considered:** Splitting `/moderation` and `/admin` UI flows into separate screens (would break existing frontend).
- **Impact:** Frontend `ModerationPage.tsx` works unchanged; all moderation/admin actions are server-authorized and audited.
- **Date:** 2026-12-04

## DEC-007
- **Decision:** Defer P1 social feed posts/comments, virtual book clubs, and reading challenges; implement P1 follow/block because frontend already integrates them.
- **Why:** Master Prompt Section 22 & PRD Section 24.1 instruct implementing APIs driven by actual frontend + PRD P0 without building unused P1/P2 APIs.
- **Alternatives considered:** Building speculative `/api/clubs` and `/api/challenges` endpoints with no UI consumers.
- **Impact:** Lean, well-tested MVP backend aligned 1:1 with existing UI and P0/implemented-P1 scope.
- **Date:** 2026-12-04

## DEC-008
- **Decision:** Keep `server.ts` at project root and organize modular backend layers under `server/` (preserving `src/` for React frontend).
- **Why:** Master Prompt Section 18 instructs adapting to the existing project layout rather than restructuring unnecessarily (`package.json` scripts and Vite expect `src/` for frontend and `server.ts` at root).
- **Alternatives considered:** Moving frontend to `frontend/` and backend to `backend/`.
- **Impact:** Existing `npm run dev`, `npm run build`, and `npm run lint` scripts stay intact.
- **Date:** 2026-12-04
