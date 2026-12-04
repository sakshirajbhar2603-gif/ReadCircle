import { z } from 'zod';
import { LIMITS } from '../constants/index.ts';

export const bookIdParamSchema = z.object({
  id: z.string().trim().min(1, 'Book ID is required.').max(64),
});

export const listBooksQuerySchema = z.object({
  q: z.string().trim().max(LIMITS.SEARCH_QUERY_MAX).optional().default(''),
  genre: z.string().trim().max(32).toLowerCase().optional().default(''),
  sort: z.string().trim().max(24).toLowerCase().optional().default('relevance'),
  page: z.coerce.number().int().min(1).catch(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(LIMITS.BOOKS_PAGE_LIMIT_MAX)
    .catch(LIMITS.BOOKS_PAGE_LIMIT_DEFAULT),
});
