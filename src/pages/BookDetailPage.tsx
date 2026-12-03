import React, { useCallback, useEffect, useState } from 'react';
import { AppFooter, ReaderHeader } from '../components/AppShell.tsx';
import { BookCover } from '../components/ResilientMedia.tsx';
import { useApp } from '../context/AppContext.tsx';
import type { Book, ReadingStatus, Review } from '../types/readcircle.ts';
import { formatRelativeTime } from '../utils/format.ts';

interface BookDetailPageProps {
  bookId: string;
}

export const BookDetailPage: React.FC<BookDetailPageProps> = ({ bookId }) => {
  const { user, navigate, apiFetch, showToast, openReportModal } = useApp();

  const [book, setBook] = useState<Book | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [status, setStatus] = useState<ReadingStatus | ''>('');
  const [pageInput, setPageInput] = useState<string>('0');

  const [selectedStars, setSelectedStars] = useState<number>(4);
  const [reviewText, setReviewText] = useState('');
  const [hasSpoiler, setHasSpoiler] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

  const loadBook = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ book: Book; reviews: Review[] }>(`/api/books/${bookId}`);
      setBook(res.book);
      setReviews(res.reviews);
      if (res.book.userLibraryEntry) {
        setStatus(res.book.userLibraryEntry.status);
        setPageInput(String(res.book.userLibraryEntry.currentPage));
      } else {
        setStatus('');
        setPageInput('0');
      }
      if (user) {
        const own = res.reviews.find((r) => r.userId === user.id);
        if (own) {
          setSelectedStars(Math.round(own.rating));
          setReviewText(own.body);
          setHasSpoiler(own.hasSpoiler);
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Book not found');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, bookId, user]);

  useEffect(() => {
    loadBook();
  }, [loadBook]);

  const handleStatusChange = async (newStatus: ReadingStatus) => {
    if (!user) {
      showToast('Sign in to save books to your library');
      navigate('/auth?mode=signin');
      return;
    }
    if (!book) return;
    try {
      const targetPage =
        newStatus === 'read'
          ? book.totalPages
          : Math.min(book.totalPages, Math.max(0, parseInt(pageInput, 10) || 0));
      const res = await apiFetch<{ entry: Book['userLibraryEntry'] }>(`/api/library/${book.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus, currentPage: targetPage }),
      });
      setStatus(newStatus);
      if (res.entry) setPageInput(String(res.entry.currentPage));
      const labels: Record<ReadingStatus, string> = {
        reading: 'Currently Reading',
        want: 'Want to Read',
        read: 'Read (Finished)',
      };
      showToast(`Reading status updated to ${labels[newStatus]}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleSaveProgress = async () => {
    if (!user) {
      showToast('Sign in to track reading progress');
      navigate('/auth?mode=signin');
      return;
    }
    if (!book) return;
    const val = parseInt(pageInput, 10);
    if (Number.isNaN(val) || val < 0 || val > book.totalPages) {
      showToast(`Page progress must be between 0 and ${book.totalPages}`);
      return;
    }
    try {
      const nextStatus: ReadingStatus =
        val === book.totalPages ? 'read' : status === 'read' ? 'reading' : status || 'reading';
      const res = await apiFetch<{ entry: Book['userLibraryEntry'] }>(`/api/library/${book.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus, currentPage: val }),
      });
      if (res.entry) {
        setStatus(res.entry.status);
        setPageInput(String(res.entry.currentPage));
      }
      showToast(`Saved progress: page ${val}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save progress');
    }
  };

  const handlePublishReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Sign in to publish a review');
      navigate('/auth?mode=signin');
      return;
    }
    if (!book) return;
    const trimmed = reviewText.trim();
    if (!trimmed) {
      showToast('Please enter review text before publishing');
      return;
    }
    setSubmittingReview(true);
    try {
      await apiFetch(`/api/books/${book.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({
          rating: selectedStars,
          body: trimmed,
          hasSpoiler,
        }),
      });
      showToast('Review published');
      await loadBook();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not publish review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleToggleHelpful = async (reviewId: string) => {
    if (!user) {
      showToast('Sign in to mark reviews helpful');
      return;
    }
    try {
      const res = await apiFetch<{ helpfulCount: number; likedByMe: boolean }>(
        `/api/reviews/${reviewId}/helpful`,
        { method: 'POST' }
      );
      setReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? { ...r, helpfulCount: res.helpfulCount, likedByMe: res.likedByMe }
            : r
        )
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update helpful vote');
    }
  };

  const handleDeleteOwnReview = async (reviewId: string) => {
    try {
      await apiFetch(`/api/reviews/${reviewId}`, { method: 'DELETE' });
      setReviewText('');
      setHasSpoiler(false);
      showToast('Review removed');
      await loadBook();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove review');
    }
  };

  const hideSpoilersDefault = user ? user.preferences.hideSpoilersByDefault : true;

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <ReaderHeader activeNav="discover" />
        <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-xl">
          <div className="h-96 rounded-md bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
        </main>
        <AppFooter />
      </div>
    );
  }

  if (errorMsg || !book) {
    return (
      <div className="min-h-screen flex flex-col">
        <ReaderHeader activeNav="discover" />
        <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md py-gutter-xl flex flex-col items-start gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Book unavailable
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {errorMsg || 'This book could not be found in the ReadCircle catalogue.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/discover')}
            className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
          >
            Back to Discover
          </button>
        </main>
        <AppFooter />
      </div>
    );
  }

  const parsedPage = Math.max(0, Math.min(book.totalPages, parseInt(pageInput, 10) || 0));
  const pct = Math.round((parsedPage / book.totalPages) * 100);

  return (
    <div className="min-h-screen flex flex-col">
      <ReaderHeader activeNav="discover" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-xl flex flex-col gap-section">
        <div>
          <button
            type="button"
            onClick={() => navigate('/discover')}
            className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-on-surface-variant hover:text-light-primary"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Discover</span>
          </button>
        </div>

        <section
          aria-labelledby="book-title"
          className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start"
        >
          {/* Left column: Cover & Progress Card */}
          <div className="lg:col-span-4 flex flex-col gap-gutter-md">
            <BookCover
              src={book.coverUrl}
              title={book.title}
              author={book.author}
              genre={book.genreLabel}
              className="w-full max-w-xs h-96 rounded-md border border-light-outline-variant"
            />

            <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-md max-w-xs">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="status-select" className="font-label text-label-md text-light-on-surface-variant">
                  Reading status
                </label>
                <select
                  id="status-select"
                  value={status}
                  onChange={(e) => {
                    const val = e.target.value as ReadingStatus;
                    if (val) handleStatusChange(val);
                  }}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-label text-label-lg text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="" disabled>
                    Add to reading shelf...
                  </option>
                  <option value="reading">Currently Reading</option>
                  <option value="want">Want to Read</option>
                  <option value="read">Read (Finished)</option>
                </select>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant">
                    Page progress
                  </span>
                  <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                    {parsedPage} / {book.totalPages} ({pct}%)
                  </span>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <input
                    id="detail-page-input"
                    type="number"
                    min={0}
                    max={book.totalPages}
                    value={pageInput}
                    onChange={(e) => setPageInput(e.target.value)}
                    aria-label="Current page"
                    className="w-24 rounded border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveProgress}
                    className="flex-1 px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container whitespace-nowrap"
                  >
                    Save progress
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Book Info, Composer & Reviews */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center gap-gutter-sm text-label-md text-light-on-surface-variant">
                <span className="font-label font-medium text-light-secondary">{book.genreLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-mono-md tabular-nums">
                  {book.totalPages} pages · Published {book.publishedYear}
                </span>
              </div>
              <h1
                id="book-title"
                className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance"
              >
                {book.title}
              </h1>
              <p className="font-title text-title-md text-light-on-surface-variant">
                by {book.author}
              </p>
              <div className="flex items-center gap-gutter-md pt-gutter-xs">
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  {(book.aggregateRating || book.baseRating).toFixed(1)} ★
                </span>
                <span className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                  {book.ratingCount || book.baseRatingCount} ratings · {reviews.length} community reviews
                </span>
              </div>
            </div>

            <p className="font-body text-body-lg text-light-on-surface max-w-prose">
              {book.description}
            </p>

            {/* Write a Review Composer */}
            <section
              id="write-review"
              aria-labelledby="composer-heading"
              className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
            >
              <h2 id="composer-heading" className="font-headline text-headline-sm text-light-on-surface">
                Rate &amp; Review this Book
              </h2>

              <div className="flex items-center gap-gutter-sm" role="group" aria-label="Select star rating">
                <span className="font-label text-label-md text-light-on-surface-variant mr-1">
                  Your rating:
                </span>
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= selectedStars;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSelectedStars(star)}
                      aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                      className={`p-1 transition-colors ${
                        filled ? 'text-light-primary' : 'text-light-outline-variant'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-headline-sm"
                        style={{ fontVariationSettings: `'FILL' ${filled ? 1 : 0}` }}
                      >
                        star
                      </span>
                    </button>
                  );
                })}
                <span className="font-mono text-mono-md text-light-on-surface ml-2 tabular-nums">
                  {selectedStars}.0 / 5
                </span>
              </div>

              <form onSubmit={handlePublishReview} className="flex flex-col gap-gutter-md">
                <textarea
                  rows={3}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share what stood out to you—style, pacing, or themes..."
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:outline-none"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                  <label className="inline-flex items-center gap-gutter-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasSpoiler}
                      onChange={(e) => setHasSpoiler(e.target.checked)}
                      className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                    />
                    <span className="font-label text-label-lg text-light-on-surface">
                      Contains plot spoilers (hide behind warning)
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap disabled:opacity-60"
                  >
                    {submittingReview ? 'Publishing...' : 'Publish review'}
                  </button>
                </div>
              </form>
            </section>

            {/* Reader Reviews List */}
            <section aria-labelledby="book-reviews-heading" className="flex flex-col gap-gutter-md">
              <h2 id="book-reviews-heading" className="font-headline text-headline-md text-light-on-surface">
                Reader Reviews
              </h2>

              {reviews.length === 0 ? (
                <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    No reader reviews yet for {book.title}. Be the first to share your thoughts above.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-md">
                  {reviews.map((review) => {
                    const shouldConceal =
                      review.hasSpoiler && hideSpoilersDefault && !revealedSpoilers[review.id];
                    const isOwn = user?.id === review.userId;

                    return (
                      <article
                        key={review.id}
                        className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
                      >
                        <header className="flex items-start justify-between gap-gutter-sm">
                          <div>
                            <button
                              type="button"
                              onClick={() => navigate(`/profile/${review.userId}`)}
                              className="font-title text-title-md text-light-on-surface hover:text-light-primary text-left"
                            >
                              {review.authorName}
                            </button>
                            <p className="font-body text-body-sm text-light-on-surface-variant">
                              {formatRelativeTime(review.createdAt)}
                              {review.updatedAt ? ' · edited' : ''}
                            </p>
                          </div>
                          <span className="font-mono text-mono-md text-light-primary tabular-nums">
                            {review.rating.toFixed(1)} ★
                          </span>
                        </header>

                        {shouldConceal ? (
                          <div className="rounded bg-light-surface-variant border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                            <div className="flex items-center gap-gutter-sm">
                              <span
                                className="material-symbols-outlined text-title-md text-light-primary"
                                aria-hidden="true"
                              >
                                visibility_off
                              </span>
                              <span className="font-label text-label-lg text-light-on-surface">
                                Spoiler warning — {review.spoilerNote || 'discusses plot details'}
                              </span>
                            </div>
                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedSpoilers((prev) => ({ ...prev, [review.id]: true }))
                                }
                                className="px-3 py-1.5 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:border-light-primary font-label text-label-md"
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

                        <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                          <button
                            type="button"
                            onClick={() => handleToggleHelpful(review.id)}
                            className={`inline-flex items-center gap-gutter-xs font-label text-label-md transition-colors ${
                              review.likedByMe
                                ? 'text-light-primary font-semibold'
                                : 'text-light-on-surface-variant hover:text-light-primary'
                            }`}
                          >
                            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                              thumb_up
                            </span>
                            <span className="tabular-nums">{review.helpfulCount} helpful</span>
                          </button>

                          <div className="flex items-center gap-gutter-md">
                            {isOwn && (
                              <button
                                type="button"
                                onClick={() => handleDeleteOwnReview(review.id)}
                                className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant hover:text-light-error"
                              >
                                Delete
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                openReportModal({
                                  targetType: 'review',
                                  targetId: review.id,
                                  targetSummary: `${review.authorName}'s review of ${book.title}`,
                                  excerpt: review.body,
                                })
                              }
                              className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-on-surface-variant hover:text-light-error"
                            >
                              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                                flag
                              </span>
                              <span>Report</span>
                            </button>
                          </div>
                        </footer>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
};
