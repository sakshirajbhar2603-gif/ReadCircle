import { bookRepository } from '../repositories/bookRepository.ts';
import { libraryRepository } from '../repositories/libraryRepository.ts';
import { reviewRepository } from '../repositories/reviewRepository.ts';
import { generateId } from '../utils/crypto.ts';
import { NotFoundError, ValidationError } from '../utils/errors.ts';
import { computeBookStats, serializeLibraryEntry } from './bookService.ts';
import type { ReadingStatus } from '../../src/types/readcircle.ts';

export function normalizeStatusTransition(
  status: ReadingStatus,
  currentPage: number,
  totalPages: number
): { status: ReadingStatus; currentPage: number } {
  const clamped = Math.max(0, Math.min(totalPages, Math.floor(currentPage)));
  if (status === 'read') {
    return { status: 'read', currentPage: totalPages };
  }
  if (status === 'want') {
    return { status: 'want', currentPage: clamped };
  }
  return { status: 'reading', currentPage: clamped };
}

export const libraryService = {
  async getUserLibrary(userId: string) {
    const entries = await libraryRepository.findByUserId(userId);
    const bookIds = entries.map((e) => e.bookId);

    const [books, statsMap, userReviews] = await Promise.all([
      bookRepository.findByIds(bookIds),
      reviewRepository.getStatsByBookIds(bookIds),
      reviewRepository.findPublishedByUserAndBooks(userId, bookIds),
    ]);

    const bookMap = new Map(books.map((b) => [b.id, b]));
    const reviewMap = new Map(userReviews.map((r) => [r.bookId, r]));

    return {
      entries: entries.map((entry) => {
        const bookDoc = bookMap.get(entry.bookId);
        const book = bookDoc ? computeBookStats(bookDoc, statsMap.get(bookDoc.id)) : undefined;
        const userReview = reviewMap.get(entry.bookId);
        return {
          ...serializeLibraryEntry(entry, book),
          userRating: userReview ? userReview.rating : null,
        };
      }),
    };
  },

  async upsertEntry(
    userId: string,
    bookId: string,
    input: { status: ReadingStatus; currentPage?: number }
  ) {
    const book = await bookRepository.findById(bookId);
    if (!book) {
      throw new NotFoundError('Book not found.');
    }

    const existing = await libraryRepository.findByUserAndBook(userId, bookId);
    let requestedPage = existing ? existing.currentPage : 0;

    if (input.currentPage !== undefined) {
      if (
        !Number.isFinite(input.currentPage) ||
        input.currentPage < 0 ||
        input.currentPage > book.totalPages
      ) {
        throw new ValidationError(`Page progress must be between 0 and ${book.totalPages}.`);
      }
      requestedPage = Math.floor(input.currentPage);
    }

    const normalized = normalizeStatusTransition(input.status, requestedPage, book.totalPages);
    const entry = await libraryRepository.upsertEntry({
      id: existing ? existing.id : generateId('lib'),
      userId,
      bookId,
      status: normalized.status,
      currentPage: normalized.currentPage,
      completedAt: normalized.status === 'read' ? new Date() : undefined,
    });

    const statsMap = await reviewRepository.getStatsByBookIds([book.id]);
    const bookWithStats = computeBookStats(book, statsMap.get(book.id));
    return { entry: serializeLibraryEntry(entry, bookWithStats) };
  },

  async removeEntry(userId: string, bookId: string) {
    const deleted = await libraryRepository.deleteByUserAndBook(userId, bookId);
    if (!deleted) {
      throw new NotFoundError('Book was not found in your library.');
    }
    return { ok: true };
  },
};
