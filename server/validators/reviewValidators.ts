import { z } from 'zod';
import { LIMITS } from '../constants/index.ts';

export const reviewIdParamSchema = z.object({
  reviewId: z.string().trim().min(1, 'Review ID is required.').max(64),
});

export const bookReviewParamSchema = z.object({
  bookId: z.string().trim().min(1, 'Book ID is required.').max(64),
});

export const publishReviewSchema = z.object({
  rating: z
    .number('Rating must be between 1 and 5 stars.')
    .min(1, 'Rating must be between 1 and 5 stars.')
    .max(5, 'Rating must be between 1 and 5 stars.'),
  body: z
    .string('Please write at least a brief review before publishing.')
    .trim()
    .min(LIMITS.REVIEW_BODY_MIN, 'Please write at least a brief review before publishing.')
    .max(LIMITS.REVIEW_BODY_MAX, `Review must be at most ${LIMITS.REVIEW_BODY_MAX} characters.`),
  hasSpoiler: z.boolean().optional().default(false),
  spoilerNote: z.string().trim().max(LIMITS.SPOILER_NOTE_MAX).optional().default(''),
});
