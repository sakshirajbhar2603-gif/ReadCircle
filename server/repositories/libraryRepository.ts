import { LibraryEntryModel, type LibraryEntryDoc } from '../models/index.ts';
import type { ReadingStatus } from '../../src/types/readcircle.ts';

export const libraryRepository = {
  async findByUserId(userId: string): Promise<LibraryEntryDoc[]> {
    return LibraryEntryModel.find({ userId }).sort({ updatedAt: -1 });
  },

  async findByUserAndBook(userId: string, bookId: string): Promise<LibraryEntryDoc | null> {
    return LibraryEntryModel.findOne({ userId, bookId });
  },

  async countByUserId(userId: string): Promise<number> {
    return LibraryEntryModel.countDocuments({ userId });
  },

  async countByUserIds(userIds: string[]): Promise<Map<string, number>> {
    if (userIds.length === 0) return new Map();
    const rows = await LibraryEntryModel.aggregate<{ _id: string; count: number }>([
      { $match: { userId: { $in: userIds } } },
      { $group: { _id: '$userId', count: { $sum: 1 } } },
    ]);
    return new Map(rows.map((r) => [r._id, r.count]));
  },

  async upsertEntry(params: {
    id: string;
    userId: string;
    bookId: string;
    status: ReadingStatus;
    currentPage: number;
    completedAt?: Date;
  }): Promise<LibraryEntryDoc> {
    const existing = await LibraryEntryModel.findOne({
      userId: params.userId,
      bookId: params.bookId,
    });
    if (existing) {
      existing.status = params.status;
      existing.currentPage = params.currentPage;
      if (params.status === 'read' && !existing.completedAt) {
        existing.completedAt = params.completedAt || new Date();
      }
      return existing.save();
    }
    return LibraryEntryModel.create({
      id: params.id,
      userId: params.userId,
      bookId: params.bookId,
      status: params.status,
      currentPage: params.currentPage,
      completedAt: params.status === 'read' ? params.completedAt || new Date() : undefined,
    });
  },

  async deleteByUserAndBook(userId: string, bookId: string): Promise<boolean> {
    const result = await LibraryEntryModel.deleteOne({ userId, bookId });
    return (result.deletedCount || 0) > 0;
  },

  async deleteAllByUserId(userId: string): Promise<void> {
    await LibraryEntryModel.deleteMany({ userId });
  },
};
