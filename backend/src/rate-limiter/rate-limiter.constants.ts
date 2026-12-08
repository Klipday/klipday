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

export const RATE_LIMIT_MESSAGES = {
  TOO_MANY_REQUESTS: 'Terlalu banyak permintaan. Silakan coba lagi dalam beberapa menit.',
} as const;
