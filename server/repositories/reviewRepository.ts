import { ReviewModel, type ReviewDoc } from '../models/index.ts';

export interface BookReviewStats {
  count: number;
  sum: number;
}

export const reviewRepository = {
  async findPublishedById(id: string): Promise<ReviewDoc | null> {
    return ReviewModel.findOne({ id, status: 'published' });
  },

  async findAnyById(id: string): Promise<ReviewDoc | null> {
    return ReviewModel.findOne({ id });
  },

  async findPublishedByBook(bookId: string, excludedUserIds: string[] = []): Promise<ReviewDoc[]> {
    const query: Record<string, unknown> = { bookId, status: 'published' };
    if (excludedUserIds.length > 0) {
      query.userId = { $nin: excludedUserIds };
    }
    return ReviewModel.find(query).sort({ createdAt: -1 });
  },

  async findPublishedByUserAndBook(userId: string, bookId: string): Promise<ReviewDoc | null> {
    return ReviewModel.findOne({ userId, bookId, status: 'published' });
  },

  async findPublishedByUserAndBooks(userId: string, bookIds: string[]): Promise<ReviewDoc[]> {
    if (bookIds.length === 0) return [];
    return ReviewModel.find({ userId, bookId: { $in: bookIds }, status: 'published' });
  },

  async findRecentCommunity(limit: number, excludedUserIds: string[] = []): Promise<ReviewDoc[]> {
    const query: Record<string, unknown> = { status: 'published' };
    if (excludedUserIds.length > 0) {
      query.userId = { $nin: excludedUserIds };
    }
    return ReviewModel.find(query).sort({ createdAt: -1 }).limit(limit);
  },

  async getStatsByBookIds(bookIds: string[]): Promise<Map<string, BookReviewStats>> {
    if (bookIds.length === 0) return new Map();
    const rows = await ReviewModel.aggregate<{ _id: string; count: number; sum: number }>([
      { $match: { bookId: { $in: bookIds }, status: 'published' } },
      { $group: { _id: '$bookId', count: { $sum: 1 }, sum: { $sum: '$rating' } } },
    ]);
    return new Map(rows.map((r) => [r._id, { count: r.count, sum: r.sum }]));
  },

  async create(input: {
    id: string;
    bookId: string;
    userId: string;
    authorName: string;
    rating: number;
    body: string;
    hasSpoiler: boolean;
    spoilerNote?: string;
  }): Promise<ReviewDoc> {
    return ReviewModel.create({
      ...input,
      status: 'published',
      helpfulCount: 0,
      likedUserIds: [],
    });
  },

  async save(review: ReviewDoc): Promise<ReviewDoc> {
    return review.save();
  },

  async updateAuthorName(userId: string, displayName: string): Promise<void> {
    await ReviewModel.updateMany({ userId }, { $set: { authorName: displayName } });
  },

  async markRemovedById(reviewId: string): Promise<void> {
    await ReviewModel.updateOne({ id: reviewId }, { $set: { status: 'removed' } });
  },
};
