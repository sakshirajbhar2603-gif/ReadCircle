import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeStatusTransition } from '../../server/services/libraryService.ts';
import { computeBookStats } from '../../server/services/bookService.ts';
import { escapeRegex, isValidEmail } from '../../server/utils/sanitize.ts';
import type { BookDoc } from '../../server/models/index.ts';

describe('domain rules', () => {
  it('normalizes reading status transitions and clamps page bounds', () => {
    assert.deepEqual(normalizeStatusTransition('read', 50, 280), {
      status: 'read',
      currentPage: 280,
    });
    assert.deepEqual(normalizeStatusTransition('reading', 999, 280), {
      status: 'reading',
      currentPage: 280,
    });
    assert.deepEqual(normalizeStatusTransition('want', -10, 280), {
      status: 'want',
      currentPage: 0,
    });
  });

  it('computes aggregate book rating accurately from base + published reviews', () => {
    const mockBook = {
      id: 'test-book',
      title: 'Test',
      author: 'Author',
      genreSlug: 'fiction',
      genreLabel: 'Literary Fiction',
      totalPages: 200,
      publishedYear: 2020,
      description: 'Desc',
      baseRating: 4.0,
      baseRatingCount: 4,
    } as BookDoc;

    const stats = computeBookStats(mockBook, { count: 2, sum: 10 });
    assert.equal(stats.ratingCount, 6);
    assert.equal(stats.reviewCount, 2);
    assert.equal(stats.aggregateRating, 4.3);
  });

  it('escapes regex special characters and validates emails', () => {
    assert.equal(escapeRegex('a+b*(c)?'), 'a\\+b\\*\\(c\\)\\?');
    assert.equal(isValidEmail('reader@example.in'), true);
    assert.equal(isValidEmail('not-an-email'), false);
  });
});
