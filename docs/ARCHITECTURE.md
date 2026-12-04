# ReadCircle — Backend Architecture

## Architectural Style
Modular monolith (`Node.js` + `Express` + `TypeScript` + `MongoDB` via Mongoose) serving both the `/api/*` REST API and the React frontend (Vite middleware in dev, static `dist/` in production).

## Request & Data Flow
```text
React Frontend / Client
   ↓ HTTPS / JSON
Express App (Helmet, CORS, Request ID, Structured Logger, JSON parser, Rate Limiters)
   ↓
Route (/api/*)
   ↓
Middleware (Auth, RBAC, Zod Request Validation)
   ↓
Controller (HTTP parsing, status codes, response serialization)
   ↓
Service (Business rules, state transitions, orchestration, audit recording)
   ↓
Repository (Mongoose queries, scoping, pagination, unique-constraint handling)
   ↓
MongoDB (Shared collections: users, books, library_entries, reviews, follows, blocks, reports, audit_events, revoked_tokens, system_config)
```

## Domain Modules (`server/`)
1. **config/**: Environment validation (`env.ts`), MongoDB connection lifecycle (`database.ts`), structured logger (`logger.ts`).
2. **constants/**: Enums, limits, error codes, domain constants.
3. **models/**: Mongoose schemas & indexes (`User`, `Book`, `LibraryEntry`, `Review`, `Follow`, `Block`, `Report`, `AuditEvent`, `RevokedToken`, `SystemConfig`).
4. **repositories/**: Data-access boundary enforcing user/moderator scoping and clean MongoDB queries.
5. **services/**: Domain logic (`auth`, `user`, `book`, `library`, `review`, `report`, `moderation`, `email`).
6. **controllers/**: Thin HTTP adapters translating service results into consistent API responses.
7. **routes/**: Express route definitions binding validation, auth/RBAC, and rate-limit middleware to controllers.
8. **middlewares/**: Request context (`requestId`), structured request logging, authentication, RBAC, Zod validation, rate limiting, and centralized error handler.
9. **validators/**: Zod schemas for request params, query parameters, and JSON payloads.
10. **utils/**: Crypto/token helpers (`scrypt`, HMAC-SHA256 session tokens), text sanitization, domain error classes (`AppError`).
11. **seed/**: Idempotent startup seeding of curated Indian literature catalogue, demo accounts (`user_aanya`, `user_rohan`, `user_meera`, `user_kavita`), sample library entries, reviews, follows, reports, and audit events.

## Boundary & Multi-Tenancy Readiness
- Current MVP uses shared MongoDB collections with strict server-side `userId` ownership checks and `role` RBAC.
- Future organization tenancy (`tenants`, `tenant_memberships`, `tenantId`) can be introduced at the repository boundary without rewriting frontend flows or splitting microservices prematurely.
