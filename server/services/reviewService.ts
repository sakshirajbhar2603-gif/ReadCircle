import { LIMITS } from '../constants/index.ts';
import type { UserDoc } from '../models/index.ts';
import { bookRepository } from '../repositories/bookRepository.ts';
import { reviewRepository } from '../repositories/reviewRepository.ts';
import { socialRepository } from '../repositories/socialRepository.ts';
import { generateId } from '../utils/crypto.ts';
import { ForbiddenError, NotFoundError } from '../utils/errors.ts';
import { computeBookStats, serializeReview } from './bookService.ts';

export const reviewService = {
  async listCommunityReviews(viewerId?: string) {
    const blockedIds = viewerId ? await socialRepository.getBlockedTargetIds(viewerId) : [];
    const reviews = await reviewRepository.findRecentCommunity(
      LIMITS.COMMUNITY_REVIEWS_LIMIT,
      blockedIds
    );
    const bookIds = Array.from(new Set(reviews.map((r) => r.bookId)));
    const books = await bookRepository.findByIds(bookIds);
    const bookMap = new Map(books.map((b) => [b.id, b]));

    return {
      reviews: reviews.map((r) =>
        serializeReview(r, bookMap.get(r.bookId)?.title || r.bookId, viewerId)
      ),
    };
  },

  async publishReview(
    user: UserDoc,
    bookId: string,
    input: { rating: number; body: string; hasSpoiler: boolean; spoilerNote: string }
  ) {
    const book = await bookRepository.findById(bookId);
    if (!book) {
      throw new NotFoundError('Book not found.');
    }

    const spoilerNote = input.hasSpoiler
      ? input.spoilerNote || 'contains plot spoilers'
      : undefined;

    let review = await reviewRepository.findPublishedByUserAndBook(user.id, bookId);
    if (review) {
      review.rating = input.rating;
      review.body = input.body;
      review.hasSpoiler = input.hasSpoiler;
      review.spoilerNote = spoilerNote;
      review.authorName = user.displayName;
      review = await reviewRepository.save(review);
    } else {
      review = await reviewRepository.create({
        id: generateId('rev'),
        bookId,
        userId: user.id,
        authorName: user.displayName,
        rating: input.rating,
        body: input.body,
        hasSpoiler: input.hasSpoiler,
        spoilerNote,
      });
    }

    const statsMap = await reviewRepository.getStatsByBookIds([book.id]);
    const updatedBook = computeBookStats(book, statsMap.get(book.id));

    return {
      review: serializeReview(review, book.title, user.id),
      book: updatedBook,
    };
  },

  async deleteReview(reviewId: string, actor: UserDoc, modUnlocked?: boolean) {
    const review = await reviewRepository.findPublishedById(reviewId);
    if (!review) {
      throw new NotFoundError('Review not found.');
    }
    const isMod = actor.role === 'moderator' || actor.role === 'admin' || Boolean(modUnlocked);
    if (review.userId !== actor.id && !isMod) {
      throw new ForbiddenError('You can only delete your own reviews.');
    }
    review.status = 'removed';
    await reviewRepository.save(review);
    return { ok: true };
  },

  async toggleHelpful(reviewId: string, userId: string) {
    const review = await reviewRepository.findPublishedById(reviewId);
    if (!review) {
      throw new NotFoundError('Review not found.');
    }

    const idx = review.likedUserIds.indexOf(userId);
    let likedByMe = false;
    if (idx === -1) {
      review.likedUserIds.push(userId);
      review.helpfulCount += 1;
      likedByMe = true;
    } else {
      review.likedUserIds.splice(idx, 1);
      review.helpfulCount = Math.max(0, review.helpfulCount - 1);
      likedByMe = false;
    }
    await reviewRepository.save(review);

    return {
      helpfulCount: review.helpfulCount,
      likedByMe,
    };
  },
};
