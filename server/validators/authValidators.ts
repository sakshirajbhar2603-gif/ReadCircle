import { z } from 'zod';
import { LIMITS } from '../constants/index.ts';

export const registerSchema = z.object({
  email: z
    .string('Please enter a valid email address.')
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(LIMITS.EMAIL_MAX, 'Email address is too long.'),
  password: z
    .string('Password must be between 8 and 128 characters.')
    .min(
      LIMITS.PASSWORD_MIN,
      `Password must be between ${LIMITS.PASSWORD_MIN} and ${LIMITS.PASSWORD_MAX} characters.`
    )
    .max(
      LIMITS.PASSWORD_MAX,
      `Password must be between ${LIMITS.PASSWORD_MIN} and ${LIMITS.PASSWORD_MAX} characters.`
    ),
  displayName: z.string().trim().max(LIMITS.DISPLAY_NAME_MAX).optional().default(''),
});

export const verifyEmailSchema = z.object({
  code: z
    .string('Invalid verification code.')
    .trim()
    .min(1, 'Invalid verification code.')
    .max(16, 'Invalid verification code.'),
});

export const loginSchema = z.object({
  email: z
    .string('Please enter a valid email address and password.')
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address and password.')
    .max(LIMITS.EMAIL_MAX),
  password: z
    .string('Please enter a valid email address and password.')
    .min(1, 'Please enter a valid email address and password.'),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string('Please enter a valid email address.')
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.')
    .max(LIMITS.EMAIL_MAX),
});

export const resetPasswordSchema = z.object({
  email: z
    .string('Provide email, reset code, and a password of at least 8 characters.')
    .trim()
    .toLowerCase()
    .email('Provide email, reset code, and a password of at least 8 characters.')
    .max(LIMITS.EMAIL_MAX),
  code: z
    .string('Provide email, reset code, and a password of at least 8 characters.')
    .trim()
    .min(1, 'Provide email, reset code, and a password of at least 8 characters.')
    .max(16),
  newPassword: z
    .string('Provide email, reset code, and a password of at least 8 characters.')
    .min(
      LIMITS.PASSWORD_MIN,
      'Provide email, reset code, and a password of at least 8 characters.'
    )
    .max(LIMITS.PASSWORD_MAX),
});
