# Database Schema (MongoDB / Mongoose)

All entities use explicit string `id` fields (matching existing frontend IDs like `user_aanya`, `shadow-lines`, `rev_*`, `lib_*`, `rep_*`, `aud_*`) indexed as unique primary domain keys alongside MongoDB `_id`.

## Collections

### 1. `users`
- `id`: String (unique index)
- `displayName`: String (required, 2..80)
- `email`: String (required, lowercase, unique sparse/active partial or indexed)
- `passwordHash`: String | null (`scrypt` salt:hash, excluded by default from projections)
- `bio`: String (max 400)
- `city`: String (max 80)
- `interestsLabel`: String (max 120)
- `avatarUrl`: String (max 1024)
- `role`: Enum `['reader', 'moderator', 'admin']` (default `'reader'`)
- `status`: Enum `['pending', 'active', 'suspended', 'deleted']` (default `'pending'`)
- `emailVerified`: Boolean (default `false`)
- `verificationCodeHash`: String | null
- `verificationExpiresAt`: Date | null
- `resetCodeHash`: String | null
- `resetExpiresAt`: Date | null
- `preferences`: `{ publicShelves: Boolean, hideSpoilersByDefault: Boolean }`
- `isDemo`: Boolean (default `false`)
- `createdAt`, `updatedAt`: Date
- Indexes: `{ id: 1 }` (unique), `{ email: 1, status: 1 }`, `{ status: 1, role: 1 }`.

### 2. `books`
- `id`: String (unique index, slug e.g. `shadow-lines`)
- `title`: String (required)
- `author`: String (required)
- `genreSlug`: Enum `['fiction', 'nonfiction', 'mythology']`
- `genreLabel`: String
- `totalPages`: Number (min 1)
- `publishedYear`: Number
- `description`: String
- `coverUrl`: String (optional)
- `baseRating`: Number
- `baseRatingCount`: Number
- `sourceAttribution`: String (default `'curated-seed'`)
- Indexes: `{ id: 1 }` (unique), `{ genreSlug: 1 }`, `{ title: 1, author: 1 }`.

### 3. `library_entries`
- `id`: String (unique index)
- `userId`: String (required, ref `users.id`)
- `bookId`: String (required, ref `books.id`)
- `status`: Enum `['reading', 'want', 'read']`
- `currentPage`: Number (min 0)
- `completedAt`: Date (optional)
- `createdAt`, `updatedAt`: Date
- Indexes: `{ userId: 1, bookId: 1 }` (unique), `{ userId: 1, updatedAt: -1 }`.

### 4. `reviews`
- `id`: String (unique index)
- `bookId`: String (required)
- `userId`: String (required)
- `authorName`: String (denormalized display name, synced on profile update)
- `rating`: Number (1..5)
- `body`: String (3..2000)
- `hasSpoiler`: Boolean
- `spoilerNote`: String (optional, max 120)
- `status`: Enum `['published', 'removed']`
- `helpfulCount`: Number (min 0)
- `likedUserIds`: String[]
- `createdAt`, `updatedAt`: Date
- Indexes: `{ id: 1 }` (unique), `{ bookId: 1, status: 1, createdAt: -1 }`, `{ userId: 1, bookId: 1, status: 1 }`.

### 5. `follows`
- `followerId`: String (required)
- `targetId`: String (required)
- `createdAt`: Date
- Indexes: `{ followerId: 1, targetId: 1 }` (unique), `{ targetId: 1 }`.

### 6. `blocks`
- `blockerId`: String (required)
- `targetId`: String (required)
- `createdAt`: Date
- Indexes: `{ blockerId: 1, targetId: 1 }` (unique), `{ targetId: 1 }`.

### 7. `reports`
- `id`: String (unique index)
- `code`: String (unique index, e.g. `#RC-408`)
- `targetType`: Enum `['review', 'comment', 'user']`
- `targetId`: String
- `targetSummary`: String
- `targetAuthorId`: String (optional)
- `targetAuthorName`: String (optional)
- `excerpt`: String
- `category`: String
- `reporterCount`: Number
- `reporterIds`: String[]
- `suggestedReason`: String
- `status`: Enum `['pending', 'dismissed', 'removed', 'suspended']`
- `createdAt`, `updatedAt`: Date
- Indexes: `{ id: 1 }` (unique), `{ status: 1, createdAt: -1 }`, `{ targetId: 1, status: 1 }`.

### 8. `audit_events`
- `id`: String (unique index)
- `timestamp`: String (display timestamp compatible with UI)
- `action`: String
- `reason`: String
- `actor`: String
- `actorId`: String (optional)
- `actorRole`: String (optional)
- `targetSummary`: String (optional)
- `requestId`: String (optional)
- `createdAt`: Date
- Indexes: `{ createdAt: -1 }`.

### 9. `revoked_tokens`
- `jti`: String (unique index)
- `expiresAt`: Date (TTL index `expireAfterSeconds: 0`)

### 10. `system_configs`
- `key`: String (unique index, e.g. `'moderation'`)
- `moderatorPasscodeHash`: String | null
- `nextReportNumber`: Number
