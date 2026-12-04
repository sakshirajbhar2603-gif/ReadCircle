import { Router } from 'express';
import { libraryController } from '../controllers/libraryController.ts';
import { asyncHandler } from '../middlewares/asyncHandler.ts';
import { requireAuth } from '../middlewares/auth.ts';
import { createRateLimiter } from '../middlewares/rateLimit.ts';
import { validateRequest } from '../middlewares/validate.ts';
import {
  libraryBookParamSchema,
  upsertLibrarySchema,
} from '../validators/libraryValidators.ts';

const libraryRouter = Router();
const writeLimiter = createRateLimiter('write', 40, 60 * 1000);

libraryRouter.get('/', requireAuth, asyncHandler(libraryController.list));
libraryRouter.put(
  '/:bookId',
  writeLimiter,
  requireAuth,
  validateRequest({ params: libraryBookParamSchema, body: upsertLibrarySchema }),
  asyncHandler(libraryController.upsert)
);
libraryRouter.delete(
  '/:bookId',
  writeLimiter,
  requireAuth,
  validateRequest({ params: libraryBookParamSchema }),
  asyncHandler(libraryController.remove)
);

export { libraryRouter };
