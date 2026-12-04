# ReadCircle

A social reading and book discovery platform built with React, TypeScript, Node.js, Express, and MongoDB.

## Tech Stack
- **Frontend:** React 19, Vite 8, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express, Mongoose (MongoDB), Zod, Helmet, CORS
- **Testing:** `node:test`, `tsx`, `supertest`

## Requirements
- Node.js 22+
- MongoDB running locally (default `mongodb://127.0.0.1:27017/readcircle`) or via `MONGODB_URI`

## Installation & Environment Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure variables (`MONGODB_URI`, `SESSION_SECRET`, etc.).

## Running Locally
```bash
npm run dev
```
Starts the Express API and Vite frontend server on `http://localhost:3000`. Seed data (curated books, demo accounts, initial library/reviews/moderation queue) is initialized automatically if MongoDB is empty.

## Scripts
- `npm run dev` — Start development server (`tsx server.ts`)
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)
- `npm run build` — Build frontend bundle (`vite build`)
- `npm test` — Run unit and MongoDB API integration tests

## Architecture & API Documentation
All persistent architecture, requirements, API contracts, database schemas, security rules, and decision logs live in [docs/](docs/CONTEXT.md).

## Project Structure
```text
server.ts             # Application bootstrap & graceful shutdown
server/
  app.ts              # Express app configuration (Helmet, CORS, routes, error handler)
  config/             # Environment, MongoDB connection, structured logger
  constants/          # Shared limits and error codes
  controllers/        # HTTP request/response adapters
  middlewares/        # Auth, RBAC, Zod validation, rate limiting, error handling
  models/             # Mongoose schemas & indexes
  repositories/       # Scoped MongoDB data access
  routes/             # Express route definitions (/api/*)
  seed/               # Idempotent curated catalogue & demo seed
  services/           # Business logic & domain rules
  utils/              # Crypto/token helpers, error classes, sanitization
  validators/         # Zod request schemas
src/                  # React frontend application
tests/                # Unit and API integration tests
docs/                 # Persistent AI/developer context & API contract
```

## Deployment
1. Deploy the Express backend as a web service and set `NODE_ENV=production`, `MONGODB_URI`, a strong `SESSION_SECRET` (32+ chars), and `APP_URL` to the frontend origin.
2. For a separately hosted Vercel frontend, set `VITE_API_BASE_URL` to the backend origin (for example, `https://readcircle-api.onrender.com`) before building. Redeploy after changing it.
3. Set `VITE_API_BASE_URL` to empty when the frontend and backend share one origin.
4. Run `npm run lint && npm run build` and verify the backend `GET /api/health` returns `200` with `"database": "connected"`.
