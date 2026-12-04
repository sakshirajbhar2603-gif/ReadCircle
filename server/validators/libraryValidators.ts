import { z } from 'zod';

export const libraryBookParamSchema = z.object({
  bookId: z.string().trim().min(1, 'Book ID is required.').max(64),
});

export const upsertLibrarySchema = z.object({
  status: z.enum(['reading', 'want', 'read'], 'Invalid reading status.'),
  currentPage: z.number('Page progress must be a number.').optional(),
});
