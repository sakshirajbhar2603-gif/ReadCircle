# Deployment & Operations

## Environment Variables
See `.env.example`:
- `NODE_ENV`: `development` | `production` | `test`
- `PORT`: HTTP server port (default `3000`)
- `MONGODB_URI`: MongoDB connection string (default `mongodb://127.0.0.1:27017/readcircle`)
- `SESSION_SECRET`: Strong random secret (>=32 chars) for HMAC-SHA256 session tokens (required in production)
- `APP_URL`: Public frontend/origin URL for CORS allowlist (optional)
- `MODERATOR_PASSCODE`: Passcode for unlocking `/moderation` workspace (optional; if unset, first-time claim via UI sets hashed passcode in DB)
- `EXPOSE_DEV_EMAIL_HINTS`: Set `'true'` in local dev to include verification/reset codes in responses when no SMTP provider is configured (automatically disabled in `production`)
- `GEMINI_API_KEY`: Reserved for future non-MVP AI capabilities (not required for MVP backend)

## Development
```bash
npm install
npm run dev
```
Runs `tsx server.ts` with Vite middleware and connects to `MONGODB_URI`.

## Production Build & Start
```bash
npm run lint
npm run build
NODE_ENV=production node --experimental-strip-types server.ts
```
(Or compile/run via `tsx server.ts` with `NODE_ENV=production`.)

## Health Check & Logging
- `GET /api/health` checks Express + MongoDB readiness (`200` when connected, `503` when DB disconnected).
- Structured JSON logs include `timestamp`, `level`, `requestId`, `method`, `path`, `statusCode`, `durationMs` without sensitive headers or payloads.
