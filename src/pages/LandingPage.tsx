import React, { useEffect, useState } from 'react';
import { AppFooter, PublicHeader } from '../components/AppShell.tsx';
import { BookCover, HeroIllustration } from '../components/ResilientMedia.tsx';
import { useApp } from '../context/AppContext.tsx';
import type { Book } from '../types/readcircle.ts';

const HERO_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrAQXvRM9ho62fluMEoOTx8im2z2WpOmeO1ZJmbANGQlu_dbZMrVLqwy4GfKO1nj3ur3-WMK6gqTxHy1J0aTGcXr8NjaViBTgw6gbCoksNydoM7t6TQIGIkaPr2EgBOdYrga1OnfRifLNQf2o7t_QEv6IOuqb7X-JilNOPVj7t1QwOV4yAWfJwa_WDTB4MNJPYnMkhR8epcVYGLQ74udPgME7zFd7qfLHxWLtskho2F0eym3Mrbml5W_Did-I2U';

export const LandingPage: React.FC = () => {
  const { navigate, loginAsDemo, apiFetch } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredBooks, setFeaturedBooks] = useState<Book[]>([]);
  const [loadingDemo, setLoadingDemo] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ books: Book[] }>('/api/books?limit=4')
      .then((res) => {
        if (active) {
          // Match landing page 4 featured titles (Shadow Lines, Tomb of Sand, Indica, Palace of Illusions)
          const preferred = ['shadow-lines', 'tomb-of-sand', 'indica', 'palace-of-illusions'];
          const ordered = [...res.books].sort(
            (a, b) => preferred.indexOf(a.id) - preferred.indexOf(b.id)
          );
          setFeaturedBooks(ordered.slice(0, 4));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const handleExploreDemo = async () => {
    setLoadingDemo(true);
    const ok = await loginAsDemo();
    setLoadingDemo(false);
    if (ok) {
      navigate('/home');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(`/discover${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PublicHeader />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-xl flex flex-col gap-section">
        {/* Hero Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
              One calm place to discover books, track pages, and talk without spoilers.
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
              Built for Indian readers who want a thoughtful reading workspace—keep your Want to
              Read and Currently Reading shelves organized, log page progress, and share reviews
              behind clear spoiler warnings.
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <button
                type="button"
                onClick={() => navigate('/auth?mode=signup')}
                className="px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap"
              >
                Start your reading shelf
              </button>
              <button
                type="button"
                onClick={handleExploreDemo}
                disabled={loadingDemo}
                className="px-gutter-lg py-3 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-label-lg text-light-on-surface whitespace-nowrap disabled:opacity-60"
              >
                {loadingDemo ? 'Opening demo...' : 'Explore reader demo'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroIllustration src={HERO_IMAGE_URL} />
          </div>
        </section>

        {/* Public Catalogue Search Preview */}
        <section className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Browse the Public Catalogue
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Search titles and read spoiler-safe community reviews before creating an account.
              </p>
            </div>
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-gutter-sm w-full md:w-96"
            >
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title or author..."
                aria-label="Search public book catalogue"
                className="flex-1 rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
              <button
                type="submit"
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap"
              >
                Search
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            {featuredBooks.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => navigate(`/books/${book.id}`)}
                className="text-left rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm hover:border-light-primary transition-colors"
              >
                <BookCover
                  src={book.coverUrl}
                  title={book.title}
                  author={book.author}
                  genre={book.genreLabel}
                  className="w-full h-48 rounded"
                />
                <h3 className="font-headline text-headline-sm text-light-on-surface">
                  {book.title}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {book.author}
                </p>
              </button>
            ))}
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
};
