import { Router } from 'express';
import { reviewController } from '../controllers/reviewController.ts';
import { asyncHandler } from '../middlewares/asyncHandler.ts';
import { attachOptionalAuth, requireAuth } from '../middlewares/auth.ts';
import { createRateLimiter } from '../middlewares/rateLimit.ts';
import { validateRequest } from '../middlewares/validate.ts';
import { reviewIdParamSchema } from '../validators/reviewValidators.ts';

const reviewsRouter = Router();
const writeLimiter = createRateLimiter('write', 40, 60 * 1000);

reviewsRouter.get('/community', attachOptionalAuth, asyncHandler(reviewController.community));
reviewsRouter.delete(
  '/:reviewId',
  writeLimiter,
  requireAuth,
  validateRequest({ params: reviewIdParamSchema }),
  asyncHandler(reviewController.remove)
);
reviewsRouter.post(
  '/:reviewId/helpful',
  writeLimiter,
  requireAuth,
  validateRequest({ params: reviewIdParamSchema }),
  asyncHandler(reviewController.toggleHelpful)
);

export { reviewsRouter };
