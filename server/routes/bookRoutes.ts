import { Router } from 'express';
import { bookController } from '../controllers/bookController.ts';
import { reviewController } from '../controllers/reviewController.ts';
import { asyncHandler } from '../middlewares/asyncHandler.ts';
import {
  attachOptionalAuth,
  requireAuth,
  requireVerifiedEmail,
} from '../middlewares/auth.ts';
import { createRateLimiter } from '../middlewares/rateLimit.ts';
import { validateRequest } from '../middlewares/validate.ts';
import { bookIdParamSchema, listBooksQuerySchema } from '../validators/bookValidators.ts';
import { bookReviewParamSchema, publishReviewSchema } from '../validators/reviewValidators.ts';

const booksRouter = Router();
const writeLimiter = createRateLimiter('write', 40, 60 * 1000);

booksRouter.get(
  '/',
  attachOptionalAuth,
  validateRequest({ query: listBooksQuerySchema }),
  asyncHandler(bookController.list)
);
booksRouter.get(
  '/:id',
  attachOptionalAuth,
  validateRequest({ params: bookIdParamSchema }),
  asyncHandler(bookController.detail)
);
booksRouter.post(
  '/:bookId/reviews',
  writeLimiter,
  requireAuth,
  requireVerifiedEmail('Please verify your email address before publishing reviews.'),
  validateRequest({ params: bookReviewParamSchema, body: publishReviewSchema }),
  asyncHandler(reviewController.publish)
);

export { booksRouter };
