import { z } from 'zod';
import { LIMITS } from '../constants/index.ts';

export const userIdParamSchema = z.object({
  userId: z.string().trim().min(1, 'User ID is required.').max(64),
});

export const updateProfileSchema = z.object({
  displayName: z
    .string(`Display name must be at least ${LIMITS.DISPLAY_NAME_MIN} characters.`)
    .trim()
    .min(
      LIMITS.DISPLAY_NAME_MIN,
      `Display name must be at least ${LIMITS.DISPLAY_NAME_MIN} characters.`
    )
    .max(
      LIMITS.DISPLAY_NAME_MAX,
      `Display name must be at most ${LIMITS.DISPLAY_NAME_MAX} characters.`
    ),
  bio: z.string().trim().max(LIMITS.BIO_MAX).optional().default(''),
  city: z.string().trim().max(LIMITS.CITY_MAX).optional().default(''),
});

export const updatePreferencesSchema = z.object({
  publicShelves: z.boolean().optional(),
  hideSpoilersByDefault: z.boolean().optional(),
});

export const deleteAccountSchema = z.object({
  password: z.string().optional().default(''),
  confirmText: z.string().trim().max(40).optional().default(''),
});
