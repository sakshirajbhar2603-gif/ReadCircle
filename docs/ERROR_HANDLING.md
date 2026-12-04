# Error Handling Standard

All backend errors pass through `server/middlewares/errorHandler.ts` using `AppError` subclasses (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `TooManyRequestsError`).

## Response Shape
```json
{
  "success": false,
  "error": "Human-readable error message",
  "message": "Human-readable error message",
  "code": "VALIDATION_ERROR",
  "errors": [
    { "field": "email", "message": "Please enter a valid email address." }
  ],
  "requestId": "req_..."
}
```
- `error` is included for full compatibility with `src/context/AppContext.tsx` (`data.error`).
- Stack traces and internal Mongoose/Mongo error details are **never** returned to clients in production.
- Mongoose duplicate key errors (`11000`) map to `409 Conflict`; Mongoose validation/cast errors map to `400 Bad Request`.
