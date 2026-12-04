# PROJECT MEMORY

## Current State
- **Backend Status:** All known MVP modules are implemented; static checks pass. Database-backed verification remains pending because MongoDB is unavailable in this environment.
- **Current Module:** Integration verification.
- **Current Phase:** Phase 1 — MVP (Discover, save, track, review, report, moderate).

## Completed
- `/docs` AI context system (14 specification/decision/contract docs).
- Core infrastructure: `server/config/` (`env`, `database`, `logger`), `server/middlewares/` (`auth`, `validate`, `rateLimit`, `requestContext`, `errorHandler`, `asyncHandler`), `server/utils/` (`crypto`, `errors`, `sanitize`).
- Mongoose models & indexes across 10 collections (`server/models/`).
- Scoped repositories (`server/repositories/`) & idempotent startup seed (`server/seed/`).
- Domain modules (`validators`, `services`, `controllers`, `routes`): Auth, Users/Profile/Follow/Block, Books/Discovery, Personal Library, Reviews/Spoilers, Reporting/Moderation/Audit.
- Unit tests (`tests/unit/`) & MongoDB API integration tests (`tests/integration/`).

## In Progress
- Final verification of live server startup (`server.ts`) + Vite frontend serving + expanded edge-case tests.

## Important Decisions
- Preserve `/api/*` routes (not `/api/v1/*`) and include `error` alongside `{ success: false, message, code, errors, requestId }` for frontend compatibility (`DEC-001`, `DEC-003`).
- Use MongoDB via Mongoose (`MONGODB_URI`, default `mongodb://127.0.0.1:27017/readcircle`) (`DEC-002`).
- Stateless HMAC-SHA256 Bearer tokens (`scrypt` passwords) + MongoDB TTL `revoked_tokens` (`DEC-004`).
- Suppress dev verification/reset code hints when `NODE_ENV=production` (`DEC-005`).
- Defer unused P1/P2 features (social feed posts, clubs, challenges, notifications) (`DEC-007`).

## Important Constraints
- Do not break frontend API contracts in `src/pages/*`, `src/context/AppContext.tsx`, `src/components/AppShell.tsx`.
- Never trust client-supplied `userId` or `role`; derive from authenticated session.
- `NODE_ENV=production` requires `SESSION_SECRET` >= 32 characters.

## Known Issues
- Local MongoDB is not running/available at `127.0.0.1:27017`; integration suite and live startup need a MongoDB instance.
- External email/book-metadata providers are abstracted/curated for MVP until vendor credentials are supplied.

## Next Actions
- Start MongoDB, run `npm test`, and smoke check `tsx server.ts` (`/api/health`, `/api/books`, `/`).
- Re-run `npm run lint` and `npm run build` after any backend changes.

## Important Files
- `server.ts` — App bootstrap, DB connection, seeding, Vite/static serving, graceful shutdown.
- `server/app.ts` — Express security middleware (`helmet`, `cors`), JSON parser, `/api` routes, error handler.
- `server/routes/index.ts` — Health check and domain router mounting.
- `server/models/index.ts` — All Mongoose schemas and indexes.
- `server/seed/seedDatabase.ts` — Idempotent seed initialization.
- `tests/integration/api.test.ts` — End-to-end API & MongoDB test suite.
