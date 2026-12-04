# Backend Implementation TODO

- [x] Inspect PRD, Architecture PDF, frontend, and existing prototype
- [x] Create `/docs` AI Context System
- [x] Install minimal backend dependencies (`mongoose`, `helmet`, `cors`, `zod`, `supertest`)
- [x] Implement config (`env`, `database`, `logger`), constants, utils (`AppError`, `crypto`, `sanitize`), and middlewares (`requestContext`, `auth`, `validate`, `rateLimit`, `errorHandler`)
- [x] Implement Mongoose models & indexes (`User`, `Book`, `LibraryEntry`, `Review`, `Follow`, `Block`, `Report`, `AuditEvent`, `RevokedToken`, `SystemConfig`)
- [x] Implement repositories & idempotent seed initializer
- [x] Implement Auth & Account Lifecycle module (`services`, `controllers`, `validators`, `routes`)
- [x] Implement Users, Profiles, Follow/Block & Settings module
- [x] Implement Books & Discovery module
- [x] Implement Personal Library & Reading Progress module
- [x] Implement Ratings, Reviews & Spoiler Controls module
- [x] Implement Reporting, Moderation & Audit module
- [x] Wire `server/app.ts` and `server.ts`, preserve frontend compatibility
- [x] Add unit & integration tests (`tests/unit`, `tests/integration`) and run full suite
- [x] Update `README.md`, `.env.example`, and sync `/docs`
- [ ] Start or provision MongoDB and rerun integration tests plus live API smoke checks; current attempt cannot connect to `127.0.0.1:27017`.
