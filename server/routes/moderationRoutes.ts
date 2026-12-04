import { Router } from 'express';
import { moderationController } from '../controllers/moderationController.ts';
import { asyncHandler } from '../middlewares/asyncHandler.ts';
import {
  attachOptionalAuth,
  requireAuth,
  requireModerator,
  requireVerifiedEmail,
} from '../middlewares/auth.ts';
import { createRateLimiter } from '../middlewares/rateLimit.ts';
import { validateRequest } from '../middlewares/validate.ts';
import {
  claimAccessSchema,
  createReportSchema,
  reportIdParamSchema,
  resolveReportSchema,
  restoreUserBodySchema,
  restoreUserParamSchema,
  unlockAccessSchema,
} from '../validators/moderationValidators.ts';

const reportsRouter = Router();
const moderationRouter = Router();
const adminRouter = Router();

const authLimiter = createRateLimiter('auth', 25, 60 * 1000);
const writeLimiter = createRateLimiter('write', 40, 60 * 1000);

reportsRouter.post(
  '/',
  writeLimiter,
  requireAuth,
  requireVerifiedEmail('Please verify your email before submitting content reports.'),
  validateRequest({ body: createReportSchema }),
  asyncHandler(moderationController.submitReport)
);

moderationRouter.get(
  '/access-status',
  attachOptionalAuth,
  asyncHandler(moderationController.accessStatus)
);
moderationRouter.post(
  '/claim-access',
  authLimiter,
  attachOptionalAuth,
  validateRequest({ body: claimAccessSchema }),
  asyncHandler(moderationController.claimAccess)
);
moderationRouter.post(
  '/unlock',
  authLimiter,
  attachOptionalAuth,
  validateRequest({ body: unlockAccessSchema }),
  asyncHandler(moderationController.unlockAccess)
);
moderationRouter.get('/queue', requireModerator, asyncHandler(moderationController.queue));
moderationRouter.post(
  '/reports/:reportId/resolve',
  writeLimiter,
  requireModerator,
  validateRequest({ params: reportIdParamSchema, body: resolveReportSchema }),
  asyncHandler(moderationController.resolve)
);

adminRouter.post(
  '/users/:userId/restore',
  writeLimiter,
  requireModerator,
  validateRequest({ params: restoreUserParamSchema, body: restoreUserBodySchema }),
  asyncHandler(moderationController.restoreUser)
);

export { reportsRouter, moderationRouter, adminRouter };
