import { BookModel, type BookDoc } from '../models/index.ts';
import { escapeRegex } from '../utils/sanitize.ts';

export interface BookSearchFilter {
  q?: string;
  genre?: string;
}

export const bookRepository = {
  async findById(id: string): Promise<BookDoc | null> {
    return BookModel.findOne({ id });
  },

  async findByIds(ids: string[]): Promise<BookDoc[]> {
    if (ids.length === 0) return [];
    return BookModel.find({ id: { $in: ids } });
  },

  async findMatching(filter: BookSearchFilter): Promise<BookDoc[]> {
    const query: Record<string, unknown> = {};
    if (filter.genre && filter.genre !== 'all') {
      query.genreSlug = filter.genre;
    }
    if (filter.q) {
      const safeRegex = new RegExp(escapeRegex(filter.q), 'i');
      query.$or = [
        { title: safeRegex },
        { author: safeRegex },
        { genreLabel: safeRegex },
        { genreSlug: safeRegex },
      ];
    }
    return BookModel.find(query);
  },
};
