import { createHash } from 'node:crypto';
import type { Request, Response } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { SendError } from '../utils/api-response.js';
import { LOGIN_EMAIL_RATE_LIMIT, RATE_LIMIT_MESSAGES } from './rate-limiter.constants.js';

/**
 * Rate limiter for authentication routes: 20 requests per 15 minutes per IP.
 * Responds with the consistent API error shape when the limit is exceeded.
 */
export const AuthRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req: Request, res: Response) => {
    SendError(res, 'Too many requests. Please try again later.', 429);
  },
});

/**
 * Generates the login bucket key from the submitted email, normalized like the login schema so
 * changing case or spacing does not open a fresh bucket. Falls back to the client address.
 *
 * @param req - Express request object.
 * @returns Unique rate-limit bucket key.
 */
export function BuildLoginEmailRateLimitKey(req: Request): string {
  const body = req.body as { email?: unknown } | undefined;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email === '') {
    return ipKeyGenerator(req.ip ?? 'unknown');
  }

  // Hashed so a very long submitted value cannot grow the in-memory store
  const emailHash = createHash('sha256').update(email).digest('hex');
  return `login:${emailHash}`;
}

/**
 * Bounds wrong credentials per email. Only 401 responses count, and unknown emails are limited
 * the same way so the response does not reveal which emails are registered.
 */
export const LoginEmailRateLimiter = rateLimit({
  windowMs: LOGIN_EMAIL_RATE_LIMIT.WINDOW_MS,
  limit: LOGIN_EMAIL_RATE_LIMIT.MAX_FAILED_ATTEMPTS,
  standardHeaders: false,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req: Request, res: Response) => res.statusCode !== 401,
  keyGenerator: BuildLoginEmailRateLimitKey,
  handler: (_req: Request, res: Response) => {
    SendError(res, RATE_LIMIT_MESSAGES.TOO_MANY_LOGIN_ATTEMPTS, 429);
  },
});
