import React, { useState } from 'react';
import { useApp } from '../context/AppContext.tsx';
import { UserAvatar } from './ResilientMedia.tsx';

export const PublicHeader: React.FC = () => {
  const { navigate, user } = useApp();

  return (
    <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin h-16 flex items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded whitespace-nowrap shrink-0"
        >
          <span className="w-8 h-8 rounded bg-light-primary text-light-on-primary inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              menu_book
            </span>
          </span>
          <span className="font-headline text-headline-sm text-light-on-surface">ReadCircle</span>
        </button>

        <div className="flex items-center gap-gutter-md shrink-0">
          <button
            type="button"
            onClick={() => navigate('/discover')}
            className="hidden sm:inline font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap shrink-0"
          >
            Browse catalogue
          </button>
          {user ? (
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap shrink-0"
            >
              Open workspace
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate('/auth?mode=signin')}
                className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest hover:border-light-primary font-label text-label-lg text-light-on-surface whitespace-nowrap shrink-0"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => navigate('/auth?mode=signup')}
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap shrink-0"
              >
                Create account
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

interface ReaderHeaderProps {
  activeNav?: 'home' | 'discover' | 'library' | 'profile';
  initialQuery?: string;
  onSearchSubmit?: (query: string) => void;
}

export const ReaderHeader: React.FC<ReaderHeaderProps> = ({
  activeNav,
  initialQuery = '',
  onSearchSubmit,
}) => {
  const { user, navigate, currentPath } = useApp();
  const [query, setQuery] = useState(initialQuery);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (onSearchSubmit) {
      onSearchSubmit(trimmed);
    } else {
      navigate(`/discover${trimmed ? `?q=${encodeURIComponent(trimmed)}` : ''}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin h-16 flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-xl shrink-0">
          <button
            type="button"
            onClick={() => navigate(user ? '/home' : '/')}
            className="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded bg-light-primary text-light-on-primary inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                menu_book
              </span>
            </span>
            <span className="font-headline text-headline-sm text-light-on-surface">ReadCircle</span>
          </button>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-lg">
            <button
              type="button"
              onClick={() => navigate(user ? '/home' : '/')}
              aria-current={activeNav === 'home' ? 'page' : undefined}
              className={`font-label text-label-lg py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeNav === 'home'
                  ? 'text-light-primary border-b-2 border-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate('/discover')}
              aria-current={activeNav === 'discover' ? 'page' : undefined}
              className={`font-label text-label-lg py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeNav === 'discover'
                  ? 'text-light-primary border-b-2 border-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => navigate('/library')}
              aria-current={activeNav === 'library' ? 'page' : undefined}
              className={`font-label text-label-lg py-5 transition-colors whitespace-nowrap shrink-0 ${
                activeNav === 'library'
                  ? 'text-light-primary border-b-2 border-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              My Library
            </button>
          </nav>
        </div>

        <div className="hidden sm:block flex-1 max-w-md">
          <form
            onSubmit={handleSubmit}
            role="search"
            className="flex items-center w-full rounded bg-light-surface-container-lowest border border-light-outline-variant focus-within:border-light-primary px-3 py-1.5 gap-gutter-sm transition-colors"
          >
            <span className="material-symbols-outlined text-light-outline text-title-md" aria-hidden="true">
              search
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search books by title, author, or genre"
              placeholder="Search title, author, or genre..."
              className="w-full border-0 bg-transparent p-0 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:ring-0"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="inline-flex items-center justify-center px-2.5 py-1 rounded bg-light-surface-container text-light-on-surface-variant hover:bg-light-surface-container-high font-label text-label-md whitespace-nowrap shrink-0"
            >
              Search
            </button>
          </form>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className={`flex items-center gap-gutter-sm p-1 pr-2.5 rounded-full transition-colors whitespace-nowrap shrink-0 ${
                activeNav === 'profile' || currentPath === '/profile'
                  ? 'bg-light-surface-container-low border border-light-primary text-light-primary'
                  : 'hover:bg-light-surface-container-low text-light-on-surface'
              }`}
            >
              <UserAvatar src={user.avatarUrl} name={user.displayName} />
              <span className="hidden lg:inline font-label text-label-lg">
                {user.displayName.split(' ')[0]}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/auth?mode=signin')}
              className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap shrink-0"
            >
              Sign in
            </button>
          )}
        </div>
      </div>

      {/* Mobile compact secondary nav */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around border-t border-light-outline-variant bg-light-surface-container-low py-2 px-gutter-md"
      >
        <button
          type="button"
          onClick={() => navigate(user ? '/home' : '/')}
          className={`font-label text-label-md px-2 py-1 rounded whitespace-nowrap ${
            activeNav === 'home' ? 'text-light-primary font-semibold' : 'text-light-on-surface-variant'
          }`}
        >
          Home
        </button>
        <button
          type="button"
          onClick={() => navigate('/discover')}
          className={`font-label text-label-md px-2 py-1 rounded whitespace-nowrap ${
            activeNav === 'discover' ? 'text-light-primary font-semibold' : 'text-light-on-surface-variant'
          }`}
        >
          Discover
        </button>
        <button
          type="button"
          onClick={() => navigate('/library')}
          className={`font-label text-label-md px-2 py-1 rounded whitespace-nowrap ${
            activeNav === 'library' ? 'text-light-primary font-semibold' : 'text-light-on-surface-variant'
          }`}
        >
          My Library
        </button>
      </nav>
    </header>
  );
};

export const AppFooter: React.FC = () => {
  const { user, navigate, logout } = useApp();

  return (
    <footer className="border-t border-light-outline-variant bg-light-surface-container-low mt-gutter-xl">
      <div className="max-w-7xl mx-auto px-gutter-md md:px-page-margin py-gutter-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          ReadCircle · Social reading &amp; book discovery for Indian readers
        </p>
        <div className="flex flex-wrap items-center gap-gutter-lg">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
          >
            Public landing
          </button>
          {user && (
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
            >
              Account settings
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/moderation')}
            className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
          >
            Moderation queue
          </button>
          {user ? (
            <button
              type="button"
              onClick={logout}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/auth?mode=signin')}
              className="font-label text-label-md text-light-on-surface-variant hover:text-light-on-surface whitespace-nowrap"
            >
              Sign in
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};

export const GlobalOverlays: React.FC = () => {
  const { toastMessage, reportTarget, closeReportModal, apiFetch, showToast, user, navigate } = useApp();
  const [reason, setReason] = useState('unmarked_spoiler');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    if (!user) {
      closeReportModal();
      showToast('Please sign in to report content');
      navigate('/auth?mode=signin');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ message: string; reportCode: string }>('/api/reports', {
        method: 'POST',
        body: JSON.stringify({
          targetType: reportTarget.targetType,
          targetId: reportTarget.targetId,
          targetSummary: reportTarget.targetSummary,
          excerpt: reportTarget.excerpt,
          reason,
        }),
      });
      closeReportModal();
      showToast(`Report ${res.reportCode} submitted to moderation queue`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {reportTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          className="fixed inset-0 z-50 bg-light-scrim/50 flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-start justify-between gap-gutter-sm">
              <h3 id="report-modal-title" className="font-headline text-headline-sm text-light-on-surface">
                Report content
              </h3>
              <button
                type="button"
                onClick={closeReportModal}
                aria-label="Close report modal"
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Reporting: <span className="font-medium text-light-on-surface">{reportTarget.targetSummary}</span>
            </p>
            <form onSubmit={handleSubmitReport} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="report-reason" className="font-label text-label-md text-light-on-surface">
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="unmarked_spoiler">Unmarked plot spoiler</option>
                  <option value="spam">Spam or promotional content</option>
                  <option value="harassment">Harassment or abusive language</option>
                  <option value="off_topic">Off-topic or misleading</option>
                </select>
              </div>
              {errorMsg && <p className="font-body text-body-sm text-light-error">{errorMsg}</p>}
              <div className="flex items-center justify-end gap-gutter-sm">
                <button
                  type="button"
                  onClick={closeReportModal}
                  className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg text-light-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-gutter-md py-2 rounded bg-light-error text-light-on-error font-label text-label-lg disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 rounded bg-light-inverse-surface text-light-inverse-on-surface px-gutter-md py-3 flex items-center gap-gutter-sm border border-light-outline"
        >
          <span className="material-symbols-outlined text-title-md text-light-inverse-primary" aria-hidden="true">
            check_circle
          </span>
          <span className="font-label text-label-lg">{toastMessage}</span>
        </div>
      )}
    </>
  );
};
