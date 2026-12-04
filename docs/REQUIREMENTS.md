# Backend Requirements (Derived from PRD v1.0 & Frontend)

Status values: `Pending` | `In Progress` | `Completed` | `Deferred (P1/P2)`

## Authentication & Onboarding
- **REQ-001** (`FR-AUTH-01`, Priority: P0): Register account with valid email, password (8–128 chars), and optional display name; reject invalid/duplicate emails cleanly. Status: `Completed`
- **REQ-002** (`FR-AUTH-02`, Priority: P0): Email verification with time-limited code; unverified accounts cannot publish reviews or submit reports; support rate-limited resend. Status: `Completed`
- **REQ-003** (`FR-AUTH-03`, Priority: P0): Authenticate with email/password without leaking account existence on bad credentials; support logout invalidating session token (`jti`). Status: `Completed`
- **REQ-004** (`FR-AUTH-04`, Priority: P0): Password reset via time-limited single-use code; revoke active sessions or invalidate reset code on completion. Status: `Completed`
- **REQ-005** (`FR-AUTH-06`, Priority: P0): Enforce authentication and authorization on all protected endpoints; reject unauthenticated/suspended/deleted accounts. Status: `Completed`
- **REQ-006** (`Frontend`, Priority: P0): Support demo reader login (`POST /api/auth/demo`) and session inspection (`GET /api/auth/me`) as required by frontend. Status: `Completed`

## User Profile, Privacy & Social Graph
- **REQ-007** (`FR-USER-01`, Priority: P0): View and edit reader profile (`displayName`, `bio`, `city`), propagating display name changes safely. Status: `Completed`
- **REQ-008** (`FR-USER-02`, Priority: P0): Enforce profile/shelf visibility (`publicShelves`) and spoiler preferences (`hideSpoilersByDefault`); never expose private shelves via direct API. Status: `Completed`
- **REQ-009** (`FR-USER-03`, Priority: P1 - Frontend implemented): Follow and unfollow active readers without duplicate relationships; list reader circle and follower/following summaries. Status: `Completed`
- **REQ-010** (`FR-USER-04`, Priority: P1 - Frontend implemented): Block and unblock readers; blocking removes mutual follow edges and hides blocker's profile/reviews/activity from blocked user. Status: `Completed`
- **REQ-011** (`FR-USER-05`, Priority: P0): Account deletion request with password (or `DELETE` confirmation for passwordless demo); disable access, anonymize user PII, clean up library/follows, and log audit event. Status: `Completed`

## Book Discovery & Search
- **REQ-012** (`FR-DISC-01`, `FR-DISC-04`, Priority: P0): Search catalogue by title, author, or genre with special-character safety, genre filter, pagination (`page`, `limit`, `total`, `hasMore`), and sort (`relevance`, `rating`, `title`). Status: `Completed`
- **REQ-013** (`FR-DISC-02`, Priority: P0): Book detail endpoint returning metadata, computed aggregate rating/review count, non-blocked published reviews, and authenticated user's library entry. Status: `Completed`

## Personal Library & Reading Progress
- **REQ-014** (`FR-LIB-01`, `FR-LIB-02`, `FR-LIB-03`, `FR-LIB-04`, Priority: P0): Manage personal reading shelves (`want`, `reading`, `read`) with one active entry per `(userId, bookId)`, validated page bounds (`0..totalPages`), normalized status transitions, completion timestamp preservation, and removal. Status: `Completed`

## Ratings, Reviews & Spoiler Controls
- **REQ-015** (`FR-REV-01`..`04`, Priority: P0): Create/update one active review & rating (1–5) per `(userId, bookId)`, mark `hasSpoiler` + `spoilerNote`, delete own review (or moderator removal), toggle helpful vote idempotently, and fetch community reviews feed excluding blocked/removed items. Status: `Completed`

## Reporting, Moderation & Administration
- **REQ-016** (`FR-REV-05`, `FR-SOC-05`, Priority: P0): Verified users can report reviews/comments/users with reason category; prevent duplicate pending reports by same reporter; aggregate `reporterCount`. Status: `Completed`
- **REQ-017** (`FR-ADM-01`..`03`, `FR-ADM-05`, Priority: P0): Role-protected moderation queue, moderator workspace passcode setup/unlock, report resolution (`dismiss`, `remove`, `suspend`) requiring rationale, user account restoration, and immutable audit log. Status: `Completed`

## Non-Functional & Operational
- **REQ-018** (`NFR-SEC-*`, `NFR-OBS-01`, `NFR-REL-01`, Priority: P0): Security headers, CORS, rate limiting, input validation, centralized error handling, correlation/request IDs, structured logging without secrets, and health/readiness endpoint. Status: `Completed`

## Intentionally Deferred (Out of Current Frontend/MVP Scope)
- **REQ-019** (`FR-SOC-01`..`04`, Priority: P1): Standalone social posts & comments feed. Status: `Deferred (P1/P2)`
- **REQ-020** (`FR-CLUB-01`..`05`, Priority: P1/P2): Virtual book clubs & club discussions. Status: `Deferred (P1/P2)`
- **REQ-021** (`FR-CHAL-01`..`03`, Priority: P1): Personal reading challenges. Status: `Deferred (P1/P2)`
- **REQ-022** (`FR-NOT-01`..`02`, Priority: P2): In-app notifications & preferences. Status: `Deferred (P1/P2)`
