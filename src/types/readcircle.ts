export type UserRole = 'reader' | 'moderator' | 'admin';

export type AccountStatus = 'pending' | 'active' | 'suspended' | 'deleted';

export type ReadingStatus = 'reading' | 'want' | 'read';

export type BookGenreSlug = 'fiction' | 'nonfiction' | 'mythology';

export interface UserPreferences {
  publicShelves: boolean;
  hideSpoilersByDefault: boolean;
}

export interface SessionUser {
  id: string;
  displayName: string;
  email: string;
  bio: string;
  city: string;
  avatarUrl: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  preferences: UserPreferences;
  isDemo: boolean;
  moderatorUnlocked?: boolean;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  genreSlug: BookGenreSlug;
  genreLabel: string;
  totalPages: number;
  publishedYear: number;
  description: string;
  coverUrl?: string;
  baseRating: number;
  baseRatingCount: number;
  aggregateRating?: number;
  ratingCount?: number;
  reviewCount?: number;
  userLibraryEntry?: LibraryEntry | null;
}

export interface LibraryEntry {
  id: string;
  userId: string;
  bookId: string;
  status: ReadingStatus;
  currentPage: number;
  updatedAt: string;
  completedAt?: string;
  book?: Book;
  userRating?: number | null;
}

export interface Review {
  id: string;
  bookId: string;
  bookTitle?: string;
  userId: string;
  authorName: string;
  authorAvatar?: string;
  rating: number;
  body: string;
  hasSpoiler: boolean;
  spoilerNote?: string;
  status: 'published' | 'removed';
  helpfulCount: number;
  likedByMe?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CircleReader {
  id: string;
  displayName: string;
  bio: string;
  city: string;
  avatarUrl: string;
  interestsLabel: string;
  libraryCount: number;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
  isBlocked: boolean;
  publicShelves: boolean;
}

export interface PublicProfileData {
  reader: CircleReader;
  followers: Array<{ id: string; displayName: string; city: string }>;
  following: Array<{ id: string; displayName: string; city: string }>;
  activity: Array<{
    bookId: string;
    bookTitle: string;
    bookAuthor: string;
    coverUrl?: string;
    totalPages: number;
    status: ReadingStatus;
    currentPage: number;
    rating?: number | null;
    updatedAt: string;
  }>;
}

export interface ModerationReport {
  id: string;
  code: string;
  targetType: 'review' | 'comment' | 'user';
  targetId: string;
  targetSummary: string;
  targetAuthorId?: string;
  targetAuthorName?: string;
  excerpt: string;
  category: string;
  reporterCount: number;
  suggestedReason: string;
  status: 'pending' | 'dismissed' | 'removed' | 'suspended';
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  action: string;
  reason: string;
  actor: string;
  targetSummary?: string;
}
