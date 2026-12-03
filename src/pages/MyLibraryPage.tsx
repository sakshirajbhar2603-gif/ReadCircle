import React, { useCallback, useEffect, useState } from 'react';
import { AppFooter, ReaderHeader } from '../components/AppShell.tsx';
import { BookCover } from '../components/ResilientMedia.tsx';
import { useApp } from '../context/AppContext.tsx';
import type { LibraryEntry, ReadingStatus } from '../types/readcircle.ts';

export const MyLibraryPage: React.FC = () => {
  const { user, searchParams, navigate, apiFetch, showToast } = useApp();
  const initialTab = (searchParams.get('tab') as ReadingStatus) || 'reading';

  const [activeTab, setActiveTab] = useState<ReadingStatus>(
    ['reading', 'want', 'read'].includes(initialTab) ? initialTab : 'reading'
  );
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [pageDrafts, setPageDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const tabParam = searchParams.get('tab') as ReadingStatus;
    if (tabParam && ['reading', 'want', 'read'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const loadLibrary = useCallback(async () => {
    if (!user) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ entries: LibraryEntry[] }>('/api/library');
      setEntries(res.entries);
      const drafts: Record<string, string> = {};
      for (const e of res.entries) {
        drafts[e.bookId] = String(e.currentPage);
      }
      setPageDrafts(drafts);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load library');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, showToast, user]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  const handleSaveProgress = async (entry: LibraryEntry) => {
    if (!entry.book) return;
    const raw = parseInt(pageDrafts[entry.bookId] ?? String(entry.currentPage), 10);
    if (Number.isNaN(raw) || raw < 0 || raw > entry.book.totalPages) {
      showToast(`Enter a page between 0 and ${entry.book.totalPages}`);
      return;
    }
    try {
      const nextStatus: ReadingStatus = raw === entry.book.totalPages ? 'read' : 'reading';
      await apiFetch(`/api/library/${entry.bookId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus, currentPage: raw }),
      });
      const pct = Math.round((raw / entry.book.totalPages) * 100);
      showToast(
        nextStatus === 'read'
          ? `Marked "${entry.book.title}" as Read!`
          : `Progress saved (${pct}%)`
      );
      await loadLibrary();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save progress');
    }
  };

  const handleStartReading = async (entry: LibraryEntry) => {
    try {
      await apiFetch(`/api/library/${entry.bookId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'reading', currentPage: entry.currentPage }),
      });
      showToast('Book moved to Currently Reading');
      await loadLibrary();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not move book');
    }
  };

  const handleRemove = async (entry: LibraryEntry) => {
    try {
      await apiFetch(`/api/library/${entry.bookId}`, { method: 'DELETE' });
      showToast('Book removed from shelf');
      await loadLibrary();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove book');
    }
  };

  const readingItems = entries.filter((e) => e.status === 'reading');
  const wantItems = entries.filter((e) => e.status === 'want');
  const readItems = entries.filter((e) => e.status === 'read');

  const activeItems =
    activeTab === 'reading' ? readingItems : activeTab === 'want' ? wantItems : readItems;

  return (
    <div className="min-h-screen flex flex-col">
      <ReaderHeader activeNav="library" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">My Library</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Manage your reading lists, update page progress, and keep your reading history current.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/discover')}
            className="inline-flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            <span>Find a book</span>
          </button>
        </div>

        {!user ? (
          <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-xl flex flex-col items-start gap-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Sign in to view your personal reading shelves
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
              Your Want to Read, Currently Reading, and Finished lists are private to your account unless you choose to share them.
            </p>
            <button
              type="button"
              onClick={() => navigate('/auth?mode=signin')}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
            >
              Sign in or try demo
            </button>
          </div>
        ) : (
          <>
            {/* Shelf Tabs */}
            <div
              className="flex flex-wrap items-center gap-gutter-sm border-b border-light-outline-variant pb-gutter-sm"
              role="tablist"
              aria-label="Reading shelves"
            >
              {[
                { key: 'reading' as ReadingStatus, label: `Currently Reading (${readingItems.length})` },
                { key: 'want' as ReadingStatus, label: `Want to Read (${wantItems.length})` },
                { key: 'read' as ReadingStatus, label: `Read (${readItems.length})` },
              ].map((tab) => {
                const isSelected = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-4 py-2 rounded-full font-label text-label-lg tabular-nums transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:border-light-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                {[1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-44 rounded-md bg-light-surface-container-low border border-light-outline-variant animate-pulse"
                  />
                ))}
              </div>
            ) : activeItems.length === 0 ? (
              <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
                <span className="material-symbols-outlined text-headline-lg text-light-outline" aria-hidden="true">
                  auto_stories
                </span>
                <div className="flex flex-col gap-gutter-xs max-w-md">
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    This shelf is empty
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Discover curated titles across Indian fiction, non-fiction, and mythology to add to this list.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/discover')}
                  className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
                >
                  Browse catalogue
                </button>
              </div>
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                {activeItems.map((entry) => {
                  const book = entry.book;
                  if (!book) return null;
                  const pct = Math.round((entry.currentPage / book.totalPages) * 100);

                  return (
                    <article
                      key={entry.id}
                      className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex gap-gutter-md"
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/books/${book.id}`)}
                        className="shrink-0 text-left"
                      >
                        <BookCover
                          src={book.coverUrl}
                          title={book.title}
                          author={book.author}
                          genre={book.genreLabel}
                          className="w-24 h-36 rounded border border-light-outline-variant"
                        />
                      </button>

                      <div className="flex-1 flex flex-col justify-between gap-gutter-sm">
                        <div>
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
                            {activeTab === 'want' ? ` · ${book.totalPages} pages` : ''}
                          </p>
                        </div>

                        {activeTab === 'reading' && (
                          <>
                            <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                              Page {entry.currentPage} / {book.totalPages} · {pct}%
                            </span>
                            <div className="flex flex-wrap items-center gap-gutter-sm">
                              <input
                                type="number"
                                min={0}
                                max={book.totalPages}
                                value={pageDrafts[entry.bookId] ?? String(entry.currentPage)}
                                onChange={(e) =>
                                  setPageDrafts((prev) => ({
                                    ...prev,
                                    [entry.bookId]: e.target.value,
                                  }))
                                }
                                aria-label={`Current page for ${book.title}`}
                                className="w-20 rounded border border-light-outline-variant bg-light-surface-container-lowest px-2 py-1 font-mono text-mono-md tabular-nums focus:border-light-primary focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveProgress(entry)}
                                className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemove(entry)}
                                className="px-2.5 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-error font-label text-label-md"
                              >
                                Remove
                              </button>
                            </div>
                          </>
                        )}

                        {activeTab === 'want' && (
                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <button
                              type="button"
                              onClick={() => handleStartReading(entry)}
                              className="px-3 py-1.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-md"
                            >
                              Start reading
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemove(entry)}
                              className="px-2.5 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-error font-label text-label-md"
                            >
                              Remove
                            </button>
                          </div>
                        )}

                        {activeTab === 'read' && (
                          <>
                            <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                              Finished{entry.userRating ? ` · Rated ${entry.userRating.toFixed(1)} ★` : ''}
                            </span>
                            <div className="flex flex-wrap items-center gap-gutter-sm">
                              <button
                                type="button"
                                onClick={() => navigate(`/books/${book.id}#write-review`)}
                                className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low font-label text-label-md text-light-on-surface hover:border-light-primary"
                              >
                                {entry.userRating ? 'Edit review' : 'Write review'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemove(entry)}
                                className="px-2.5 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-error font-label text-label-md"
                              >
                                Remove
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </>
        )}
      </main>

      <AppFooter />
    </div>
  );
};
