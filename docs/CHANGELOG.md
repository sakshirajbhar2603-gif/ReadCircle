# Changelog

## [2026-12-04] Backend verification
Verified:
- `npm run lint` passes.
- `npm run build` passes.
- Unit tests pass (6 assertions across crypto and domain rules).
Pending:
- MongoDB integration suite and live server checks could not run because MongoDB is unavailable at `127.0.0.1:27017`.

## [2026-12-04]
Added:
- `/docs` persistent AI context system (`CONTEXT.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `API_CONTRACT.md`, `DATABASE.md`, `DECISIONS.md`, `BUSINESS_RULES.md`, `SECURITY.md`, `ERROR_HANDLING.md`, `VALIDATION.md`, `TESTING.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, `TODO.md`).
- Modular backend architecture under `server/` (`config`, `constants`, `models`, `repositories`, `services`, `controllers`, `routes`, `middlewares`, `validators`, `utils`, `seed`).
- MongoDB/Mongoose persistence for all 10 collections with unique/query/TTL indexes and idempotent seed initialization.
- Zod input validation, Helmet security headers, CORS allowlist, request correlation IDs, structured redacting logger, and centralized `AppError` handler.
- Unit tests (`tests/unit/crypto.test.ts`, `tests/unit/domain.test.ts`) and API integration tests (`tests/integration/api.test.ts`).
Changed:
- Replaced prototype monolithic `server/routes.ts`, `server/security.ts`, and `server/store.ts` with modular MongoDB-backed layers while preserving all frontend `/api/*` contracts.
- Updated `.env.example` and `README.md` with MongoDB, session security, and test documentation.
