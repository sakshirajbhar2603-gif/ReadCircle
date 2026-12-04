# Input Validation Rules (Zod)

All request bodies, route params, and query parameters are validated at the route boundary via `validateRequest` middleware.

- **Auth:**
  - `email`: valid email string, trimmed, lowercased, max 160 chars.
  - `password` / `newPassword`: string, 8–128 chars.
  - `displayName`: optional string on register (trimmed, max 80 chars).
  - `code`: trimmed string, 1–16 chars.
- **Books Query:**
  - `q`: string, max 100 chars.
  - `genre`: string, max 32 chars.
  - `sort`: `'relevance' | 'rating' | 'title'` (unknown values default safely to `'relevance'`).
  - `page`: integer >= 1 (default `1`).
  - `limit`: integer 1..24 (default `5`).
- **Library:**
  - `bookId`: non-empty string, max 64 chars.
  - `status`: `'reading' | 'want' | 'read'`.
  - `currentPage`: optional finite number `>= 0` (checked against `book.totalPages` in service).
- **Reviews:**
  - `rating`: number `1..5`.
  - `body`: trimmed string, 3..2000 chars.
  - `hasSpoiler`: boolean (default `false`).
  - `spoilerNote`: optional trimmed string, max 120 chars.
- **Profile & Preferences:**
  - `displayName`: trimmed string, 2..80 chars.
  - `bio`: optional trimmed string, max 400 chars.
  - `city`: optional trimmed string, max 80 chars.
  - `publicShelves`, `hideSpoilersByDefault`: optional booleans.
- **Reports & Moderation:**
  - `targetType`: `'review' | 'comment' | 'user'`.
  - `targetId`: non-empty string, max 64 chars.
  - `reason`: non-empty string, max 40 chars (`POST /api/reports`), or 3..240 chars (`resolve`).
  - `decision`: `'dismiss' | 'remove' | 'suspend'`.
  - `passcode`: trimmed string, 6..64 chars on `claim-access`; non-empty string on `unlock`.
