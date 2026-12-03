import React, { useCallback, useEffect, useState } from 'react';
import { AppFooter, ReaderHeader } from '../components/AppShell.tsx';
import { BookCover } from '../components/ResilientMedia.tsx';
import { useApp } from '../context/AppContext.tsx';
import type { Book, LibraryEntry, Review } from '../types/readcircle.ts';
import { formatRelativeTime } from '../utils/format.ts';

export const ReaderHomePage: React.FC = () => {
  const { user, navigate, apiFetch, showToast, openReportModal, loginAsDemo } = useApp();
  const [library, setLibrary] = useState<LibraryEntry[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const [editingProgress, setEditingProgress] = useState(false);
  const [pageDraft, setPageDraft] = useState<string>('142');
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [booksRes, reviewsRes, libRes] = await Promise.all([
        apiFetch<{ books: Book[] }>('/api/books?limit=12'),
        apiFetch<{ reviews: Review[] }>('/api/reviews/community'),
        user ? apiFetch<{ entries: LibraryEntry[] }>('/api/library') : Promise.resolve({ entries: [] }),
      ]);
      const curatedIds = ['tomb-of-sand', 'cobalt-blue', 'indica', 'palace-of-illusions'];
      const curated = booksRes.books.filter((b) => curatedIds.includes(b.id));
      const rest = booksRes.books.filter((b) => !curatedIds.includes(b.id));
      setBooks([...curated, ...rest]);
      setReviews(reviewsRes.reviews);
      setLibrary(libRes.entries);
      const readingFirst = libRes.entries.find((e) => e.status === 'reading');
      if (readingFirst) {
        setPageDraft(String(readingFirst.currentPage));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load workspace');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, showToast, user]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const readingEntries = library.filter((e) => e.status === 'reading');
  const wantEntries = library.filter((e) => e.status === 'want');
  const readEntries = library.filter((e) => e.status === 'read');
  const currentEntry = readingEntries[0];
  const currentBook = currentEntry?.book;

  const pct =
    currentEntry && currentBook && currentBook.totalPages > 0
      ? Math.round((currentEntry.currentPage / currentBook.totalPages) * 100)
      : 0;

  const handleSaveProgress = async () => {
    if (!currentEntry || !currentBook) return;
    const parsed = parseInt(pageDraft, 10);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > currentBook.totalPages) {
      showToast(`Enter a page number between 0 and ${currentBook.totalPages}`);
      return;
    }
    try {
      await apiFetch(`/api/library/${currentBook.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: parsed === currentBook.totalPages ? 'read' : 'reading',
          currentPage: parsed,
        }),
      });
      setEditingProgress(false);
      showToast(`Progress saved: page ${parsed} (${Math.round((parsed / currentBook.totalPages) * 100)}%)`);
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update progress');
    }
  };

  const handleToggleWantToRead = async (book: Book) => {
    if (!user) {
      showToast('Sign in to save books to your reading shelf');
      navigate('/auth?mode=signin');
      return;
    }
    const existing = library.find((e) => e.bookId === book.id);
    try {
      if (existing) {
        await apiFetch(`/api/library/${book.id}`, { method: 'DELETE' });
        showToast(`${book.title} removed from shelf`);
      } else {
        await apiFetch(`/api/library/${book.id}`, {
          method: 'PUT',
          body: JSON.stringify({ status: 'want', currentPage: 0 }),
        });
        showToast(`${book.title} added to Want to Read`);
      }
      await loadWorkspace();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update shelf');
    }
  };

  const visibleCuratedBooks = books
    .filter((b) => selectedGenre === 'all' || b.genreSlug === selectedGenre)
    .slice(0, 4);

  const hideSpoilersDefault = user ? user.preferences.hideSpoilersByDefault : true;

  return (
    <div className="min-h-screen flex flex-col">
      <ReaderHeader activeNav="home" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-xl flex flex-col gap-section">
        {!user && (
          <section className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                Sign in to track your personal reading shelf
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Explore the curated catalogue below or launch the demo reader workspace for Aanya Verma.
              </p>
            </div>
            <div className="flex items-center gap-gutter-sm shrink-0">
              <button
                type="button"
                onClick={async () => {
                  const ok = await loginAsDemo();
                  if (ok) showToast('Signed in as Aanya Verma');
                }}
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap"
              >
                Open Aanya demo
              </button>
              <button
                type="button"
                onClick={() => navigate('/auth?mode=signin')}
                className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg whitespace-nowrap"
              >
                Sign in
              </button>
            </div>
          </section>
        )}

        {/* Section 1: Currently Reading & Personal Snapshot */}
        {user && (
          <section
            aria-labelledby="reading-now-heading"
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch"
          >
            {/* Currently Reading Card (8 cols) */}
            <div className="lg:col-span-8">
              {currentEntry && currentBook ? (
                <article className="h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col sm:flex-row gap-gutter-lg">
                  <button
                    type="button"
                    onClick={() => navigate(`/books/${currentBook.id}`)}
                    className="shrink-0 text-left"
                  >
                    <BookCover
                      src={currentBook.coverUrl}
                      title={currentBook.title}
                      author={currentBook.author}
                      genre={currentBook.genreLabel}
                      className="w-28 h-44 sm:w-32 sm:h-48 rounded border border-light-outline-variant"
                    />
                  </button>

                  <div className="flex-1 flex flex-col justify-between gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                        <span className="font-label text-label-md text-light-secondary font-medium">
                          Currently Reading
                        </span>
                        <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                          Updated {formatRelativeTime(currentEntry.updatedAt)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/books/${currentBook.id}`)}
                        className="text-left hover:text-light-primary transition-colors"
                      >
                        <h1
                          id="reading-now-heading"
                          className="font-headline text-headline-md text-light-on-surface text-balance"
                        >
                          {currentBook.title}
                        </h1>
                      </button>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {currentBook.author} · {currentBook.genreLabel}
                      </p>
                    </div>

                    {/* Progress Bar & Numeric Readout */}
                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                          Page {currentEntry.currentPage} of {currentBook.totalPages}
                        </span>
                        <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                          {pct}%
                        </span>
                      </div>
                      <div
                        className="w-full h-2.5 rounded-full bg-light-surface-container-high overflow-hidden"
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-labelledby="reading-now-heading"
                      >
                        <div
                          className="h-full rounded-full bg-light-secondary transition-all duration-state-change"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Action Row + Inline Progress Editor */}
                    <footer className="flex flex-col gap-gutter-sm">
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <button
                          type="button"
                          onClick={() => {
                            setPageDraft(String(currentEntry.currentPage));
                            setEditingProgress((prev) => !prev);
                          }}
                          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap"
                        >
                          Update progress
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/books/${currentBook.id}#write-review`)}
                          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-lg whitespace-nowrap"
                        >
                          Write review
                        </button>
                      </div>

                      {editingProgress && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSaveProgress();
                          }}
                          className="pt-gutter-sm flex flex-wrap items-center gap-gutter-sm"
                        >
                          <label
                            htmlFor="home-page-input"
                            className="font-label text-label-md text-light-on-surface-variant"
                          >
                            Current page (max {currentBook.totalPages}):
                          </label>
                          <input
                            id="home-page-input"
                            type="number"
                            min={0}
                            max={currentBook.totalPages}
                            value={pageDraft}
                            onChange={(e) => setPageDraft(e.target.value)}
                            className="w-24 rounded border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:outline-none tabular-nums"
                          />
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-90 whitespace-nowrap"
                          >
                            Save page
                          </button>
                        </form>
                      )}
                    </footer>
                  </div>
                </article>
              ) : (
                <div className="h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col justify-center items-start gap-gutter-md">
                  <h1 id="reading-now-heading" className="font-headline text-headline-md text-light-on-surface">
                    No active book in Currently Reading
                  </h1>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Pick a title from the curated catalogue below or open My Library to start reading.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/discover')}
                    className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
                  >
                    Browse Discover
                  </button>
                </div>
              )}
            </div>

            {/* Personal Reading Snapshot (4 cols) */}
            <aside aria-label="Reading summary" className="lg:col-span-4">
              <div className="h-full rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-headline-sm text-light-on-surface">
                    Your Reading Shelf
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Pick up where you left off across your lists.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => navigate('/library?tab=reading')}
                    className="text-left rounded bg-light-surface-container-lowest border border-light-outline-variant p-3 flex flex-col gap-gutter-xs hover:border-light-primary transition-colors"
                  >
                    <span className="font-mono text-headline-sm text-light-primary tabular-nums">
                      {readingEntries.length}
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Reading
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/library?tab=want')}
                    className="text-left rounded bg-light-surface-container-lowest border border-light-outline-variant p-3 flex flex-col gap-gutter-xs hover:border-light-primary transition-colors"
                  >
                    <span className="font-mono text-headline-sm text-light-on-surface tabular-nums">
                      {wantEntries.length}
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Want to Read
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/library?tab=read')}
                    className="text-left rounded bg-light-surface-container-lowest border border-light-outline-variant p-3 flex flex-col gap-gutter-xs hover:border-light-primary transition-colors"
                  >
                    <span className="font-mono text-headline-sm text-light-secondary tabular-nums">
                      {readEntries.length}
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Finished
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/library')}
                  className="inline-flex items-center justify-between px-3 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary transition-colors"
                >
                  <span className="font-label text-label-lg text-light-on-surface">
                    Open My Library
                  </span>
                  <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </aside>
          </section>
        )}

        {/* Section 2: Book Discovery & Curated Shelves */}
        <section aria-labelledby="discover-heading" className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <h2 id="discover-heading" className="font-headline text-headline-lg text-light-on-surface text-balance">
                Curated for Indian Readers
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Explore verified titles across literary fiction, natural history, and contemporary voices.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Filter books by genre">
              {[
                { key: 'all', label: 'All genres' },
                { key: 'fiction', label: 'Literary Fiction' },
                { key: 'nonfiction', label: 'Non-Fiction' },
                { key: 'mythology', label: 'Mythology' },
              ].map((chip) => {
                const active = selectedGenre === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedGenre(chip.key)}
                    className={`inline-flex items-center px-3 py-1.5 rounded-full border font-label text-label-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-light-primary text-light-on-primary border-light-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:border-light-primary hover:text-light-primary'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-80 rounded-md bg-light-surface-container-low border border-light-outline-variant animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
              {visibleCuratedBooks.map((book) => {
                const entry = library.find((e) => e.bookId === book.id);
                const statusLabel = entry
                  ? entry.status === 'reading'
                    ? 'Currently Reading'
                    : entry.status === 'read'
                      ? 'Finished'
                      : 'Saved to shelf'
                  : 'Want to Read';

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
                          className="text-left hover:text-light-primary transition-colors"
                        >
                          <h3 className="font-headline text-headline-sm text-light-on-surface">
                            {book.title}
                          </h3>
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
                        onClick={() => handleToggleWantToRead(book)}
                        className={`w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2 rounded border font-label text-label-lg transition-colors whitespace-nowrap ${
                          entry
                            ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                            : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-light-primary hover:text-light-primary'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          {entry ? 'bookmark_added' : 'bookmark_add'}
                        </span>
                        <span>{statusLabel}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 3: Spoiler-Aware Community Reviews */}
        <section aria-labelledby="reviews-heading" className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 id="reviews-heading" className="font-headline text-headline-lg text-light-on-surface text-balance">
              Spoiler-Safe Community Reviews
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Plot-revealing reflections stay concealed behind a warning until you choose to reveal them.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            {reviews.slice(0, 2).map((review) => {
              const shouldConceal =
                review.hasSpoiler && hideSpoilersDefault && !revealedSpoilers[review.id];

              return (
                <article
                  key={review.id}
                  className="h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-md">
                    <header className="flex items-start justify-between gap-gutter-sm">
                      <div className="flex flex-col gap-gutter-xs">
                        <button
                          type="button"
                          onClick={() => navigate(`/profile/${review.userId}`)}
                          className="text-left font-title text-title-md text-light-on-surface hover:text-light-primary"
                        >
                          {review.authorName}
                        </button>
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          Reviewed{' '}
                          <button
                            type="button"
                            onClick={() => navigate(`/books/${review.bookId}`)}
                            className="font-medium text-light-on-surface hover:underline"
                          >
                            {review.bookTitle}
                          </button>{' '}
                          · {formatRelativeTime(review.createdAt)}
                        </span>
                      </div>
                      <span className="font-mono text-mono-md text-light-primary tabular-nums">
                        {review.rating.toFixed(1)} ★
                      </span>
                    </header>

                    {shouldConceal ? (
                      <div className="rounded bg-light-surface-variant border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                        <div className="flex items-center gap-gutter-sm text-light-on-surface-variant">
                          <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                            visibility_off
                          </span>
                          <span className="font-label text-label-lg text-light-on-surface">
                            Spoiler warning — {review.spoilerNote || 'discusses plot details'}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          This review is hidden by default to protect your reading experience.
                        </p>
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedSpoilers((prev) => ({ ...prev, [review.id]: true }))
                            }
                            className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:border-light-primary font-label text-label-md"
                          >
                            Reveal spoiler
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="font-body text-body-md text-light-on-surface max-w-prose">
                        {review.body}
                      </p>
                    )}
                  </div>

                  <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                    <span
                      className={`font-label text-label-md ${
                        review.hasSpoiler ? 'text-light-primary' : 'text-light-on-surface-variant'
                      }`}
                    >
                      {review.hasSpoiler ? 'Marked as spoiler' : 'No spoilers'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        openReportModal({
                          targetType: 'review',
                          targetId: review.id,
                          targetSummary: `${review.authorName}'s review of ${review.bookTitle}`,
                          excerpt: review.body,
                        })
                      }
                      aria-label="Report review"
                      className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant hover:text-light-error transition-colors"
                    >
                      <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                        flag
                      </span>
                      <span>Report</span>
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
};
