import React, { useCallback, useEffect, useState } from 'react';
import { AppFooter, ReaderHeader } from '../components/AppShell.tsx';
import { BookCover, UserAvatar } from '../components/ResilientMedia.tsx';
import { useApp } from '../context/AppContext.tsx';
import type { CircleReader, PublicProfileData } from '../types/readcircle.ts';
import { formatRelativeTime } from '../utils/format.ts';

interface ReaderProfilePageProps {
  profileUserId?: string;
}

export const ReaderProfilePage: React.FC<ReaderProfilePageProps> = ({ profileUserId }) => {
  const { user, navigate, apiFetch, showToast } = useApp();
  const targetId = profileUserId || user?.id || 'user_aanya';

  const [profile, setProfile] = useState<PublicProfileData | null>(null);
  const [circleReaders, setCircleReaders] = useState<CircleReader[]>([]);
  const [loading, setLoading] = useState(true);
  const [followersModalOpen, setFollowersModalOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const [profileRes, circleRes] = await Promise.all([
        apiFetch<PublicProfileData>(`/api/users/${targetId}`),
        apiFetch<{ readers: CircleReader[] }>('/api/users/circle'),
      ]);
      setProfile(profileRes);
      setCircleReaders(circleRes.readers);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Profile unavailable');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, showToast, targetId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleToggleFollow = async (readerId: string) => {
    if (!user) {
      showToast('Sign in to follow readers');
      navigate('/auth?mode=signin');
      return;
    }
    try {
      const res = await apiFetch<{ isFollowing: boolean }>(`/api/users/${readerId}/follow`, {
        method: 'POST',
      });
      showToast(res.isFollowing ? 'Now following reader' : 'Unfollowed reader');
      await loadProfile();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update follow status');
    }
  };

  const handleToggleBlock = async (readerId: string) => {
    if (!user) return;
    try {
      const res = await apiFetch<{ isBlocked: boolean }>(`/api/users/${readerId}/block`, {
        method: 'POST',
      });
      showToast(res.isBlocked ? 'Reader blocked' : 'Reader unblocked');
      await loadProfile();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update block status');
    }
  };

  const isOwnProfile = Boolean(user && profile && user.id === profile.reader.id);

  return (
    <div className="min-h-screen flex flex-col">
      <ReaderHeader activeNav="profile" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md md:px-page-margin py-gutter-xl flex flex-col gap-section">
        {loading || !profile ? (
          <div className="h-64 rounded-md bg-light-surface-container-low border border-light-outline-variant animate-pulse" />
        ) : (
          <>
            {/* Profile Header Card */}
            <section
              aria-labelledby="profile-name"
              className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-lg"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-gutter-lg">
                <UserAvatar
                  src={profile.reader.avatarUrl}
                  name={profile.reader.displayName}
                  sizeClass="w-24 h-24 text-headline-md"
                />
                <div className="flex flex-col gap-gutter-xs">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <h1 id="profile-name" className="font-headline text-headline-lg text-light-on-surface">
                      {profile.reader.displayName}
                    </h1>
                    <span className="font-label text-label-md text-light-secondary font-medium">
                      · {profile.reader.publicShelves ? 'Public profile' : 'Private shelves'}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
                    {profile.reader.bio}
                  </p>
                  <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                    <button
                      type="button"
                      onClick={() => setFollowersModalOpen(true)}
                      className="font-mono text-mono-md text-light-on-surface hover:text-light-primary tabular-nums"
                    >
                      {profile.reader.followersCount} Followers · {profile.reader.followingCount} Following
                    </button>
                    <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                      {profile.reader.libraryCount} books in library
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
                {isOwnProfile ? (
                  <button
                    type="button"
                    onClick={() => navigate('/settings')}
                    className="px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg whitespace-nowrap"
                  >
                    Edit profile &amp; privacy
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleToggleFollow(profile.reader.id)}
                      className={`px-gutter-md py-2.5 rounded font-label text-label-lg whitespace-nowrap ${
                        profile.reader.isFollowing
                          ? 'bg-light-secondary-container text-light-on-secondary-container'
                          : 'bg-light-primary text-light-on-primary'
                      }`}
                    >
                      {profile.reader.isFollowing ? 'Following' : 'Follow'}
                    </button>
                    {user && (
                      <button
                        type="button"
                        onClick={() => handleToggleBlock(profile.reader.id)}
                        className="px-gutter-md py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-lg text-light-on-surface-variant hover:text-light-error whitespace-nowrap"
                      >
                        {profile.reader.isBlocked ? 'Unblock' : 'Block'}
                      </button>
                    )}
                  </>
                )}
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
              {/* Readers in Your Circle (4 cols) */}
              <aside className="lg:col-span-4 rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Readers in Your Circle
                </h2>
                <div className="flex flex-col gap-gutter-sm">
                  {circleReaders.map((reader) => (
                    <div
                      key={reader.id}
                      className="rounded bg-light-surface-container-lowest border border-light-outline-variant p-3 flex items-center justify-between gap-gutter-sm"
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/profile/${reader.id}`)}
                        className="text-left min-w-0"
                      >
                        <p className="font-title text-title-md text-light-on-surface hover:text-light-primary truncate">
                          {reader.displayName}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant truncate tabular-nums">
                          {reader.interestsLabel} · {reader.libraryCount} books
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(reader.id)}
                        className={`px-3 py-1.5 rounded font-label text-label-md shrink-0 ${
                          reader.isFollowing
                            ? 'bg-light-secondary-container text-light-on-secondary-container'
                            : 'bg-light-primary text-light-on-primary'
                        }`}
                      >
                        {reader.isFollowing ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  ))}
                </div>
              </aside>

              {/* Public Reading Activity (8 cols) */}
              <section className="lg:col-span-8 flex flex-col gap-gutter-md">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Public Reading Activity
                </h2>

                {!profile.reader.publicShelves && !isOwnProfile ? (
                  <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg">
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {profile.reader.displayName} has set their reading shelves to private.
                    </p>
                  </div>
                ) : profile.activity.length === 0 ? (
                  <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant p-gutter-lg">
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      No reading activity recorded yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    {profile.activity.map((item) => {
                      const pct = Math.round((item.currentPage / Math.max(1, item.totalPages)) * 100);
                      return (
                        <button
                          key={item.bookId}
                          type="button"
                          onClick={() => navigate(`/books/${item.bookId}`)}
                          className="text-left rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex gap-gutter-md hover:border-light-primary transition-colors"
                        >
                          <BookCover
                            src={item.coverUrl}
                            title={item.bookTitle}
                            author={item.bookAuthor}
                            className="w-16 h-24 rounded border border-light-outline-variant shrink-0"
                          />
                          <div className="flex flex-col justify-between min-w-0">
                            <div>
                              <span
                                className={`font-label text-label-md ${
                                  item.status === 'read' ? 'text-light-primary' : 'text-light-secondary'
                                }`}
                              >
                                {item.status === 'reading'
                                  ? 'Currently Reading'
                                  : item.status === 'want'
                                    ? 'Want to Read'
                                    : `Finished${item.rating ? ` · ${item.rating.toFixed(1)} ★` : ''}`}
                              </span>
                              <h3 className="font-headline text-headline-sm text-light-on-surface truncate">
                                {item.bookTitle}
                              </h3>
                              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                                {item.bookAuthor}
                              </p>
                            </div>
                            <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                              {item.status === 'reading'
                                ? `${pct}% complete`
                                : `Updated ${formatRelativeTime(item.updatedAt)}`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>

      <AppFooter />

      {followersModalOpen && profile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="followers-title"
          className="fixed inset-0 z-50 bg-light-scrim/50 flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 id="followers-title" className="font-headline text-headline-sm text-light-on-surface">
                Readers Following {profile.reader.displayName.split(' ')[0]}
              </h3>
              <button
                type="button"
                onClick={() => setFollowersModalOpen(false)}
                aria-label="Close modal"
                className="p-1 text-light-on-surface-variant hover:text-light-on-surface"
              >
                <span className="material-symbols-outlined text-title-md">close</span>
              </button>
            </div>
            {profile.followers.length === 0 ? (
              <p className="font-body text-body-md text-light-on-surface-variant">
                No followers yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-gutter-sm">
                {profile.followers.map((f) => (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setFollowersModalOpen(false);
                        navigate(`/profile/${f.id}`);
                      }}
                      className="w-full text-left p-2.5 rounded bg-light-surface-container-low hover:bg-light-surface-container font-body text-body-md text-light-on-surface"
                    >
                      {f.displayName} · {f.city}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
