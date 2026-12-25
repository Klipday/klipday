import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import {
  AUTH_COOKIE_NAME,
  AUTH_JWT_ALGORITHM,
  AUTH_MESSAGES,
} from '../features/authentication/auth.constants.js';
import { Status, type Role } from '../generated/prisma/enums.js';
import { SendError } from '../utils/api-response.js';
import { prisma } from '../utils/prisma.js';

export interface AuthPayload {
  sub: string;
  role: Role;
  /** Account session version at issue time; tokens issued before this claim existed count as version 0. */
  sv?: number;
}

declare module 'express-serve-static-core' {
  interface Request {
    account?: AuthPayload;
  }
}

/**
 * Reads the session token from the httpOnly cookie, falling back to an `Authorization: Bearer` header.
 *
 * @param req - Express request object.
 * @returns The raw token string, or undefined when none is present.
 */
export function ExtractSessionToken(req: Request): string | undefined {
  const cookies = req.cookies as Record<string, unknown> | undefined;

  const cookieToken =
    typeof cookies?.[AUTH_COOKIE_NAME] === 'string'
      ? cookies[AUTH_COOKIE_NAME]
      : undefined;

  const authHeader = req.headers?.authorization;
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : undefined;

  const token = cookieToken ?? bearerToken;
  return token;
}

/**
 * Verifies a session token's signature and expiry.
 *
 * @param token - Raw session token.
 * @param jwtSecret - Secret used to sign session tokens.
 * @returns The decoded payload, or null when the token is invalid or expired.
 */
export function VerifySessionToken(token: string, jwtSecret: string): AuthPayload | null {
  try {
    const verifyOptions = { algorithms: [AUTH_JWT_ALGORITHM] };

    const payload = jwt.verify(token, jwtSecret, verifyOptions) as AuthPayload;

    return payload;
  } catch {
    return null;
  }
}

/**
 * Express middleware that requires a valid login session:
 * 1. Reads the session token from the cookie or Bearer header.
 * 2. Verifies its signature and expiry.
 * 3. Checks the account is still active and the token's session version is current, so password
 *    changes and logout revoke earlier sessions, and takes the role from the database.
 * Responds 401 when the token is missing, invalid, expired, or revoked.
 *
 * @param req - Express request object.
 * @param res - Express response object.
 * @param next - Express next function, called when the session is valid.
 * @returns Promise resolving once the request is authorized or rejected.
 */
export async function RequireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = ExtractSessionToken(req);

  if (!token) {
    SendError(res, AUTH_MESSAGES.AUTH_REQUIRED, 401);
    return;
  }

  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    SendError(res, AUTH_MESSAGES.CONFIG_MISSING, 500);
    return;
  }

  const payload = VerifySessionToken(token, jwtSecret);

  if (!payload) {
    SendError(res, AUTH_MESSAGES.SESSION_EXPIRED, 401);
    return;
  }

  try {
    const sessionAccountQuery = {
      where: { id: payload.sub, status: Status.ACTIVE },
      select: { role: true, sessionVersion: true },
    };

    const sessionAccount = await prisma.account.findFirst(sessionAccountQuery);
    
    const tokenSessionVersion = payload.sv ?? 0;

    if (!sessionAccount || sessionAccount.sessionVersion !== tokenSessionVersion) {
      SendError(res, AUTH_MESSAGES.SESSION_EXPIRED, 401);
      return;
    }

    req.account = { sub: payload.sub, role: sessionAccount.role, sv: tokenSessionVersion };
    next();
  } catch (err) {
    next(err);
  }
}
