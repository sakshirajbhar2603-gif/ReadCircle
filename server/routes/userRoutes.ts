import { Router } from 'express';
import { userController } from '../controllers/userController.ts';
import { asyncHandler } from '../middlewares/asyncHandler.ts';
import { attachOptionalAuth, requireAuth } from '../middlewares/auth.ts';
import { createRateLimiter } from '../middlewares/rateLimit.ts';
import { validateRequest } from '../middlewares/validate.ts';
import {
  deleteAccountSchema,
  updatePreferencesSchema,
  updateProfileSchema,
  userIdParamSchema,
} from '../validators/userValidators.ts';

const usersRouter = Router();
const profileRouter = Router();
const accountRouter = Router();

const writeLimiter = createRateLimiter('write', 40, 60 * 1000);
const authLimiter = createRateLimiter('auth', 25, 60 * 1000);

usersRouter.get('/circle', attachOptionalAuth, asyncHandler(userController.listCircle));
usersRouter.get(
  '/:userId',
  attachOptionalAuth,
  validateRequest({ params: userIdParamSchema }),
  asyncHandler(userController.getProfile)
);
usersRouter.post(
  '/:userId/follow',
  writeLimiter,
  requireAuth,
  validateRequest({ params: userIdParamSchema }),
  asyncHandler(userController.toggleFollow)
);
usersRouter.post(
  '/:userId/block',
  writeLimiter,
  requireAuth,
  validateRequest({ params: userIdParamSchema }),
  asyncHandler(userController.toggleBlock)
);

profileRouter.patch(
  '/',
  writeLimiter,
  requireAuth,
  validateRequest({ body: updateProfileSchema }),
  asyncHandler(userController.updateProfile)
);
profileRouter.patch(
  '/preferences',
  writeLimiter,
  requireAuth,
  validateRequest({ body: updatePreferencesSchema }),
  asyncHandler(userController.updatePreferences)
);

accountRouter.post(
  '/delete',
  authLimiter,
  requireAuth,
  validateRequest({ body: deleteAccountSchema }),
  asyncHandler(userController.deleteAccount)
);

export { usersRouter, profileRouter, accountRouter };
