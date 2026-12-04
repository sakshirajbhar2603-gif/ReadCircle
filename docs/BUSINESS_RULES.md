# Business Rules

## Authentication & Account Lifecycle
- **BR-001:** Registration requires a valid email format, password length 8–128 characters, and unique non-deleted email. New accounts start in `pending` status with `emailVerified = false`.
- **BR-002:** Unverified (`emailVerified === false`) accounts may browse and manage their personal library/profile, but CANNOT publish reviews or submit content reports (`403 Forbidden`).
- **BR-003:** Login errors must never reveal whether an email address exists (`Invalid email or password`). Suspended accounts receive `403`. Deleted accounts are treated as non-existent (`401`).
- **BR-004:** Verification codes expire after 30 minutes and are single-use. Password reset codes expire after 15 minutes and are single-use.
- **BR-005:** Account deletion requires password re-authentication (or `confirmText === "DELETE"` for passwordless demo accounts). Non-demo deleted accounts are anonymized (`displayName = "Deleted Reader"`, PII cleared, library entries and follows removed) and their session token is revoked. Demo accounts log a deletion audit event and sign out without corrupting shared demo seed data.

## Discovery & Catalogue
- **BR-006:** Book search matches case-insensitively across `title`, `author`, `genreLabel`, and `genreSlug`. Special regex characters in search queries must be escaped so search never throws or performs ReDoS.
- **BR-007:** Book detail aggregates only `published` reviews, excluding reviews authored by users blocked by the viewer.

## Personal Library & Reading Progress
- **BR-008:** Each user has at most one active `LibraryEntry` per book (`unique (userId, bookId)`).
- **BR-009:** `currentPage` must be an integer between `0` and `book.totalPages`.
- **BR-010:** Status transition normalization: marking status `'read'` sets `currentPage = book.totalPages` and records `completedAt` if not already set; changing status later does not erase existing review content.

## Ratings, Reviews & Spoilers
- **BR-011:** A verified user may maintain at most one active (`published`) review/rating per book; submitting again updates their existing review rather than creating duplicates.
- **BR-012:** Rating must be between `1` and `5`. Review body must be 3–2000 characters.
- **BR-013:** When `hasSpoiler` is `true`, `spoilerNote` defaults to `'contains plot spoilers'` if omitted; reviews retain `hasSpoiler` metadata so clients conceal text by default.
- **BR-014:** Only the review author or an authorized moderator/admin may remove (`status = 'removed'`) a review.
- **BR-015:** Helpful votes are idempotent toggle actions (`at most one active vote per (userId, reviewId)`).

## Profiles, Follows & Blocks
- **BR-016:** A user cannot follow or block themselves (`400 Bad Request`).
- **BR-017:** Blocking a user immediately removes any follow edges in both directions, prevents future follows between the pair, hides the blocker's profile (`403`) from the blocked user, and hides the blocked user's reviews from the blocker.
- **BR-018:** Private shelves (`preferences.publicShelves === false`) are never returned to non-owners in profile activity endpoints.

## Reporting & Moderation
- **BR-019:** A user cannot report the same target while an existing `pending` report already includes their `userId` (`429 Too Many Requests`). Additional unique reporters increment `reporterCount` on the existing pending report.
- **BR-020:** Moderation decisions (`dismiss`, `remove`, `suspend`) require moderator/admin privileges and a non-empty reason (minimum 3 characters).
- **BR-021:** Resolving with `remove` marks a targeted review as `removed`. Resolving with `suspend` also suspends the non-demo target author (`status = 'suspended'`).
- **BR-022:** Every moderation decision, user restoration, passcode claim, and account deletion generates an immutable `AuditEvent`.
