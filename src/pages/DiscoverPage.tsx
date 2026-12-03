import React, { useCallback, useEffect, useState } from 'react';
import { AppFooter, ReaderHeader } from '../components/AppShell.tsx';
import { BookCover } from '../components/ResilientMedia.tsx';
import { useApp } from '../context/AppContext.tsx';
import type { Book } from '../types/readcircle.ts';

export const DiscoverPage: React.FC = () => {
  const { searchParams, user, navigate, apiFetch, showToast } = useApp();
  const initialQ = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(initialQ);
  const [submittedQuery, setSubmittedQuery] = useState(initialQ);
  const [genre, setGenre] = useState('all');
  const [sort, setSort] = useState('relevance');
  const [page, setPage] = useState(1);

  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchCatalogue = useCallback(
    async (pageNum: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const params = new URLSearchParams({
          q: submittedQuery,
          genre,
          sort,
          page: String(pageNum),
          limit: '5',
        });
        const res = await apiFetch<{
          books: Book[];
          total: number;
          hasMore: boolean;
        }>(`/api/books?${params.toString()}`);

        setBooks((prev) => {
          if (!append) return res.books;
          const seen = new Set(prev.map((b) => b.id));
          return [...prev, ...res.books.filter((b) => !seen.has(b.id))];
        });
        setTotal(res.total);
        setHasMore(res.hasMore);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not load catalogue');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [apiFetch, genre, showToast, sort, submittedQuery]
  );

  useEffect(() => {
    setPage(1);
    fetchCatalogue(1, false);
  }, [fetchCatalogue]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchCatalogue(nextPage, true);
  };

  const handleShelfToggle = async (book: Book) => {
    if (!user) {
      showToast('Sign in to add books to your reading shelf');
      navigate('/auth?mode=signin');
      return;
    }
    const existing = book.userLibraryEntry;
    try {
      if (existing) {
        await apiFetch(`/api/library/${book.id}`, { method: 'DELETE' });
        showToast(`Removed "${book.title}" from shelf`);
        setBooks((prev) =>
          prev.map((b) => (b.id === book.id ? { ...b, userLibraryEntry: null } : b))
        );
      } else {
        const res = await apiFetch<{ entry: Book['userLibraryEntry'] }>(
          `/api/library/${book.id}`,
          {
            method: 'PUT',
            body: JSON.stringify({ status: 'want', currentPage: 0 }),
          }
        );
        showToast(`Saved "${book.title}" to Want to Read`);
        setBooks((prev) =>
          prev.map((b) => (b.id === book.id ? { ...b, userLibraryEntry: res.entry } : b))
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update shelf');
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSubmittedQuery('');
    setGenre('all');
    setSort('relevance');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <ReaderHeader
        activeNav="discover"
        initialQuery={searchInput}
        onSearchSubmit={(q) => {
          setSearchInput(q);
          setSubmittedQuery(q);
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Search & Filter Controls */}
        <section aria-labelledby="search-page-title" className="flex flex-col gap-gutter-md">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h1 id="search-page-title" className="font-headline text-headline-lg text-light-on-surface">
                Discover Books
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                Showing {books.length} of {total} {total === 1 ? 'title' : 'titles'}
                {submittedQuery ? ` for "${submittedQuery}"` : ' in the catalogue'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <label htmlFor="sort-select" className="font-label text-label-md text-light-on-surface-variant">
                Sort by
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-1.5 font-label text-label-md text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                <option value="relevance">Relevance</option>
                <option value="rating">Highest rated</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-md">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmittedQuery(searchInput.trim());
              }}
              role="search"
              className="flex flex-col sm:flex-row gap-gutter-sm"
            >
              <div className="flex-1 flex items-center rounded bg-light-surface-container-lowest border border-light-outline-variant focus-within:border-light-primary px-3 py-2 gap-gutter-sm">
                <span className="material-symbols-outlined text-light-outline text-title-md" aria-hidden="true">
                  search
                </span>
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Filter by title, author (e.g. Amitav Ghosh), or genre..."
                  className="w-full border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap"
              >
                Search catalogue
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Genre filter">
              {[
                { key: 'all', label: 'All genres' },
                { key: 'fiction', label: 'Literary Fiction' },
                { key: 'nonfiction', label: 'Non-Fiction' },
                { key: 'mythology', label: 'Mythology' },
              ].map((chip) => {
                const active = genre === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGenre(chip.key)}
                    className={`px-3 py-1.5 rounded-full border font-label text-label-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Results Grid */}
        <section aria-label="Search results" className="flex flex-col gap-gutter-lg">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-80 rounded-md bg-light-surface-container-low border border-light-outline-variant animate-pulse"
                />
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <span className="material-symbols-outlined text-headline-lg text-light-outline" aria-hidden="true">
                search_off
              </span>
              <div className="flex flex-col gap-gutter-xs max-w-md">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  No matching books found
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Try checking the spelling of the title or author, or reset your genre filter.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
              >
                Reset search &amp; filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
              {books.map((book) => {
                const entry = book.userLibraryEntry;
                const buttonLabel = entry
                  ? entry.status === 'reading'
                    ? 'Currently Reading'
                    : entry.status === 'read'
                      ? 'Finished'
                      : 'Saved to shelf'
                  : 'Want to Read';
                const buttonIcon = entry
                  ? entry.status === 'reading'
                    ? 'menu_book'
                    : 'bookmark_added'
                  : 'bookmark_add';

                return (
                  <article
                    key={book.id}
                    className="h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => navigate(`/books/${book.id}`)}
                        className="block w-full overflow-hidden rounded border border-light-outline-variant text-left"
                      >
                        <BookCover
                          src={book.coverUrl}
                          title={book.title}
                          author={book.author}
                          genre={book.genreLabel}
                          className="w-full h-56"
                        />
                      </button>
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          {book.genreLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(`/books/${book.id}`)}
                          className="text-left hover:text-light-primary"
                        >
                          <h2 className="font-headline text-headline-sm text-light-on-surface">
                            {book.title}
                          </h2>
                        </button>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {book.author}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-gutter-sm">
                      <p className="font-mono text-mono-md text-light-secondary tabular-nums">
                        {(book.aggregateRating || book.baseRating).toFixed(1)} ★ ({book.ratingCount || book.baseRatingCount}) · {book.totalPages}p
                      </p>
                      <button
                        type="button"
                        onClick={() => handleShelfToggle(book)}
                        className={`w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded border font-label text-label-lg whitespace-nowrap transition-colors ${
                          entry
                            ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                            : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-light-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          {buttonIcon}
                        </span>
                        <span>{buttonLabel}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {books.length > 0 && (
            <div className="flex items-center justify-center pt-gutter-md">
              {hasMore ? (
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="px-gutter-lg py-2.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:border-light-primary font-label text-label-lg transition-colors"
                >
                  {loadingMore ? 'Loading more titles...' : 'Load more books'}
                </button>
              ) : (
                <span className="px-gutter-lg py-2.5 rounded bg-light-surface-container-low text-light-on-surface-variant border border-light-outline-variant font-label text-label-md">
                  All {total} catalogue titles loaded
                </span>
              )}
            </div>
          )}
        </section>
      </main>

      <AppFooter />
    </div>
  );
};
