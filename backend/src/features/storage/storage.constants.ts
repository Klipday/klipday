/** Base path (mounted in app.ts) that serves private files behind an auth + ownership check. */
export const PRIVATE_FILE_ROUTE_PREFIX = '/files/private';

/** Lifetime of the presigned URL issued after each authorized view; kept short since every view re-checks access. */
export const PRIVATE_FILE_SIGNED_URL_TTL_SECONDS = 60;

/** Base path (mounted in app.ts) that serves non-sensitive images (logos, avatars, thumbnails) without auth. */
export const PUBLIC_FILE_ROUTE_PREFIX = '/files/public';

/**
 * Public presigned URLs are signed at the start of a fixed window so every request in that window
 * gets the identical URL and browsers can cache the image instead of refetching it on each page view.
 */
export const PUBLIC_FILE_SIGNING_WINDOW_SECONDS = 24 * 60 * 60;

/** Lifetime of a public presigned URL; must outlast the signing window plus the redirect cache age. */
export const PUBLIC_FILE_SIGNED_URL_TTL_SECONDS = 7 * 24 * 60 * 60;

/** How long browsers may cache the public file redirect. */
export const PUBLIC_FILE_REDIRECT_MAX_AGE_SECONDS = 60 * 60;

/** Public file paths are 2 to 4 segments deep (e.g. `brands/<id>/logo-1.png`, `submissions/thumbnails/<id>.jpeg`). */
export const PUBLIC_FILE_MIN_SEGMENT_COUNT = 2;
export const PUBLIC_FILE_MAX_SEGMENT_COUNT = 4;

/** Limits for copying remote social media images (avatars, video covers) into storage. */
export const REMOTE_IMAGE_LIMITS = {
  MAX_BYTES: 5 * 1024 * 1024,
  TIMEOUT_MS: 10_000,
} as const;

/** Allowed characters for each private object path segment (ids, timestamps, extensions). */
export const PRIVATE_FILE_SEGMENT_PATTERN = /^[A-Za-z0-9._-]+$/;

/** Private object paths are always `<scope>/<ownerId>/<fileName>`. */
export const PRIVATE_FILE_SEGMENT_COUNT = 3;

/**
 * Owner scopes for private objects: the first path segment identifies how the owner id in the
 * second segment is resolved, and the file name must start with the scope's proof prefix.
 */
export const PRIVATE_FILE_SCOPES = {
  WALLET: { segment: 'wallet', fileNamePrefix: 'top-up-proof-' },
  BRAND: { segment: 'brands', fileNamePrefix: 'payout-proof-' },
  CREATOR: { segment: 'creators', fileNamePrefix: 'payout-proof-' },
  CAMPAIGN: { segment: 'campaigns', fileNamePrefix: 'payment-proof-' },
} as const;

export const STORAGE_MESSAGES = {
  AUTH_REQUIRED: 'Silakan masuk terlebih dahulu.',
  FILE_NOT_FOUND: 'File tidak ditemukan.',
  STORAGE_UNAVAILABLE: 'File belum bisa dibuka. Coba lagi sebentar lagi.',
  STORAGE_CONFIG_MISSING: 'Penyimpanan file belum dikonfigurasi di server.',
  INVALID_PROOF_FILE: 'Bukti tidak valid. Unggah ulang file bukti kamu.',
} as const;
