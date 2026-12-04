import { Router } from 'express';
import { authController } from '../controllers/authController.ts';
import { asyncHandler } from '../middlewares/asyncHandler.ts';
import { attachOptionalAuth, requireAuth } from '../middlewares/auth.ts';
import { createRateLimiter } from '../middlewares/rateLimit.ts';
import { validateRequest } from '../middlewares/validate.ts';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/authValidators.ts';

const authRouter = Router();
const authLimiter = createRateLimiter('auth', 25, 60 * 1000);

authRouter.get('/me', attachOptionalAuth, asyncHandler(authController.me));
authRouter.post('/demo', authLimiter, asyncHandler(authController.demo));
authRouter.post(
  '/register',
  authLimiter,
  validateRequest({ body: registerSchema }),
  asyncHandler(authController.register)
);
authRouter.post(
  '/verify-email',
  authLimiter,
  requireAuth,
  validateRequest({ body: verifyEmailSchema }),
  asyncHandler(authController.verifyEmail)
);
authRouter.post(
  '/resend-verification',
  authLimiter,
  requireAuth,
  asyncHandler(authController.resendVerification)
);
authRouter.post(
  '/login',
  authLimiter,
  validateRequest({ body: loginSchema }),
  asyncHandler(authController.login)
);
authRouter.post(
  '/forgot-password',
  authLimiter,
  validateRequest({ body: forgotPasswordSchema }),
  asyncHandler(authController.forgotPassword)
);
authRouter.post(
  '/reset-password',
  authLimiter,
  validateRequest({ body: resetPasswordSchema }),
  asyncHandler(authController.resetPassword)
);
authRouter.post('/logout', attachOptionalAuth, asyncHandler(authController.logout));

export { authRouter };
