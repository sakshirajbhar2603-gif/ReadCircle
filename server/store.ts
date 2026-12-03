import fs from 'node:fs';
import path from 'node:path';
import type {
  AccountStatus,
  AuditEvent,
  Book,
  LibraryEntry,
  ModerationReport,
  ReadingStatus,
  Review,
  UserPreferences,
  UserRole,
} from '../src/types/readcircle.ts';

export interface StoredUser {
  id: string;
  displayName: string;
  email: string;
  passwordHash: string | null;
  bio: string;
  city: string;
  interestsLabel: string;
  avatarUrl: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  verificationCode: string | null;
  verificationExpiresAt: number | null;
  resetCode: string | null;
  resetExpiresAt: number | null;
  preferences: UserPreferences;
  isDemo: boolean;
  createdAt: string;
}

export interface StoredReview extends Review {
  likedUserIds: string[];
}

export interface StoredReport extends ModerationReport {
  reporterIds: string[];
}

export interface FollowEdge {
  followerId: string;
  targetId: string;
  createdAt: string;
}

export interface BlockEdge {
  blockerId: string;
  targetId: string;
  createdAt: string;
}

export interface ReadCircleDatabase {
  users: StoredUser[];
  books: Book[];
  libraryEntries: LibraryEntry[];
  reviews: StoredReview[];
  follows: FollowEdge[];
  blocks: BlockEdge[];
  reports: StoredReport[];
  auditEvents: AuditEvent[];
  revokedJtis: string[];
  moderatorPasscodeHash: string | null;
  nextReportNumber: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'readcircle.json');

const AVATAR_AANYA =
  'https://lh3.googleusercontent.com/aida/ALJJyrAtGqmQaPKzeG54S9dR-jV2p9uf0ZN4sVKXV35pT03q2MW1js3uu1qxt5aaYJJ3c7Zv5wUu66RsLPmET2a3wqsMey6I49TDgJJ3xYLQRN66HDrVlFx2WjY4Tn7RV29HL7iluAS7q60lp2m0hqV1jcUGll2QjeRUzcftRWtxDAZ9j9GKIhXBIyFeoxEbuXruYF_zo3gC2PpthM3g3jZqzzy0tlAIQQ-Nn46a4DfIXLViBw-zZoGT';

export const HERO_IMAGE_URL =
  'https://lh3.googleusercontent.com/aida/ALJJyrAQXvRM9ho62fluMEoOTx8im2z2WpOmeO1ZJmbANGQlu_dbZMrVLqwy4GfKO1nj3ur3-WMK6gqTxHy1J0aTGcXr8NjaViBTgw6gbCoksNydoM7t6TQIGIkaPr2EgBOdYrga1OnfRifLNQf2o7t_QEv6IOuqb7X-JilNOPVj7t1QwOV4yAWfJwa_WDTB4MNJPYnMkhR8epcVYGLQ74udPgME7zFd7qfLHxWLtskho2F0eym3Mrbml5W_Did-I2U';

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 3600 * 1000).toISOString();
}

function createSeedDatabase(): ReadCircleDatabase {
  const users: StoredUser[] = [
    {
      id: 'user_aanya',
      displayName: 'Aanya Verma',
      email: 'aanya.verma@pune.edu.in',
      passwordHash: null,
      bio: 'Literature & economics student in Pune. Reading Indian fiction, natural history, and slow essays between lectures.',
      city: 'Pune',
      interestsLabel: 'Literary Fiction & History',
      avatarUrl: AVATAR_AANYA,
      role: 'reader',
      status: 'active',
      emailVerified: true,
      verificationCode: null,
      verificationExpiresAt: null,
      resetCode: null,
      resetExpiresAt: null,
      preferences: {
        publicShelves: true,
        hideSpoilersByDefault: true,
      },
      isDemo: true,
      createdAt: daysAgoIso(45),
    },
    {
      id: 'user_rohan',
      displayName: 'Rohan Kulkarni',
      email: 'rohan.kulkarni@pune.in',
      passwordHash: null,
      bio: 'Working professional reading South Asian fiction, natural history, and narrative non-fiction.',
      city: 'Pune',
      interestsLabel: 'Fiction & History',
      avatarUrl: '',
      role: 'reader',
      status: 'active',
      emailVerified: true,
      verificationCode: null,
      verificationExpiresAt: null,
      resetCode: null,
      resetExpiresAt: null,
      preferences: {
        publicShelves: true,
        hideSpoilersByDefault: true,
      },
      isDemo: true,
      createdAt: daysAgoIso(60),
    },
    {
      id: 'user_meera',
      displayName: 'Meera Subramanian',
      email: 'meera.subramanian@blr.in',
      passwordHash: null,
      bio: 'Translated fiction enthusiast in Bengaluru building a steady evening reading habit.',
      city: 'Bengaluru',
      interestsLabel: 'Translated Fiction',
      avatarUrl: '',
      role: 'reader',
      status: 'active',
      emailVerified: true,
      verificationCode: null,
      verificationExpiresAt: null,
      resetCode: null,
      resetExpiresAt: null,
      preferences: {
        publicShelves: true,
        hideSpoilersByDefault: true,
      },
      isDemo: true,
      createdAt: daysAgoIso(32),
    },
    {
      id: 'user_kavita',
      displayName: 'Kavita Deshmukh',
      email: 'mod.kavita@readcircle.in',
      passwordHash: null,
      bio: 'Community Operations & Platform Moderator at ReadCircle.',
      city: 'Mumbai',
      interestsLabel: 'Moderation & Literary Essays',
      avatarUrl: '',
      role: 'moderator',
      status: 'active',
      emailVerified: true,
      verificationCode: null,
      verificationExpiresAt: null,
      resetCode: null,
      resetExpiresAt: null,
      preferences: {
        publicShelves: false,
        hideSpoilersByDefault: true,
      },
      isDemo: true,
      createdAt: daysAgoIso(90),
    },
  ];

  const books: Book[] = [
    {
      id: 'shadow-lines',
      title: 'The Shadow Lines',
      author: 'Amitav Ghosh',
      genreSlug: 'fiction',
      genreLabel: 'Literary Fiction',
      totalPages: 280,
      publishedYear: 1988,
      description:
        "Spanning Calcutta, Dhaka, and London from the 1930s to the 1960s, The Shadow Lines traces two intertwined families across borders that exist on maps yet blur in memory. Through a young narrator's recollections of his uncle Tridib and cousin Ila, Amitav Ghosh examines belonging, nationalism, and the stories we inherit.",
      coverUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrBShDw-bk5Q5wdChbKBdOBk4DOsmjytTp1IhcWpwJl6h8q0HmP3ErFGxFo9gGciQzBCW1Hpn1hB52MFJhD8C-EKq2zEVml84JAMsk3YCmdWDM8ahh3o1dMPUFjnSmMoVXJARkZAKClI73xtykWBOvi2154ufvOnxZxC75o1N1zrQhzPMk5TraLBU5W-oLheM-lX9iSXikZGoXU1ZOVcWmr3MENGRIRi8PpRKi8eUuU5hvE98Qi9kQi-rC0WVw',
      baseRating: 4.6,
      baseRatingCount: 416,
    },
    {
      id: 'tomb-of-sand',
      title: 'Tomb of Sand',
      author: 'Geetanjali Shree',
      genreSlug: 'fiction',
      genreLabel: 'Translated Fiction',
      totalPages: 739,
      publishedYear: 2018,
      description:
        'Translated by Daisy Rockwell from the Hindi Ret Samadhi, this International Booker Prize-winning novel follows an eighty-year-old woman in northern India who slips into deep grief after her husband’s death, then unexpectedly rises with fierce wit and insists on travelling to Pakistan to confront the unfinished past of Partition.',
      coverUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrDNG6dHpb87_Gy85ZCBVVm0j9jj6781Fjmast9cKEAwiqUiCz5Fr4fOD81iGOejggSYKL6ru9UhcCX9lCS-3BiuyhzO2pC4R3Xx7SUJfu49dJkhC_0ajMDoNMjjqujTkmgs7xzhWlpUoKNKw0trU7uaJHJLzuHozbqN3kYoElbXdr8wwQ4Ao7aIkrqLlACLANrhOfy3sqI-n0j09GAoD0NKZhSkufAeLZsHMU7uN41coxwXgo5FII1d56yh',
      baseRating: 4.5,
      baseRatingCount: 311,
    },
    {
      id: 'cobalt-blue',
      title: 'Cobalt Blue',
      author: 'Sachin Kundalkar',
      genreSlug: 'fiction',
      genreLabel: 'Literary Fiction',
      totalPages: 240,
      publishedYear: 2006,
      description:
        'Translated from Marathi by Jerry Pinto, Cobalt Blue unfolds in Pune through the parallel diaries of brother and sister Tanay and Anuja, who both fall in love with the enigmatic artist renting a room in their family home.',
      coverUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrAk_DkAZqlX-hrUEe_TJzdWOCEQhUQ9MZjPI9MvSqmWnuIVlXstTufXZOuwTcPBCqPLaOpFIoLZ76jWJ4TQWW--qljqcmFZ514A2O_ER59nqShTQ2kABFkUUl4Ze41Mdn1H4pkEgXdjZROy-LcLkerOgY9KeRBeXSV1iFtKWx-YaW149hOdipgOzyeCFfNsVEHKSkYCzKARWXs1V4xDZd-au8WCapXt0foO22PpeMTTSJ-JfHS-t9mpxp14',
      baseRating: 4.3,
      baseRatingCount: 184,
    },
    {
      id: 'indica',
      title: 'Indica',
      author: 'Pranay Lal',
      genreSlug: 'nonfiction',
      genreLabel: 'Non-Fiction · History',
      totalPages: 584,
      publishedYear: 2016,
      description:
        'A sweeping natural history of the Indian subcontinent spanning four billion years—from drifting tectonic plates and volcanic Deccan traps to early rivers, forests, fossils, and the ecosystems that shaped human settlements.',
      coverUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrABBg7SstvBUocTaUZnrx77WIzJpblmxHwPh_bV6bCIF6iCJiNS-ZVFOxh0B4knLrHrTJ3v_p3_fAGBOfH5TA9_AAjykoTSjXaAOJwI22VVIN8uGUVlQInFGAdvizdmgYwkYpSSga8DGmIl_M6heRjaT4D73X5OmP6AXPaSKFf7ukcmh_-kgBBzctheisC2mE6bbXYVY5eolzh9bc9QXSDk6siEMP0KiDfwtLJJyXqaXDdhDHXx',
      baseRating: 4.7,
      baseRatingCount: 248,
    },
    {
      id: 'palace-of-illusions',
      title: 'The Palace of Illusions',
      author: 'Chitra Banerjee Divakaruni',
      genreSlug: 'mythology',
      genreLabel: 'Mythological Fiction',
      totalPages: 360,
      publishedYear: 2008,
      description:
        'A reimagining of the Mahabharata narrated by Panchaali (Draupadi), giving voice to her fierce intelligence, complex loyalty, rivalry, and longing in a world shaped by kings and prophecy.',
      coverUrl:
        'https://lh3.googleusercontent.com/aida/ALJJyrBkx4hdnY57zkIrie-cOQmAaFsBKiHnJSARr3gPH6hR-vEQj2iXyWyMqAAwJKTpICqzFFiGYrq_B12kRRi5BUj4gHk5tM2IsIYkeI8Nda_8n_pTBAscYACYosqjrDMJqoVwvCWB2dSR3lk2wUJarc7_Zi3zx1Dgfqyc1y6CLyL9lAqyaSoR3PVxnrrLG0TPbYjkmtzR4zl1rho-5xTGQ406HTBK9QDcyb_Ll23Dk7TBN0EuFsudIRxqWkaNodgE0JM',
      baseRating: 4.6,
      baseRatingCount: 527,
    },
    {
      id: 'ghachar-ghochar',
      title: 'Ghachar Ghochar',
      author: 'Vivek Shanbhag',
      genreSlug: 'fiction',
      genreLabel: 'Literary Fiction',
      totalPages: 128,
      publishedYear: 2015,
      description:
        'Translated from Kannada by Srinath Perur, this razor-sharp novella examines how sudden middle-class wealth quietly transforms a Bengaluru family’s loyalties, silences, and moral boundaries.',
      baseRating: 4.4,
      baseRatingCount: 162,
    },
    {
      id: 'early-indians',
      title: 'Early Indians',
      author: 'Tony Joseph',
      genreSlug: 'nonfiction',
      genreLabel: 'Non-Fiction · Anthropology',
      totalPages: 296,
      publishedYear: 2018,
      description:
        'Drawing on breakthroughs in population genetics, archaeology, and linguistics, Tony Joseph traces the prehistoric migrations that peopled the Indian subcontinent.',
      baseRating: 4.5,
      baseRatingCount: 205,
    },
    {
      id: 'forest-of-enchantments',
      title: 'The Forest of Enchantments',
      author: 'Chitra Banerjee Divakaruni',
      genreSlug: 'mythology',
      genreLabel: 'Mythological Fiction',
      totalPages: 368,
      publishedYear: 2019,
      description:
        'Retelling the Ramayana from Sita’s perspective, this novel reflects on endurance, autonomy, sisterhood, and the quiet strength of women written into the margins of epic history.',
      baseRating: 4.4,
      baseRatingCount: 190,
    },
  ];

  const libraryEntries: LibraryEntry[] = [
    {
      id: 'lib_aanya_shadow',
      userId: 'user_aanya',
      bookId: 'shadow-lines',
      status: 'reading',
      currentPage: 142,
      updatedAt: daysAgoIso(2),
    },
    {
      id: 'lib_aanya_indica',
      userId: 'user_aanya',
      bookId: 'indica',
      status: 'reading',
      currentPage: 96,
      updatedAt: daysAgoIso(4),
    },
    {
      id: 'lib_aanya_tomb',
      userId: 'user_aanya',
      bookId: 'tomb-of-sand',
      status: 'want',
      currentPage: 0,
      updatedAt: daysAgoIso(6),
    },
    {
      id: 'lib_aanya_cobalt',
      userId: 'user_aanya',
      bookId: 'cobalt-blue',
      status: 'want',
      currentPage: 0,
      updatedAt: daysAgoIso(8),
    },
    {
      id: 'lib_aanya_palace',
      userId: 'user_aanya',
      bookId: 'palace-of-illusions',
      status: 'read',
      currentPage: 360,
      updatedAt: daysAgoIso(14),
      completedAt: daysAgoIso(14),
    },
    {
      id: 'lib_rohan_indica',
      userId: 'user_rohan',
      bookId: 'indica',
      status: 'read',
      currentPage: 584,
      updatedAt: hoursAgoIso(4),
      completedAt: hoursAgoIso(4),
    },
    {
      id: 'lib_rohan_shadow',
      userId: 'user_rohan',
      bookId: 'shadow-lines',
      status: 'read',
      currentPage: 280,
      updatedAt: daysAgoIso(3),
      completedAt: daysAgoIso(3),
    },
    {
      id: 'lib_meera_tomb',
      userId: 'user_meera',
      bookId: 'tomb-of-sand',
      status: 'read',
      currentPage: 739,
      updatedAt: daysAgoIso(1),
      completedAt: daysAgoIso(1),
    },
    {
      id: 'lib_meera_cobalt',
      userId: 'user_meera',
      bookId: 'cobalt-blue',
      status: 'reading',
      currentPage: 118,
      updatedAt: daysAgoIso(2),
    },
  ];

  const reviews: StoredReview[] = [
    {
      id: 'rev_rohan_indica',
      bookId: 'indica',
      userId: 'user_rohan',
      authorName: 'Rohan Kulkarni',
      rating: 5,
      body: 'Pranay Lal turns geology and fossil records into vivid storytelling. Each chapter reads like a field walk across the Deccan traps and ancient river valleys without ever feeling like a textbook.',
      hasSpoiler: false,
      status: 'published',
      helpfulCount: 11,
      likedUserIds: [],
      createdAt: hoursAgoIso(4),
    },
    {
      id: 'rev_meera_tomb',
      bookId: 'tomb-of-sand',
      userId: 'user_meera',
      authorName: 'Meera Subramanian',
      rating: 4.5,
      body: "Ma's journey across the Wagah border in the final third reframes Partition not just as political geography, but as an intimate memory that refuses to stay buried.",
      hasSpoiler: true,
      spoilerNote: 'discusses final chapters',
      status: 'published',
      helpfulCount: 8,
      likedUserIds: [],
      createdAt: daysAgoIso(1),
    },
    {
      id: 'rev_rohan_shadow',
      bookId: 'shadow-lines',
      userId: 'user_rohan',
      authorName: 'Rohan Kulkarni',
      rating: 5,
      body: 'The way Ghosh circles back to the 1964 riots in Dhaka—and how long the narrator takes to piece together what actually happened to Tridib—hits with devastating quietness.',
      hasSpoiler: true,
      spoilerNote: 'discusses Dhaka 1964 events',
      status: 'published',
      helpfulCount: 14,
      likedUserIds: [],
      createdAt: daysAgoIso(3),
    },
    {
      id: 'rev_meera_shadow',
      bookId: 'shadow-lines',
      userId: 'user_meera',
      authorName: 'Meera Subramanian',
      rating: 4.5,
      body: 'A gentle, layered novel about how places live inside people. If you are new to Amitav Ghosh, this is a wonderful starting point.',
      hasSpoiler: false,
      status: 'published',
      helpfulCount: 9,
      likedUserIds: [],
      createdAt: daysAgoIso(7),
    },
    {
      id: 'rev_aanya_palace',
      bookId: 'palace-of-illusions',
      userId: 'user_aanya',
      authorName: 'Aanya Verma',
      rating: 5,
      body: "Panchaali's voice gives the epic an emotional interiority that lingers long after the final page.",
      hasSpoiler: false,
      status: 'published',
      helpfulCount: 6,
      likedUserIds: [],
      createdAt: daysAgoIso(14),
    },
  ];

  const follows: FollowEdge[] = [
    { followerId: 'user_aanya', targetId: 'user_rohan', createdAt: daysAgoIso(20) },
    { followerId: 'user_rohan', targetId: 'user_aanya', createdAt: daysAgoIso(18) },
    { followerId: 'user_meera', targetId: 'user_aanya', createdAt: daysAgoIso(10) },
  ];

  const reports: StoredReport[] = [
    {
      id: 'rep_408',
      code: '#RC-408',
      targetType: 'review',
      targetId: 'rev_unmarked_sample_1',
      targetSummary: 'Review on Tomb of Sand',
      targetAuthorId: 'user_rohan',
      targetAuthorName: 'Rohan Kulkarni',
      excerpt: '"When Ma unexpectedly crosses the border in the final chapter, the ending completely changes..."',
      category: 'Unmarked Spoiler',
      reporterCount: 3,
      reporterIds: ['user_aanya', 'user_meera'],
      suggestedReason: 'Spoiler flag missing on ending plot reveal',
      status: 'pending',
      createdAt: hoursAgoIso(2),
    },
    {
      id: 'rep_409',
      code: '#RC-409',
      targetType: 'comment',
      targetId: 'comment_promo_sample_1',
      targetSummary: 'Comment on Indica',
      targetAuthorId: 'user_meera',
      targetAuthorName: 'Meera Subramanian',
      excerpt: '"Buy discounted exam prep guides at this external link..."',
      category: 'Spam / Promo',
      reporterCount: 1,
      reporterIds: ['user_rohan'],
      suggestedReason: 'Unsolicited promotional link',
      status: 'pending',
      createdAt: hoursAgoIso(5),
    },
  ];

  const auditEvents: AuditEvent[] = [
    {
      id: 'aud_402',
      timestamp: '03 Dec 2026, 09:14',
      action: 'Removed content (#RC-402)',
      reason: 'Confirmed harassment in review reply',
      actor: 'mod_kavita',
      targetSummary: 'Review reply on Cobalt Blue',
    },
  ];

  return {
    users,
    books,
    libraryEntries,
    reviews,
    follows,
    blocks: [],
    reports,
    auditEvents,
    revokedJtis: [],
    moderatorPasscodeHash: null,
    nextReportNumber: 410,
  };
}

let cachedDb: ReadCircleDatabase | null = null;

export function getDb(): ReadCircleDatabase {
  if (cachedDb) return cachedDb;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as ReadCircleDatabase;
      cachedDb = parsed;
      return cachedDb;
    }
  } catch {
    // Fall through to seed creation if file is corrupted or unreadable
  }
  cachedDb = createSeedDatabase();
  saveDb();
  return cachedDb;
}

export function saveDb(): void {
  if (!cachedDb) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(cachedDb, null, 2), 'utf8');
  fs.renameSync(tmpPath, DATA_FILE);
}

export function computeBookStats(db: ReadCircleDatabase, book: Book): Book {
  const publishedReviews = db.reviews.filter(
    (r) => r.bookId === book.id && r.status === 'published'
  );
  const sumNew = publishedReviews.reduce((acc, r) => acc + r.rating, 0);
  const totalCount = book.baseRatingCount + publishedReviews.length;
  const totalScore = book.baseRating * book.baseRatingCount + sumNew;
  const aggregateRating = totalCount > 0 ? Math.round((totalScore / totalCount) * 10) / 10 : book.baseRating;
  return {
    ...book,
    aggregateRating,
    ratingCount: totalCount,
    reviewCount: publishedReviews.length,
  };
}

export function normalizeStatusTransition(
  status: ReadingStatus,
  currentPage: number,
  totalPages: number
): { status: ReadingStatus; currentPage: number } {
  const clamped = Math.max(0, Math.min(totalPages, Math.floor(currentPage)));
  if (status === 'read') {
    return { status: 'read', currentPage: totalPages };
  }
  if (status === 'want') {
    return { status: 'want', currentPage: clamped };
  }
  return { status: 'reading', currentPage: clamped };
}
