import type { UserDoc } from '../models/index.ts';
import { bookRepository } from '../repositories/bookRepository.ts';
import { libraryRepository } from '../repositories/libraryRepository.ts';
import { moderationRepository } from '../repositories/moderationRepository.ts';
import { reviewRepository } from '../repositories/reviewRepository.ts';
import { socialRepository } from '../repositories/socialRepository.ts';
import { userRepository } from '../repositories/userRepository.ts';
import { generateId, verifySecret, type SessionTokenPayload } from '../utils/crypto.ts';
import { ForbiddenError, NotFoundError, UnauthorizedError, ValidationError } from '../utils/errors.ts';
import { formatAuditTimestamp } from '../utils/sanitize.ts';
import { toSessionUser } from './authService.ts';
import type { CircleReader, PublicProfileData } from '../../src/types/readcircle.ts';

async function buildCircleReader(target: UserDoc, viewerId?: string): Promise<CircleReader> {
  const [followerIds, followingIds, libraryCount, isFollowing, isBlocked] = await Promise.all([
    socialRepository.getFollowerIds(target.id),
    socialRepository.getFollowingIds(target.id),
    libraryRepository.countByUserId(target.id),
    viewerId
      ? socialRepository.getFollowingIds(viewerId).then((ids) => ids.includes(target.id))
      : Promise.resolve(false),
    viewerId ? socialRepository.isBlockedBy(viewerId, target.id) : Promise.resolve(false),
  ]);

  return {
    id: target.id,
    displayName: target.displayName,
    bio: target.bio,
    city: target.city,
    avatarUrl: target.avatarUrl,
    interestsLabel: target.interestsLabel,
    libraryCount,
    followersCount: followerIds.length,
    followingCount: followingIds.length,
    isFollowing,
    isBlocked,
    publicShelves: Boolean(target.preferences?.publicShelves),
  };
}

export const userService = {
  async listCircleReaders(viewerId?: string): Promise<CircleReader[]> {
    const users = await userRepository.listCircleReaders(viewerId);
    if (users.length === 0) return [];

    const userIds = users.map((u) => u.id);
    const [libraryCounts, viewerFollowing, viewerBlocked] = await Promise.all([
      libraryRepository.countByUserIds(userIds),
      viewerId ? socialRepository.getFollowingIds(viewerId) : Promise.resolve([]),
      viewerId ? socialRepository.getBlockedTargetIds(viewerId) : Promise.resolve([]),
    ]);

    const followingSet = new Set(viewerFollowing);
    const blockedSet = new Set(viewerBlocked);

    const readers = await Promise.all(
      users.map(async (target) => {
        const [followerIds, followingIds] = await Promise.all([
          socialRepository.getFollowerIds(target.id),
          socialRepository.getFollowingIds(target.id),
        ]);
        return {
          id: target.id,
          displayName: target.displayName,
          bio: target.bio,
          city: target.city,
          avatarUrl: target.avatarUrl,
          interestsLabel: target.interestsLabel,
          libraryCount: libraryCounts.get(target.id) || 0,
          followersCount: followerIds.length,
          followingCount: followingIds.length,
          isFollowing: followingSet.has(target.id),
          isBlocked: blockedSet.has(target.id),
          publicShelves: Boolean(target.preferences?.publicShelves),
        };
      })
    );

    return readers;
  },

  async getPublicProfile(requestedId: string, viewerId?: string): Promise<PublicProfileData> {
    if (requestedId === 'me' && !viewerId) {
      throw new UnauthorizedError('Authentication required. Please sign in.');
    }
    const targetId = requestedId === 'me' && viewerId ? viewerId : requestedId;
    const target = await userRepository.findActiveOrPendingById(targetId);
    if (!target) {
      throw new NotFoundError('Reader profile not found.');
    }

    const isOwner = viewerId === target.id;
    if (viewerId && !isOwner) {
      const blockedByTarget = await socialRepository.isBlockedBy(target.id, viewerId);
      if (blockedByTarget) {
        throw new ForbiddenError('This profile is unavailable.');
      }
    }

    const [reader, followerIds, followingIds] = await Promise.all([
      buildCircleReader(target, viewerId),
      socialRepository.getFollowerIds(target.id),
      socialRepository.getFollowingIds(target.id),
    ]);

    const [followerDocs, followingDocs] = await Promise.all([
      userRepository.findByIds(followerIds),
      userRepository.findByIds(followingIds),
    ]);

    const followers = followerDocs.map((u) => ({
      id: u.id,
      displayName: u.displayName,
      city: u.city,
    }));
    const following = followingDocs.map((u) => ({
      id: u.id,
      displayName: u.displayName,
      city: u.city,
    }));

    const canViewShelves = isOwner || Boolean(target.preferences?.publicShelves);
    let activity: PublicProfileData['activity'] = [];

    if (canViewShelves) {
      const entries = await libraryRepository.findByUserId(target.id);
      const bookIds = entries.map((e) => e.bookId);
      const [books, reviews] = await Promise.all([
        bookRepository.findByIds(bookIds),
        reviewRepository.findPublishedByUserAndBooks(target.id, bookIds),
      ]);

      const bookMap = new Map(books.map((b) => [b.id, b]));
      const reviewMap = new Map(reviews.map((r) => [r.bookId, r]));

      activity = entries.map((e) => {
        const book = bookMap.get(e.bookId);
        const rev = reviewMap.get(e.bookId);
        return {
          bookId: e.bookId,
          bookTitle: book?.title || e.bookId,
          bookAuthor: book?.author || '',
          coverUrl: book?.coverUrl,
          totalPages: book?.totalPages || 100,
          status: e.status,
          currentPage: e.currentPage,
          rating: rev ? rev.rating : null,
          updatedAt: e.updatedAt.toISOString(),
        };
      });
    }

    return { reader, followers, following, activity };
  },

  async toggleFollow(followerId: string, targetId: string) {
    if (targetId === followerId) {
      throw new ValidationError('You cannot follow yourself.');
    }
    const target = await userRepository.findById(targetId);
    if (!target || target.status !== 'active') {
      throw new NotFoundError('Reader not found.');
    }
    const blocked = await socialRepository.isBlockedPair(followerId, targetId);
    if (blocked) {
      throw new ForbiddenError('Follow action is unavailable due to block settings.');
    }
    const isFollowing = await socialRepository.toggleFollow(followerId, targetId);
    return { isFollowing };
  },

  async toggleBlock(blockerId: string, targetId: string) {
    if (targetId === blockerId) {
      throw new ValidationError('You cannot block yourself.');
    }
    const isBlocked = await socialRepository.toggleBlock(blockerId, targetId);
    return { isBlocked };
  },

  async updateProfile(
    userId: string,
    input: { displayName: string; bio: string; city: string },
    modUnlocked?: boolean
  ) {
    const user = await userRepository.findActiveOrPendingById(userId);
    if (!user) {
      throw new UnauthorizedError('Authentication required.');
    }

    user.displayName = input.displayName;
    user.bio = input.bio;
    if (input.city) {
      user.city = input.city;
    }
    await userRepository.save(user);
    await reviewRepository.updateAuthorName(user.id, input.displayName);

    return { user: toSessionUser(user, modUnlocked) };
  },

  async updatePreferences(
    userId: string,
    input: { publicShelves?: boolean; hideSpoilersByDefault?: boolean },
    modUnlocked?: boolean
  ) {
    const user = await userRepository.findActiveOrPendingById(userId);
    if (!user) {
      throw new UnauthorizedError('Authentication required.');
    }
    if (typeof input.publicShelves === 'boolean') {
      user.preferences.publicShelves = input.publicShelves;
    }
    if (typeof input.hideSpoilersByDefault === 'boolean') {
      user.preferences.hideSpoilersByDefault = input.hideSpoilersByDefault;
    }
    await userRepository.save(user);

    return { user: toSessionUser(user, modUnlocked) };
  },

  async deleteAccount(
    userId: string,
    input: { password: string; confirmText: string },
    session?: SessionTokenPayload,
    requestId?: string
  ) {
    const user = await userRepository.findActiveOrPendingById(userId);
    if (!user) {
      throw new UnauthorizedError('Authentication required.');
    }

    if (user.passwordHash) {
      if (!input.password || !verifySecret(input.password, user.passwordHash)) {
        throw new UnauthorizedError('Password confirmation failed.');
      }
    } else if (input.confirmText.toUpperCase() !== 'DELETE') {
      throw new ValidationError('Type DELETE to confirm demo session reset/deletion.');
    }

    if (user.isDemo) {
      await moderationRepository.createAuditEvent({
        id: generateId('aud', 4),
        timestamp: formatAuditTimestamp(),
        action: 'Account deletion simulation',
        reason: 'Demo reader confirmed account deletion flow',
        actor: user.displayName,
        actorId: user.id,
        actorRole: user.role,
        requestId,
      });
      if (session) {
        await userRepository.revokeToken(session.jti, new Date(session.exp));
      }
      return { ok: true, message: 'Deletion request recorded and session closed.' };
    }

    user.status = 'deleted';
    user.displayName = 'Deleted Reader';
    user.bio = '';
    user.email = `deleted_${user.id}@anonymized.local`;
    user.passwordHash = null;
    user.verificationCodeHash = null;
    user.resetCodeHash = null;
    await userRepository.save(user);

    await Promise.all([
      libraryRepository.deleteAllByUserId(user.id),
      socialRepository.deleteAllFollowsForUser(user.id),
      moderationRepository.createAuditEvent({
        id: generateId('aud', 4),
        timestamp: formatAuditTimestamp(),
        action: 'Account deleted & anonymized',
        reason: 'User-confirmed account deletion request',
        actor: 'system',
        actorId: user.id,
        actorRole: user.role,
        requestId,
      }),
      session
        ? userRepository.revokeToken(session.jti, new Date(session.exp))
        : Promise.resolve(),
    ]);

    return {
      ok: true,
      message: 'Account access disabled and personal reading history anonymized.',
    };
  },
};
