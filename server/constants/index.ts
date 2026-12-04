export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export const LIMITS = {
  EMAIL_MAX: 160,
  PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 80,
  BIO_MAX: 400,
  CITY_MAX: 80,
  REVIEW_BODY_MIN: 3,
  REVIEW_BODY_MAX: 2000,
  SPOILER_NOTE_MAX: 120,
  REPORT_REASON_MAX: 40,
  MOD_REASON_MIN: 3,
  MOD_REASON_MAX: 240,
  PASSCODE_MIN: 6,
  PASSCODE_MAX: 64,
  SEARCH_QUERY_MAX: 100,
  BOOKS_PAGE_LIMIT_DEFAULT: 5,
  BOOKS_PAGE_LIMIT_MAX: 24,
  COMMUNITY_REVIEWS_LIMIT: 6,
  VERIFICATION_TTL_MS: 1000 * 60 * 30,
  RESET_TTL_MS: 1000 * 60 * 15,
  SESSION_TTL_MS: 1000 * 60 * 60 * 24 * 7,
} as const;

export const REPORT_REASON_LABELS: Record<string, string> = {
  unmarked_spoiler: 'Unmarked Spoiler',
  spam: 'Spam / Promo',
  harassment: 'Harassment',
  off_topic: 'Off-topic / Misleading',
};

export const DEMO_USER_ID = 'user_aanya';
export const MODERATOR_USER_ID = 'user_kavita';
export const SYSTEM_CONFIG_KEY = 'moderation';
