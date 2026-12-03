import React, { useState } from 'react';
import { AppFooter, ReaderHeader } from '../components/AppShell.tsx';
import { useApp } from '../context/AppContext.tsx';
import type { SessionUser } from '../types/readcircle.ts';

export const SettingsPage: React.FC = () => {
  const { user, token, setSession, navigate, apiFetch, showToast, logout } = useApp();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [city, setCity] = useState(user?.city || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmDemoText, setConfirmDemoText] = useState('');
  const [deleting, setDeleting] = useState(false);

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col">
        <ReaderHeader />
        <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md py-gutter-xl flex flex-col items-start gap-gutter-md">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Account Settings &amp; Privacy
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Please sign in to manage your profile details and visibility controls.
          </p>
          <button
            type="button"
            onClick={() => navigate('/auth?mode=signin')}
            className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
          >
            Sign in
          </button>
        </main>
        <AppFooter />
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiFetch<{ user: SessionUser }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ displayName, bio, city }),
      });
      setSession(token, res.user);
      showToast('Profile information saved');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTogglePreference = async (
    key: 'publicShelves' | 'hideSpoilersByDefault',
    value: boolean
  ) => {
    try {
      const res = await apiFetch<{ user: SessionUser }>('/api/profile/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ [key]: value }),
      });
      setSession(token, res.user);
      showToast('Visibility preference updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update preference');
    }
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/account/delete', {
        method: 'POST',
        body: JSON.stringify({
          password: confirmPassword,
          confirmText: confirmDemoText,
        }),
      });
      setDeleteModalOpen(false);
      setSession(null, null);
      showToast(res.message);
      navigate('/');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not process deletion');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <ReaderHeader activeNav="profile" />

      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Account Settings &amp; Privacy
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Manage your profile details, who can see your reading activity, and your account lifecycle.
          </p>
        </div>

        {/* Section 1: Profile Details */}
        <section
          aria-labelledby="profile-settings-title"
          className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <h2 id="profile-settings-title" className="font-headline text-headline-sm text-light-on-surface">
            Profile Information
          </h2>
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-gutter-md">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="display-name" className="font-label text-label-md text-light-on-surface">
                  Display name
                </label>
                <input
                  id="display-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="account-email" className="font-label text-label-md text-light-on-surface">
                  Email address
                </label>
                <input
                  id="account-email"
                  type="email"
                  value={user.email}
                  disabled
                  className="rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 font-body text-body-md text-light-on-surface-variant"
                />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="city-input" className="font-label text-label-md text-light-on-surface">
                City
              </label>
              <input
                id="city-input"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="bio-input" className="font-label text-label-md text-light-on-surface">
                Bio
              </label>
              <textarea
                id="bio-input"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest p-3 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg"
              >
                {savingProfile ? 'Saving...' : 'Save profile'}
              </button>
            </div>
          </form>
        </section>

        {/* Section 2: Privacy & Visibility Controls */}
        <section
          id="privacy"
          aria-labelledby="privacy-title"
          className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
        >
          <h2 id="privacy-title" className="font-headline text-headline-sm text-light-on-surface">
            Profile &amp; Activity Visibility
          </h2>
          <div className="flex flex-col gap-gutter-md">
            <label className="flex items-start justify-between gap-gutter-md cursor-pointer">
              <div>
                <p className="font-title text-title-md text-light-on-surface">Public reading shelves</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Allow other readers to view your Want to Read and Finished lists.
                </p>
              </div>
              <input
                type="checkbox"
                checked={user.preferences.publicShelves}
                onChange={(e) => handleTogglePreference('publicShelves', e.target.checked)}
                className="mt-1 rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
            </label>

            <label className="flex items-start justify-between gap-gutter-md cursor-pointer">
              <div>
                <p className="font-title text-title-md text-light-on-surface">
                  Hide spoilers by default
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Conceal spoiler-marked reviews until you explicitly click Reveal.
                </p>
              </div>
              <input
                type="checkbox"
                checked={user.preferences.hideSpoilersByDefault}
                onChange={(e) => handleTogglePreference('hideSpoilersByDefault', e.target.checked)}
                className="mt-1 rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
            </label>
          </div>
        </section>

        {/* Section 3: Account Deletion */}
        <section
          aria-labelledby="danger-title"
          className="rounded-md bg-light-error-container/30 border border-light-error p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-xs">
            <h2 id="danger-title" className="font-headline text-headline-sm text-light-error">
              Account Deletion
            </h2>
            <p className="font-body text-body-md text-light-on-surface">
              Requesting deletion disables account access and anonymizes your personal reading history according to our retention policy.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="px-gutter-md py-2 rounded bg-light-error text-light-on-error font-label text-label-lg"
            >
              Request account deletion
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg text-light-on-surface"
            >
              Sign out of ReadCircle
            </button>
          </div>
        </section>
      </main>

      <AppFooter />

      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 bg-light-scrim/50 flex items-center justify-center p-gutter-md"
        >
          <form
            onSubmit={handleConfirmDelete}
            className="w-full max-w-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
          >
            <h3 id="delete-modal-title" className="font-headline text-headline-sm text-light-on-surface">
              Confirm Account Deletion
            </h3>
            {user.isDemo ? (
              <>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Type <strong>DELETE</strong> below to confirm closing and logging deletion for this demo session.
                </p>
                <input
                  type="text"
                  required
                  value={confirmDemoText}
                  onChange={(e) => setConfirmDemoText(e.target.value)}
                  placeholder="Type DELETE"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md"
                />
              </>
            ) : (
              <>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Re-enter your password to confirm permanent account deletion.
                </p>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
                />
              </>
            )}
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-gutter-md py-2 rounded border border-light-outline-variant font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleting}
                className="px-gutter-md py-2 rounded bg-light-error text-light-on-error font-label text-label-lg"
              >
                {deleting ? 'Processing...' : 'Confirm deletion'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
