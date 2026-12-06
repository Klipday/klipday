/** Base path (mounted in app.ts) that serves private files behind an auth + ownership check. */
export const PRIVATE_FILE_ROUTE_PREFIX = '/files/private';

/** Lifetime of the Supabase signed URL issued after each authorized view; kept short since every view re-checks access. */
export const PRIVATE_FILE_SIGNED_URL_TTL_SECONDS = 60;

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
  INVALID_PROOF_FILE: 'Bukti tidak valid. Unggah ulang file bukti kamu.',
} as const;
