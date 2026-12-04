# API Contract

Base path: `/api` (frontend-compatible contract). All protected routes require `Authorization: Bearer <token>`.

## Health
- `GET /api/health` — Public. Returns `{ status: 'ok', service: 'readcircle-api', database: 'connected' | 'disconnected' }`.

## Authentication & Account Lifecycle
- `GET /api/auth/me` — Optional Auth. Response: `{ user: SessionUser | null }`.
- `POST /api/auth/demo` — Public (Auth rate-limited). Response `200`: `{ token, user }`.
- `POST /api/auth/register` — Public (Auth rate-limited). Request: `{ email, password, displayName? }`. Response `201`: `{ token, user, message, verificationCodeHint? }`. Errors: `400`, `409`.
- `POST /api/auth/verify-email` — Auth required (Auth rate-limited). Request: `{ code }`. Response `200`: `{ user, message }`. Errors: `400`, `401`.
- `POST /api/auth/resend-verification` — Auth required (Auth rate-limited). Response `200`: `{ message, verificationCodeHint? }`.
- `POST /api/auth/login` — Public (Auth rate-limited). Request: `{ email, password }`. Response `200`: `{ token, user }`. Errors: `400`, `401`, `403`.
- `POST /api/auth/forgot-password` — Public (Auth rate-limited). Request: `{ email }`. Response `200`: `{ message, resetCodeHint? }`.
- `POST /api/auth/reset-password` — Public (Auth rate-limited). Request: `{ email, code, newPassword }`. Response `200`: `{ message }`. Errors: `400`.
- `POST /api/auth/logout` — Optional Auth. Revokes active `jti`. Response `200`: `{ ok: true }`.

## Books & Discovery
- `GET /api/books` — Optional Auth. Query: `q?`, `genre?`, `sort?` (`relevance`|`rating`|`title`), `page?` (default 1), `limit?` (1..24, default 5). Response `200`: `{ books, total, page, limit, hasMore }`.
- `GET /api/books/:id` — Optional Auth. Response `200`: `{ book, reviews }`. Errors: `404`.

## Personal Library & Reading Progress
- `GET /api/library` — Auth required. Response `200`: `{ entries }`.
- `PUT /api/library/:bookId` — Auth required (Write rate-limited). Request: `{ status: 'reading'|'want'|'read', currentPage?: number }`. Response `200`: `{ entry }`. Errors: `400`, `401`, `404`.
- `DELETE /api/library/:bookId` — Auth required (Write rate-limited). Response `200`: `{ ok: true }`. Errors: `401`, `404`.

## Reviews & Spoiler Controls
- `GET /api/reviews/community` — Optional Auth. Returns up to 6 recent non-blocked published reviews: `{ reviews }`.
- `POST /api/books/:bookId/reviews` — Auth + Verified Email required (Write rate-limited). Request: `{ rating: 1..5, body, hasSpoiler?, spoilerNote? }`. Response `201`: `{ review, book }`. Errors: `400`, `401`, `403`, `404`.
- `DELETE /api/reviews/:reviewId` — Auth required (Owner or Moderator/Admin, Write rate-limited). Response `200`: `{ ok: true }`. Errors: `401`, `403`, `404`.
- `POST /api/reviews/:reviewId/helpful` — Auth required (Write rate-limited). Toggles vote. Response `200`: `{ helpfulCount, likedByMe }`. Errors: `401`, `404`.

## Reader Profiles, Social Graph & Settings
- `GET /api/users/circle` — Optional Auth. Returns active reader profiles excluding viewer: `{ readers }`.
- `GET /api/users/:userId` — Optional Auth (`userId` may be `'me'`). Response `200`: `PublicProfileData`. Errors: `403` (blocked), `404`.
- `POST /api/users/:userId/follow` — Auth required (Write rate-limited). Toggles follow. Response `200`: `{ isFollowing }`. Errors: `400`, `401`, `403`, `404`.
- `POST /api/users/:userId/block` — Auth required (Write rate-limited). Toggles block. Response `200`: `{ isBlocked }`. Errors: `400`, `401`, `404`.
- `PATCH /api/profile` — Auth required (Write rate-limited). Request: `{ displayName, bio?, city? }`. Response `200`: `{ user }`. Errors: `400`, `401`.
- `PATCH /api/profile/preferences` — Auth required (Write rate-limited). Request: `{ publicShelves?, hideSpoilersByDefault? }`. Response `200`: `{ user }`.
- `POST /api/account/delete` — Auth required (Auth rate-limited). Request: `{ password?, confirmText? }`. Response `200`: `{ ok: true, message }`. Errors: `400`, `401`.

## Reporting & Moderation (RBAC Protected)
- `POST /api/reports` — Auth + Verified Email required (Write rate-limited). Request: `{ targetType, targetId, targetSummary?, excerpt?, reason }`. Response `201`: `{ reportCode, message }`. Errors: `400`, `401`, `403`, `429`.
- `GET /api/moderation/access-status` — Optional Auth. Response `200`: `{ requiresSetup, hasAccess }`.
- `POST /api/moderation/claim-access` — Optional Auth (Auth rate-limited). Request: `{ passcode }`. Response `200`: `{ token, user }`. Errors: `400`, `409`.
- `POST /api/moderation/unlock` — Optional Auth (Auth rate-limited). Request: `{ passcode }`. Response `200`: `{ token, user }`. Errors: `403`.
- `GET /api/moderation/queue` — Moderator/Admin/Unlocked required. Response `200`: `{ reports, auditEvents, suspendedUsers }`.
- `POST /api/moderation/reports/:reportId/resolve` — Moderator/Admin/Unlocked required (Write rate-limited). Request: `{ decision: 'dismiss'|'remove'|'suspend', reason }`. Response `200`: `{ ok: true, auditEntry }`. Errors: `400`, `403`, `404`.
- `POST /api/admin/users/:userId/restore` — Moderator/Admin/Unlocked required (Write rate-limited). Request: `{ reason? }`. Response `200`: `{ ok: true }`. Errors: `403`, `404`.
