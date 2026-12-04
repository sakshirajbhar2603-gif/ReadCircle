import type { BookDoc, LibraryEntryDoc, ReviewDoc } from '../models/index.ts';
import { bookRepository } from '../repositories/bookRepository.ts';
import { libraryRepository } from '../repositories/libraryRepository.ts';
import { reviewRepository, type BookReviewStats } from '../repositories/reviewRepository.ts';
import { socialRepository } from '../repositories/socialRepository.ts';
import { NotFoundError } from '../utils/errors.ts';
import type { Book, LibraryEntry, Review } from '../../src/types/readcircle.ts';

export function computeBookStats(book: BookDoc, stats?: BookReviewStats): Book {
  const reviewCount = stats?.count ?? 0;
  const sumNew = stats?.sum ?? 0;
  const totalCount = book.baseRatingCount + reviewCount;
  const totalScore = book.baseRating * book.baseRatingCount + sumNew;
  const aggregateRating =
    totalCount > 0 ? Math.round((totalScore / totalCount) * 10) / 10 : book.baseRating;

  return {
    id: book.id,
    title: book.title,
    author: book.author,
    genreSlug: book.genreSlug,
    genreLabel: book.genreLabel,
    totalPages: book.totalPages,
    publishedYear: book.publishedYear,
    description: book.description,
    coverUrl: book.coverUrl,
    baseRating: book.baseRating,
    baseRatingCount: book.baseRatingCount,
    aggregateRating,
    ratingCount: totalCount,
    reviewCount,
  };
}

export function serializeLibraryEntry(entry: LibraryEntryDoc, book?: Book): LibraryEntry {
  return {
    id: entry.id,
    userId: entry.userId,
    bookId: entry.bookId,
    status: entry.status,
    currentPage: entry.currentPage,
    updatedAt: entry.updatedAt.toISOString(),
    ...(entry.completedAt ? { completedAt: entry.completedAt.toISOString() } : {}),
    ...(book ? { book } : {}),
  };
}

export function serializeReview(
  review: ReviewDoc,
  bookTitle: string,
  viewerId?: string
): Review {
  return {
    id: review.id,
    bookId: review.bookId,
    bookTitle,
    userId: review.userId,
    authorName: review.authorName,
    rating: review.rating,
    body: review.body,
    hasSpoiler: review.hasSpoiler,
    spoilerNote: review.spoilerNote,
    status: review.status,
    helpfulCount: review.helpfulCount,
    likedByMe: viewerId ? review.likedUserIds.includes(viewerId) : false,
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt?.toISOString(),
  };
}

export const bookService = {
  async listBooks(
    query: { q: string; genre: string; sort: string; page: number; limit: number },
    viewerId?: string
  ) {
    const matchedBooks = await bookRepository.findMatching({
      q: query.q,
      genre: query.genre,
    });

    const bookIds = matchedBooks.map((b) => b.id);
    const [statsMap, userEntries] = await Promise.all([
      reviewRepository.getStatsByBookIds(bookIds),
      viewerId ? libraryRepository.findByUserId(viewerId) : Promise.resolve([]),
    ]);

    const entryMap = new Map(userEntries.map((e) => [e.bookId, e]));

    let items: Book[] = matchedBooks.map((book) => {
      const withStats = computeBookStats(book, statsMap.get(book.id));
      const entry = entryMap.get(book.id);
      return {
        ...withStats,
        userLibraryEntry: entry ? serializeLibraryEntry(entry) : null,
      };
    });

    if (query.sort === 'rating') {
      items.sort((a, b) => (b.aggregateRating || 0) - (a.aggregateRating || 0));
    } else if (query.sort === 'title') {
      items.sort((a, b) => a.title.localeCompare(b.title));
    }

    const total = items.length;
    const start = (query.page - 1) * query.limit;
    const paged = items.slice(start, start + query.limit);

    return {
      books: paged,
      total,
      page: query.page,
      limit: query.limit,
      hasMore: start + paged.length < total,
    };
  },

  async getBookDetail(bookId: string, viewerId?: string) {
    const book = await bookRepository.findById(bookId);
    if (!book) {
      throw new NotFoundError('Book not found in catalogue.');
    }

    const blockedIds = viewerId ? await socialRepository.getBlockedTargetIds(viewerId) : [];

    const [reviews, statsMap, userEntry] = await Promise.all([
      reviewRepository.findPublishedByBook(book.id, blockedIds),
      reviewRepository.getStatsByBookIds([book.id]),
      viewerId ? libraryRepository.findByUserAndBook(viewerId, book.id) : Promise.resolve(null),
    ]);

    const withStats = computeBookStats(book, statsMap.get(book.id));
    return {
      book: {
        ...withStats,
        userLibraryEntry: userEntry ? serializeLibraryEntry(userEntry) : null,
      },
      reviews: reviews.map((r) => serializeReview(r, book.title, viewerId)),
    };
  },
};
