/**
 * Per-account limits for routes that spend operator money: paid ScrapeCreators calls
 * and object storage writes. One bucket is shared across all routes of the same kind.
 */
export const ACCOUNT_RATE_LIMITS = {
  SCRAPER_WINDOW_MS: 15 * 60 * 1000,
  SCRAPER_MAX_REQUESTS: 30,
  UPLOAD_WINDOW_MS: 15 * 60 * 1000,
  UPLOAD_MAX_REQUESTS: 20,
} as const;

/** Failed logins allowed per email, counted across every IP so spreading guesses over many addresses does not help. */
export const LOGIN_EMAIL_RATE_LIMIT = {
  WINDOW_MS: 15 * 60 * 1000,
  MAX_FAILED_ATTEMPTS: 10,
} as const;

export const RATE_LIMIT_MESSAGES = {
  TOO_MANY_LOGIN_ATTEMPTS:
    'Terlalu banyak percobaan masuk untuk akun ini. Silakan coba lagi dalam 15 menit.',
  TOO_MANY_REQUESTS: 'Terlalu banyak permintaan. Silakan coba lagi dalam beberapa menit.',
} as const;
