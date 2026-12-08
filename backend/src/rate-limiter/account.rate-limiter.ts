import type { Request, Response } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { SendError } from '../utils/api-response.js';
import { ACCOUNT_RATE_LIMITS, RATE_LIMIT_MESSAGES } from './rate-limiter.constants.js';

/**
 * Generates a per-account rate-limit key for authenticated routes,
 * falling back to the IPv6-normalized client address when no session is attached.
 *
 * @param req - Express request object.
 * @returns Unique rate-limit bucket key.
 */
export function BuildAccountRateLimitKey(req: Request): string {
  const accountId = req.account?.sub;
  if (accountId) {
    return `account:${accountId}`;
  }
  return ipKeyGenerator(req.ip ?? 'unknown');
}

/**
 * Sends the shared 429 response for per-account limiters.
 *
 * @param _req - Express request object.
 * @param res - Express response object.
 */
function SendTooManyRequests(_req: Request, res: Response): void {
  SendError(res, RATE_LIMIT_MESSAGES.TOO_MANY_REQUESTS, 429);
}

/**
 * Bounds paid ScrapeCreators calls per account across every scraper-backed creator route.
 * Mount after `RequireAuth` so the bucket is keyed on the account, not the IP.
 */
export const ScraperRateLimiter = rateLimit({
  windowMs: ACCOUNT_RATE_LIMITS.SCRAPER_WINDOW_MS,
  limit: ACCOUNT_RATE_LIMITS.SCRAPER_MAX_REQUESTS,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: BuildAccountRateLimitKey,
  handler: SendTooManyRequests,
});

/**
 * Bounds profile image and proof uploads per account so one account cannot grow the bucket without limit.
 * Mount after `RequireAuth` so the bucket is keyed on the account, not the IP.
 */
export const UploadRateLimiter = rateLimit({
  windowMs: ACCOUNT_RATE_LIMITS.UPLOAD_WINDOW_MS,
  limit: ACCOUNT_RATE_LIMITS.UPLOAD_MAX_REQUESTS,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: BuildAccountRateLimitKey,
  handler: SendTooManyRequests,
});
