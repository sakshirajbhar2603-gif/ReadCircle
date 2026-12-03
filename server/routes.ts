import crypto from 'node:crypto';
import type { Express, Request, Response, NextFunction } from 'express';
import {
  createRateLimiter,
  extractBearerToken,
  hashSecret,
  isValidEmail,
  sanitizeText,
  signSessionToken,
  verifySecret,
  verifySessionToken,
  type SessionTokenPayload,
} from './security.ts';
import {
  computeBookStats,
  getDb,
  normalizeStatusTransition,
  saveDb,
  type StoredUser,
} from './store.ts';
import type {
  Book,
  CircleReader,
  PublicProfileData,
  ReadingStatus,
  SessionUser,
} from '../src/types/readcircle.ts';

interface AuthedRequest extends Request {
  session?: SessionTokenPayload;
  currentUser?: StoredUser;
}

function toSessionUser(user: StoredUser, modUnlocked?: boolean): SessionUser {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    bio: user.bio,
    city: user.city,
    avatarUrl: user.avatarUrl,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerified,
    preferences: user.preferences,
    isDemo: user.isDemo,
    moderatorUnlocked: Boolean(modUnlocked || user.role === 'moderator' || user.role === 'admin'),
  };
}

function formatAuditTimestamp(date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm}`;
}

function attachOptionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  if (!token) {
    next();
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    next();
    return;
  }
  const db = getDb();
  if (db.revokedJtis.includes(payload.jti)) {
    next();
    return;
  }
  const user = db.users.find((u) => u.id === payload.uid);
  if (!user || user.status === 'deleted' || user.status === 'suspended') {
    next();
    return;
  }
  req.session = payload;
  req.currentUser = user;
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  attachOptionalAuth(req, res, () => {
    if (!req.currentUser || !req.session) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    next();
  });
}

function requireModerator(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    const user = req.currentUser!;
    const session = req.session!;
    const isPrivileged =
      user.role === 'moderator' || user.role === 'admin' || Boolean(session.modUnlocked);
    if (!isPrivileged) {
      res.status(403).json({ error: 'Moderator or administrator access is required.' });
      return;
    }
    next();
  });
}

export function registerRoutes(app: Express): void {
  const authLimiter = createRateLimiter('auth', 25, 60 * 1000);
  const writeLimiter = createRateLimiter('write', 40, 60 * 1000);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'readcircle-api' });
  });

  // --- Authentication & Account Lifecycle ---

  app.get('/api/auth/me', attachOptionalAuth, (req: AuthedRequest, res) => {
    if (!req.currentUser || !req.session) {
      res.json({ user: null });
      return;
    }
    res.json({ user: toSessionUser(req.currentUser, req.session.modUnlocked) });
  });

  app.post('/api/auth/demo', authLimiter, (_req, res) => {
    const db = getDb();
    const demoUser = db.users.find((u) => u.id === 'user_aanya');
    if (!demoUser || demoUser.status === 'deleted' || demoUser.status === 'suspended') {
      res.status(404).json({ error: 'Demo reader profile is currently unavailable.' });
      return;
    }
    const token = signSessionToken({ uid: demoUser.id, role: demoUser.role });
    res.json({ token, user: toSessionUser(demoUser) });
  });

  app.post('/api/auth/register', authLimiter, (req, res) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayNameInput = sanitizeText(req.body?.displayName, 80);

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const db = getDb();
    const existing = db.users.find((u) => u.email.toLowerCase() === email && u.status !== 'deleted');
    if (existing) {
      res.status(409).json({
        error: 'An account with this email already exists. Please sign in or reset your password.',
      });
      return;
    }

    const derivedName =
      displayNameInput ||
      email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const verificationCode = String(crypto.randomInt(100000, 999999));
    const newUser: StoredUser = {
      id: `user_${crypto.randomBytes(6).toString('hex')}`,
      displayName: derivedName,
      email,
      passwordHash: hashSecret(password),
      bio: 'Reader on ReadCircle exploring Indian fiction and non-fiction.',
      city: 'India',
      interestsLabel: 'Literary Fiction',
      avatarUrl: '',
      role: 'reader',
      status: 'pending',
      emailVerified: false,
      verificationCode,
      verificationExpiresAt: Date.now() + 1000 * 60 * 30,
      resetCode: null,
      resetExpiresAt: null,
      preferences: {
        publicShelves: true,
        hideSpoilersByDefault: true,
      },
      isDemo: false,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    saveDb();

    const token = signSessionToken({ uid: newUser.id, role: newUser.role });
    res.status(201).json({
      token,
      user: toSessionUser(newUser),
      verificationCodeHint: verificationCode,
      message: 'Account created. Verify your email code to publish reviews and reports.',
    });
  });

  app.post('/api/auth/verify-email', authLimiter, requireAuth, (req: AuthedRequest, res) => {
    const code = sanitizeText(req.body?.code, 16);
    const db = getDb();
    const user = db.users.find((u) => u.id === req.currentUser!.id)!;

    if (user.emailVerified) {
      res.json({ user: toSessionUser(user, req.session?.modUnlocked), message: 'Email already verified.' });
      return;
    }
    if (!user.verificationCode || !user.verificationExpiresAt || user.verificationExpiresAt < Date.now()) {
      res.status(400).json({ error: 'Verification code has expired. Request a new code.' });
      return;
    }
    if (code !== user.verificationCode) {
      res.status(400).json({ error: 'Invalid verification code.' });
      return;
    }

    user.emailVerified = true;
    user.status = 'active';
    user.verificationCode = null;
    user.verificationExpiresAt = null;
    saveDb();

    res.json({ user: toSessionUser(user, req.session?.modUnlocked), message: 'Email verified successfully.' });
  });

  app.post('/api/auth/resend-verification', authLimiter, requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.currentUser!.id)!;
    if (user.emailVerified) {
      res.json({ message: 'Your email is already verified.' });
      return;
    }
    const verificationCode = String(crypto.randomInt(100000, 999999));
    user.verificationCode = verificationCode;
    user.verificationExpiresAt = Date.now() + 1000 * 60 * 30;
    saveDb();
    res.json({
      verificationCodeHint: verificationCode,
      message: 'A fresh verification code has been generated.',
    });
  });

  app.post('/api/auth/login', authLimiter, (req, res) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter a valid email address and password.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.status !== 'deleted');
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.status === 'suspended') {
      res.status(403).json({ error: 'This account is currently suspended by moderation.' });
      return;
    }
    if (!user.passwordHash) {
      res.status(400).json({
        error: 'This is a demo profile. Use "Continue as Demo Reader" or register a personal account.',
      });
      return;
    }
    if (!verifySecret(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signSessionToken({ uid: user.id, role: user.role });
    res.json({ token, user: toSessionUser(user) });
  });

  app.post('/api/auth/forgot-password', authLimiter, (req, res) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const db = getDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email && u.status !== 'deleted' && u.passwordHash !== null
    );
    let resetCodeHint: string | undefined;
    if (user) {
      const code = String(crypto.randomInt(100000, 999999));
      user.resetCode = code;
      user.resetExpiresAt = Date.now() + 1000 * 60 * 15;
      resetCodeHint = code;
      saveDb();
    }
    res.json({
      message: 'If an account matches this email, a time-limited reset code has been issued.',
      resetCodeHint,
    });
  });

  app.post('/api/auth/reset-password', authLimiter, (req, res) => {
    const email = sanitizeText(req.body?.email, 160).toLowerCase();
    const code = sanitizeText(req.body?.code, 16);
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!isValidEmail(email) || !code || newPassword.length < 8) {
      res.status(400).json({ error: 'Provide email, reset code, and a password of at least 8 characters.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.status !== 'deleted');
    if (
      !user ||
      !user.resetCode ||
      !user.resetExpiresAt ||
      user.resetExpiresAt < Date.now() ||
      user.resetCode !== code
    ) {
      res.status(400).json({ error: 'Reset code is invalid or has expired.' });
      return;
    }

    user.passwordHash = hashSecret(newPassword);
    user.resetCode = null;
    user.resetExpiresAt = null;
    saveDb();

    res.json({ message: 'Password updated. You can now sign in with your new password.' });
  });

  app.post('/api/auth/logout', attachOptionalAuth, (req: AuthedRequest, res) => {
    if (req.session) {
      const db = getDb();
      if (!db.revokedJtis.includes(req.session.jti)) {
        db.revokedJtis.push(req.session.jti);
        if (db.revokedJtis.length > 500) {
          db.revokedJtis = db.revokedJtis.slice(-500);
        }
        saveDb();
      }
    }
    res.json({ ok: true });
  });

  // --- Books & Discovery ---

  app.get('/api/books', attachOptionalAuth, (req: AuthedRequest, res) => {
    const q = sanitizeText(req.query.q, 100).toLowerCase();
    const genre = sanitizeText(req.query.genre, 32).toLowerCase();
    const sort = sanitizeText(req.query.sort, 24).toLowerCase() || 'relevance';
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(24, Math.max(1, parseInt(String(req.query.limit || '5'), 10) || 5));

    const db = getDb();
    const userId = req.currentUser?.id;

    let items: Book[] = db.books.map((book) => {
      const withStats = computeBookStats(db, book);
      const entry = userId
        ? db.libraryEntries.find((e) => e.userId === userId && e.bookId === book.id) || null
        : null;
      return { ...withStats, userLibraryEntry: entry };
    });

    if (genre && genre !== 'all') {
      items = items.filter((b) => b.genreSlug === genre);
    }

    if (q) {
      items = items.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.genreLabel.toLowerCase().includes(q) ||
          b.genreSlug.toLowerCase().includes(q)
      );
    }

    if (sort === 'rating') {
      items.sort((a, b) => (b.aggregateRating || 0) - (a.aggregateRating || 0));
    } else if (sort === 'title') {
      items.sort((a, b) => a.title.localeCompare(b.title));
    }

    const total = items.length;
    const start = (page - 1) * limit;
    const paged = items.slice(start, start + limit);

    res.json({
      books: paged,
      total,
      page,
      limit,
      hasMore: start + paged.length < total,
    });
  });

  app.get('/api/books/:id', attachOptionalAuth, (req: AuthedRequest, res) => {
    const bookId = sanitizeText(req.params.id, 64);
    const db = getDb();
    const book = db.books.find((b) => b.id === bookId);
    if (!book) {
      res.status(404).json({ error: 'Book not found in catalogue.' });
      return;
    }

    const userId = req.currentUser?.id;
    const blockedIds = userId
      ? new Set(db.blocks.filter((b) => b.blockerId === userId).map((b) => b.targetId))
      : new Set<string>();

    const reviews = db.reviews
      .filter((r) => r.bookId === book.id && r.status === 'published' && !blockedIds.has(r.userId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => ({
        id: r.id,
        bookId: r.bookId,
        bookTitle: book.title,
        userId: r.userId,
        authorName: r.authorName,
        rating: r.rating,
        body: r.body,
        hasSpoiler: r.hasSpoiler,
        spoilerNote: r.spoilerNote,
        status: r.status,
        helpfulCount: r.helpfulCount,
        likedByMe: userId ? r.likedUserIds.includes(userId) : false,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }));

    const withStats = computeBookStats(db, book);
    const entry = userId
      ? db.libraryEntries.find((e) => e.userId === userId && e.bookId === book.id) || null
      : null;

    res.json({
      book: { ...withStats, userLibraryEntry: entry },
      reviews,
    });
  });

  // --- Personal Library & Reading Progress ---

  app.get('/api/library', requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const userId = req.currentUser!.id;
    const entries = db.libraryEntries
      .filter((e) => e.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((entry) => {
        const book = db.books.find((b) => b.id === entry.bookId);
        const userReview = db.reviews.find(
          (r) => r.userId === userId && r.bookId === entry.bookId && r.status === 'published'
        );
        return {
          ...entry,
          book: book ? computeBookStats(db, book) : undefined,
          userRating: userReview ? userReview.rating : null,
        };
      });

    res.json({ entries });
  });

  app.put('/api/library/:bookId', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const bookId = sanitizeText(req.params.bookId, 64);
    const statusRaw = sanitizeText(req.body?.status, 16) as ReadingStatus;
    const pageRaw = req.body?.currentPage;

    if (!['reading', 'want', 'read'].includes(statusRaw)) {
      res.status(400).json({ error: 'Invalid reading status.' });
      return;
    }

    const db = getDb();
    const book = db.books.find((b) => b.id === bookId);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    const userId = req.currentUser!.id;
    let entry = db.libraryEntries.find((e) => e.userId === userId && e.bookId === bookId);

    let requestedPage = entry ? entry.currentPage : 0;
    if (pageRaw !== undefined) {
      const parsed = Number(pageRaw);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > book.totalPages) {
        res.status(400).json({
          error: `Page progress must be between 0 and ${book.totalPages}.`,
        });
        return;
      }
      requestedPage = Math.floor(parsed);
    }

    const normalized = normalizeStatusTransition(statusRaw, requestedPage, book.totalPages);
    const now = new Date().toISOString();

    if (entry) {
      entry.status = normalized.status;
      entry.currentPage = normalized.currentPage;
      entry.updatedAt = now;
      if (normalized.status === 'read' && !entry.completedAt) {
        entry.completedAt = now;
      }
    } else {
      entry = {
        id: `lib_${crypto.randomBytes(6).toString('hex')}`,
        userId,
        bookId,
        status: normalized.status,
        currentPage: normalized.currentPage,
        updatedAt: now,
        completedAt: normalized.status === 'read' ? now : undefined,
      };
      db.libraryEntries.push(entry);
    }

    saveDb();
    res.json({ entry: { ...entry, book: computeBookStats(db, book) } });
  });

  app.delete('/api/library/:bookId', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const bookId = sanitizeText(req.params.bookId, 64);
    const db = getDb();
    const userId = req.currentUser!.id;
    const before = db.libraryEntries.length;
    db.libraryEntries = db.libraryEntries.filter(
      (e) => !(e.userId === userId && e.bookId === bookId)
    );
    if (db.libraryEntries.length === before) {
      res.status(404).json({ error: 'Book was not found in your library.' });
      return;
    }
    saveDb();
    res.json({ ok: true });
  });

  // --- Reviews & Spoiler Controls ---

  app.get('/api/reviews/community', attachOptionalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const userId = req.currentUser?.id;
    const blockedIds = userId
      ? new Set(db.blocks.filter((b) => b.blockerId === userId).map((b) => b.targetId))
      : new Set<string>();

    const reviews = db.reviews
      .filter((r) => r.status === 'published' && !blockedIds.has(r.userId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map((r) => {
        const book = db.books.find((b) => b.id === r.bookId);
        return {
          id: r.id,
          bookId: r.bookId,
          bookTitle: book?.title || r.bookId,
          userId: r.userId,
          authorName: r.authorName,
          rating: r.rating,
          body: r.body,
          hasSpoiler: r.hasSpoiler,
          spoilerNote: r.spoilerNote,
          status: r.status,
          helpfulCount: r.helpfulCount,
          likedByMe: userId ? r.likedUserIds.includes(userId) : false,
          createdAt: r.createdAt,
        };
      });

    res.json({ reviews });
  });

  app.post('/api/books/:bookId/reviews', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const user = req.currentUser!;
    if (!user.emailVerified) {
      res.status(403).json({
        error: 'Please verify your email address before publishing reviews.',
      });
      return;
    }

    const bookId = sanitizeText(req.params.bookId, 64);
    const rating = Number(req.body?.rating);
    const body = sanitizeText(req.body?.body, 2000);
    const hasSpoiler = Boolean(req.body?.hasSpoiler);
    const spoilerNote = sanitizeText(req.body?.spoilerNote, 120);

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }
    if (!body || body.length < 3) {
      res.status(400).json({ error: 'Please write at least a brief review before publishing.' });
      return;
    }

    const db = getDb();
    const book = db.books.find((b) => b.id === bookId);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    const now = new Date().toISOString();
    let review = db.reviews.find(
      (r) => r.bookId === bookId && r.userId === user.id && r.status === 'published'
    );

    if (review) {
      review.rating = rating;
      review.body = body;
      review.hasSpoiler = hasSpoiler;
      review.spoilerNote = hasSpoiler ? spoilerNote || 'contains plot spoilers' : undefined;
      review.updatedAt = now;
    } else {
      review = {
        id: `rev_${crypto.randomBytes(6).toString('hex')}`,
        bookId,
        userId: user.id,
        authorName: user.displayName,
        rating,
        body,
        hasSpoiler,
        spoilerNote: hasSpoiler ? spoilerNote || 'contains plot spoilers' : undefined,
        status: 'published',
        helpfulCount: 0,
        likedUserIds: [],
        createdAt: now,
      };
      db.reviews.unshift(review);
    }

    saveDb();
    const updatedBook = computeBookStats(db, book);
    res.status(201).json({
      review: {
        ...review,
        bookTitle: book.title,
        likedByMe: review.likedUserIds.includes(user.id),
      },
      book: updatedBook,
    });
  });

  app.delete('/api/reviews/:reviewId', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const reviewId = sanitizeText(req.params.reviewId, 64);
    const db = getDb();
    const review = db.reviews.find((r) => r.id === reviewId && r.status === 'published');
    if (!review) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    const user = req.currentUser!;
    const isMod = user.role === 'moderator' || user.role === 'admin' || req.session?.modUnlocked;
    if (review.userId !== user.id && !isMod) {
      res.status(403).json({ error: 'You can only delete your own reviews.' });
      return;
    }
    review.status = 'removed';
    saveDb();
    res.json({ ok: true });
  });

  app.post('/api/reviews/:reviewId/helpful', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const reviewId = sanitizeText(req.params.reviewId, 64);
    const db = getDb();
    const review = db.reviews.find((r) => r.id === reviewId && r.status === 'published');
    if (!review) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    const userId = req.currentUser!.id;
    const idx = review.likedUserIds.indexOf(userId);
    if (idx === -1) {
      review.likedUserIds.push(userId);
      review.helpfulCount += 1;
    } else {
      review.likedUserIds.splice(idx, 1);
      review.helpfulCount = Math.max(0, review.helpfulCount - 1);
    }
    saveDb();
    res.json({
      helpfulCount: review.helpfulCount,
      likedByMe: idx === -1,
    });
  });

  // --- Reader Circle, Profiles, Follow/Block & Settings ---

  function buildCircleReader(target: StoredUser, viewerId?: string): CircleReader {
    const db = getDb();
    const followersCount = db.follows.filter((f) => f.targetId === target.id).length;
    const followingCount = db.follows.filter((f) => f.followerId === target.id).length;
    const libraryCount = db.libraryEntries.filter((e) => e.userId === target.id).length;
    const isFollowing = viewerId
      ? db.follows.some((f) => f.followerId === viewerId && f.targetId === target.id)
      : false;
    const isBlocked = viewerId
      ? db.blocks.some((b) => b.blockerId === viewerId && b.targetId === target.id)
      : false;

    return {
      id: target.id,
      displayName: target.displayName,
      bio: target.bio,
      city: target.city,
      avatarUrl: target.avatarUrl,
      interestsLabel: target.interestsLabel,
      libraryCount,
      followersCount,
      followingCount,
      isFollowing,
      isBlocked,
      publicShelves: target.preferences.publicShelves,
    };
  }

  app.get('/api/users/circle', attachOptionalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const viewerId = req.currentUser?.id;
    const readers = db.users
      .filter((u) => u.status === 'active' && u.id !== viewerId && u.role === 'reader')
      .map((u) => buildCircleReader(u, viewerId));
    res.json({ readers });
  });

  app.get('/api/users/:userId', attachOptionalAuth, (req: AuthedRequest, res) => {
    const requestedId = sanitizeText(req.params.userId, 64);
    const db = getDb();
    const targetId = requestedId === 'me' && req.currentUser ? req.currentUser.id : requestedId;
    const target = db.users.find((u) => u.id === targetId && u.status !== 'deleted');
    if (!target) {
      res.status(404).json({ error: 'Reader profile not found.' });
      return;
    }

    const viewerId = req.currentUser?.id;
    const isOwner = viewerId === target.id;
    const blockedByTarget = viewerId
      ? db.blocks.some((b) => b.blockerId === target.id && b.targetId === viewerId)
      : false;

    if (blockedByTarget && !isOwner) {
      res.status(403).json({ error: 'This profile is unavailable.' });
      return;
    }

    const reader = buildCircleReader(target, viewerId);
    const followers = db.follows
      .filter((f) => f.targetId === target.id)
      .map((f) => db.users.find((u) => u.id === f.followerId))
      .filter((u): u is StoredUser => Boolean(u && u.status === 'active'))
      .map((u) => ({ id: u.id, displayName: u.displayName, city: u.city }));

    const following = db.follows
      .filter((f) => f.followerId === target.id)
      .map((f) => db.users.find((u) => u.id === f.targetId))
      .filter((u): u is StoredUser => Boolean(u && u.status === 'active'))
      .map((u) => ({ id: u.id, displayName: u.displayName, city: u.city }));

    const canViewShelves = isOwner || target.preferences.publicShelves;
    const activity = canViewShelves
      ? db.libraryEntries
          .filter((e) => e.userId === target.id)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          .map((e) => {
            const book = db.books.find((b) => b.id === e.bookId);
            const rev = db.reviews.find(
              (r) => r.userId === target.id && r.bookId === e.bookId && r.status === 'published'
            );
            return {
              bookId: e.bookId,
              bookTitle: book?.title || e.bookId,
              bookAuthor: book?.author || '',
              coverUrl: book?.coverUrl,
              totalPages: book?.totalPages || 100,
              status: e.status,
              currentPage: e.currentPage,
              rating: rev ? rev.rating : null,
              updatedAt: e.updatedAt,
            };
          })
      : [];

    const payload: PublicProfileData = {
      reader,
      followers,
      following,
      activity,
    };

    res.json(payload);
  });

  app.post('/api/users/:userId/follow', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const targetId = sanitizeText(req.params.userId, 64);
    const followerId = req.currentUser!.id;
    if (targetId === followerId) {
      res.status(400).json({ error: 'You cannot follow yourself.' });
      return;
    }
    const db = getDb();
    const target = db.users.find((u) => u.id === targetId && u.status === 'active');
    if (!target) {
      res.status(404).json({ error: 'Reader not found.' });
      return;
    }
    const isBlocked = db.blocks.some(
      (b) =>
        (b.blockerId === followerId && b.targetId === targetId) ||
        (b.blockerId === targetId && b.targetId === followerId)
    );
    if (isBlocked) {
      res.status(403).json({ error: 'Follow action is unavailable due to block settings.' });
      return;
    }

    const existingIdx = db.follows.findIndex(
      (f) => f.followerId === followerId && f.targetId === targetId
    );
    if (existingIdx === -1) {
      db.follows.push({ followerId, targetId, createdAt: new Date().toISOString() });
    } else {
      db.follows.splice(existingIdx, 1);
    }
    saveDb();
    res.json({ isFollowing: existingIdx === -1 });
  });

  app.post('/api/users/:userId/block', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const targetId = sanitizeText(req.params.userId, 64);
    const blockerId = req.currentUser!.id;
    if (targetId === blockerId) {
      res.status(400).json({ error: 'You cannot block yourself.' });
      return;
    }
    const db = getDb();
    const existingIdx = db.blocks.findIndex(
      (b) => b.blockerId === blockerId && b.targetId === targetId
    );
    if (existingIdx === -1) {
      db.blocks.push({ blockerId, targetId, createdAt: new Date().toISOString() });
      db.follows = db.follows.filter(
        (f) =>
          !(
            (f.followerId === blockerId && f.targetId === targetId) ||
            (f.followerId === targetId && f.targetId === blockerId)
          )
      );
    } else {
      db.blocks.splice(existingIdx, 1);
    }
    saveDb();
    res.json({ isBlocked: existingIdx === -1 });
  });

  app.patch('/api/profile', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const displayName = sanitizeText(req.body?.displayName, 80);
    const bio = sanitizeText(req.body?.bio, 400);
    const city = sanitizeText(req.body?.city, 80);

    if (!displayName || displayName.length < 2) {
      res.status(400).json({ error: 'Display name must be at least 2 characters.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.id === req.currentUser!.id)!;
    user.displayName = displayName;
    user.bio = bio;
    if (city) user.city = city;

    for (const review of db.reviews) {
      if (review.userId === user.id) {
        review.authorName = displayName;
      }
    }

    saveDb();
    res.json({ user: toSessionUser(user, req.session?.modUnlocked) });
  });

  app.patch('/api/profile/preferences', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.currentUser!.id)!;
    if (typeof req.body?.publicShelves === 'boolean') {
      user.preferences.publicShelves = req.body.publicShelves;
    }
    if (typeof req.body?.hideSpoilersByDefault === 'boolean') {
      user.preferences.hideSpoilersByDefault = req.body.hideSpoilersByDefault;
    }
    saveDb();
    res.json({ user: toSessionUser(user, req.session?.modUnlocked) });
  });

  app.post('/api/account/delete', authLimiter, requireAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.currentUser!.id)!;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmText = sanitizeText(req.body?.confirmText, 40);

    if (user.passwordHash) {
      if (!password || !verifySecret(password, user.passwordHash)) {
        res.status(401).json({ error: 'Password confirmation failed.' });
        return;
      }
    } else if (confirmText.toUpperCase() !== 'DELETE') {
      res.status(400).json({ error: 'Type DELETE to confirm demo session reset/deletion.' });
      return;
    }

    if (user.isDemo) {
      // For the shared demo profile, log the audit record and sign out without bricking future demo visits
      db.auditEvents.unshift({
        id: `aud_${crypto.randomBytes(4).toString('hex')}`,
        timestamp: formatAuditTimestamp(),
        action: 'Account deletion simulation',
        reason: 'Demo reader confirmed account deletion flow',
        actor: user.displayName,
      });
      if (req.session) db.revokedJtis.push(req.session.jti);
      saveDb();
      res.json({ ok: true, message: 'Deletion request recorded and session closed.' });
      return;
    }

    user.status = 'deleted';
    user.displayName = 'Deleted Reader';
    user.bio = '';
    user.email = `deleted_${user.id}@anonymized.local`;
    db.libraryEntries = db.libraryEntries.filter((e) => e.userId !== user.id);
    db.follows = db.follows.filter((f) => f.followerId !== user.id && f.targetId !== user.id);
    db.auditEvents.unshift({
      id: `aud_${crypto.randomBytes(4).toString('hex')}`,
      timestamp: formatAuditTimestamp(),
      action: 'Account deleted & anonymized',
      reason: 'User-confirmed account deletion request',
      actor: 'system',
    });
    if (req.session) db.revokedJtis.push(req.session.jti);
    saveDb();
    res.json({ ok: true, message: 'Account access disabled and personal reading history anonymized.' });
  });

  // --- Reporting & Moderation Queue (RBAC Protected) ---

  app.post('/api/reports', writeLimiter, requireAuth, (req: AuthedRequest, res) => {
    const user = req.currentUser!;
    if (!user.emailVerified) {
      res.status(403).json({ error: 'Please verify your email before submitting content reports.' });
      return;
    }

    const targetType = sanitizeText(req.body?.targetType, 20) as 'review' | 'comment' | 'user';
    const targetId = sanitizeText(req.body?.targetId, 64);
    const targetSummary = sanitizeText(req.body?.targetSummary, 140);
    const excerpt = sanitizeText(req.body?.excerpt, 300);
    const reasonCode = sanitizeText(req.body?.reason, 40);

    if (!targetId || !reasonCode) {
      res.status(400).json({ error: 'Target and reason are required to submit a report.' });
      return;
    }

    const reasonLabels: Record<string, string> = {
      unmarked_spoiler: 'Unmarked Spoiler',
      spam: 'Spam / Promo',
      harassment: 'Harassment',
      off_topic: 'Off-topic / Misleading',
    };

    const db = getDb();
    const existing = db.reports.find(
      (r) => r.targetId === targetId && r.status === 'pending'
    );
    if (existing) {
      if (existing.reporterIds.includes(user.id)) {
        res.status(429).json({ error: 'You have already reported this item.' });
        return;
      }
      existing.reporterIds.push(user.id);
      existing.reporterCount += 1;
      saveDb();
      res.status(201).json({ reportCode: existing.code, message: 'Report recorded for moderator review.' });
      return;
    }

    const reviewTarget =
      targetType === 'review' ? db.reviews.find((r) => r.id === targetId) : undefined;
    const code = `#RC-${db.nextReportNumber}`;
    db.nextReportNumber += 1;

    db.reports.unshift({
      id: `rep_${crypto.randomBytes(5).toString('hex')}`,
      code,
      targetType: targetType || 'review',
      targetId,
      targetSummary: targetSummary || 'Reported community review',
      targetAuthorId: reviewTarget?.userId,
      targetAuthorName: reviewTarget?.authorName,
      excerpt: excerpt || reviewTarget?.body.slice(0, 180) || 'Reported content',
      category: reasonLabels[reasonCode] || 'Policy Review',
      reporterCount: 1,
      reporterIds: [user.id],
      suggestedReason: `${reasonLabels[reasonCode] || 'Community report'} flagged by reader`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });

    saveDb();
    res.status(201).json({ reportCode: code, message: 'Report submitted to the moderation queue.' });
  });

  app.get('/api/moderation/access-status', attachOptionalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const envPasscode = (process.env.MODERATOR_PASSCODE || '').trim();
    const requiresSetup = !envPasscode && !db.moderatorPasscodeHash;
    const user = req.currentUser;
    const hasAccess = Boolean(
      user && (user.role === 'moderator' || user.role === 'admin' || req.session?.modUnlocked)
    );
    res.json({ requiresSetup, hasAccess });
  });

  app.post('/api/moderation/claim-access', authLimiter, attachOptionalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const envPasscode = (process.env.MODERATOR_PASSCODE || '').trim();
    if (envPasscode || db.moderatorPasscodeHash) {
      res.status(409).json({ error: 'Moderator passcode is already configured. Use unlock instead.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 64) {
      res.status(400).json({ error: 'Choose a moderator passcode between 6 and 64 characters.' });
      return;
    }

    db.moderatorPasscodeHash = hashSecret(passcode);
    const modUser = db.users.find((u) => u.id === 'user_kavita')!;
    const actorUser = req.currentUser || modUser;
    db.auditEvents.unshift({
      id: `aud_${crypto.randomBytes(4).toString('hex')}`,
      timestamp: formatAuditTimestamp(),
      action: 'Moderator passcode claimed',
      reason: 'Initial moderator workspace security setup',
      actor: actorUser.displayName,
    });
    saveDb();

    const token = signSessionToken({
      uid: actorUser.id,
      role: actorUser.role,
      modUnlocked: true,
    });
    res.json({ token, user: toSessionUser(actorUser, true) });
  });

  app.post('/api/moderation/unlock', authLimiter, attachOptionalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const envPasscode = (process.env.MODERATOR_PASSCODE || '').trim();

    let valid = false;
    if (envPasscode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (db.moderatorPasscodeHash) {
      valid = verifySecret(passcode, db.moderatorPasscodeHash);
    }

    if (!valid) {
      res.status(403).json({ error: 'Invalid moderator passcode.' });
      return;
    }

    const modUser = db.users.find((u) => u.id === 'user_kavita')!;
    const actorUser = req.currentUser || modUser;
    const token = signSessionToken({
      uid: actorUser.id,
      role: actorUser.role,
      modUnlocked: true,
    });
    res.json({ token, user: toSessionUser(actorUser, true) });
  });

  app.get('/api/moderation/queue', requireModerator, (_req, res) => {
    const db = getDb();
    const pendingReports = db.reports.filter((r) => r.status === 'pending');
    const suspendedUsers = db.users
      .filter((u) => u.status === 'suspended')
      .map((u) => ({ id: u.id, displayName: u.displayName, email: u.email, city: u.city }));
    res.json({
      reports: pendingReports,
      auditEvents: db.auditEvents,
      suspendedUsers,
    });
  });

  app.post('/api/moderation/reports/:reportId/resolve', writeLimiter, requireModerator, (req: AuthedRequest, res) => {
    const reportId = sanitizeText(req.params.reportId, 64);
    const decision = sanitizeText(req.body?.decision, 24);
    const reason = sanitizeText(req.body?.reason, 240);

    if (!['dismiss', 'remove', 'suspend'].includes(decision)) {
      res.status(400).json({ error: 'Invalid moderation decision.' });
      return;
    }
    if (!reason || reason.length < 3) {
      res.status(400).json({ error: 'A moderation reason is required for the audit log.' });
      return;
    }

    const db = getDb();
    const report = db.reports.find((r) => r.id === reportId);
    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    const actorLabel =
      req.currentUser?.id === 'user_kavita'
        ? 'mod_kavita'
        : req.currentUser?.displayName || 'mod_current';

    let actionText = '';
    if (decision === 'dismiss') {
      report.status = 'dismissed';
      actionText = `Dismissed report (${report.code})`;
    } else if (decision === 'remove') {
      report.status = 'removed';
      actionText = `Removed content (${report.code})`;
      if (report.targetType === 'review') {
        const rev = db.reviews.find((r) => r.id === report.targetId);
        if (rev) rev.status = 'removed';
      }
    } else if (decision === 'suspend') {
      report.status = 'suspended';
      actionText = `Suspended account 7d (${report.code})`;
      if (report.targetType === 'review') {
        const rev = db.reviews.find((r) => r.id === report.targetId);
        if (rev) rev.status = 'removed';
      }
      if (report.targetAuthorId) {
        const targetUser = db.users.find((u) => u.id === report.targetAuthorId);
        if (targetUser && !targetUser.isDemo) {
          targetUser.status = 'suspended';
        }
      }
    }

    const auditEntry = {
      id: `aud_${crypto.randomBytes(4).toString('hex')}`,
      timestamp: formatAuditTimestamp(),
      action: actionText,
      reason,
      actor: actorLabel,
      targetSummary: report.targetSummary,
    };
    db.auditEvents.unshift(auditEntry);
    saveDb();

    res.json({ ok: true, auditEntry });
  });

  app.post('/api/admin/users/:userId/restore', writeLimiter, requireModerator, (req: AuthedRequest, res) => {
    const userId = sanitizeText(req.params.userId, 64);
    const db = getDb();
    const target = db.users.find((u) => u.id === userId);
    if (!target) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    target.status = 'active';
    db.auditEvents.unshift({
      id: `aud_${crypto.randomBytes(4).toString('hex')}`,
      timestamp: formatAuditTimestamp(),
      action: `Restored account (${target.displayName})`,
      reason: sanitizeText(req.body?.reason, 200) || 'Account restored by moderator',
      actor: req.currentUser?.displayName || 'mod_current',
    });
    saveDb();
    res.json({ ok: true });
  });
}
