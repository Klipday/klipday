import type { NextFunction, Request, Response } from 'express';
import { Role, Status } from '../../generated/prisma/enums.js';
import { BuildPrivateObjectKey, BuildPublicObjectKey, CreatePresignedObjectUrl } from '../../services/object-storage.js';
import { SendError } from '../../utils/api-response.js';
import { prisma } from '../../utils/prisma.js';
import {
  PRIVATE_FILE_SCOPES,
  PRIVATE_FILE_SIGNED_URL_TTL_SECONDS,
  PUBLIC_FILE_REDIRECT_MAX_AGE_SECONDS,
  PUBLIC_FILE_SIGNED_URL_TTL_SECONDS,
  STORAGE_MESSAGES,
} from './storage.constants.js';
import { IsValidPublicFilePath, ParsePrivateFilePath, ResolvePublicSigningDate } from './storage.helper.js';
import type { ParsedPrivateFilePath } from './storage.types.js';

/**
 * Joins the Express 5 wildcard `*filePath` parameter (an array of segments) into a path string.
 *
 * @param rawParam - Raw wildcard route parameter.
 * @returns Slash-joined file path.
 */
function JoinFilePathParam(rawParam: unknown): string {
  const pathSegments = Array.isArray(rawParam) ? rawParam.map(String) : [String(rawParam ?? '')];
  const filePath = pathSegments.join('/');
  return filePath;
}

/**
 * Checks whether the authenticated account owns the tenant referenced by a private file path,
 * combining existence and ownership in a single query per scope.
 *
 * @param parsedPath - Validated private file path.
 * @param accountId - Authenticated account id (`req.account.sub`).
 * @returns True when the account owns the file's tenant.
 */
async function IsPrivateFileOwnedByAccount(
  parsedPath: ParsedPrivateFilePath,
  accountId: string,
): Promise<boolean> {
  const { scope, ownerId } = parsedPath;

  if (scope === PRIVATE_FILE_SCOPES.WALLET) {
    return ownerId === accountId;
  }

  if (scope === PRIVATE_FILE_SCOPES.BRAND) {
    const brandQuery = { where: { id: ownerId, accountId, status: Status.ACTIVE }, select: { id: true } };
    const brand = await prisma.brand.findFirst(brandQuery);
    return Boolean(brand);
  }

  if (scope === PRIVATE_FILE_SCOPES.CREATOR) {
    const creatorQuery = { where: { id: ownerId, accountId, status: Status.ACTIVE }, select: { id: true } };
    const creator = await prisma.creator.findFirst(creatorQuery);
    return Boolean(creator);
  }

  const campaignQuery = {
    where: { id: ownerId, status: Status.ACTIVE, brand: { accountId, status: Status.ACTIVE } },
    select: { id: true },
  };
  const campaign = await prisma.campaign.findFirst(campaignQuery);
  return Boolean(campaign);
}

/**
 * Handles `GET /files/private/*filePath`: authorizes the viewer (admins, or the owning tenant) and
 * redirects to a short-lived presigned bucket URL. Ownership mismatches return 404 to avoid
 * revealing which proofs exist.
 *
 * @param req - Express request with authenticated account and file path segments.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function GetPrivateFile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const account = req.account;

    if (!account) {
      SendError(res, STORAGE_MESSAGES.AUTH_REQUIRED, 401);
      return;
    }

    const objectPath = JoinFilePathParam(req.params.filePath);
    const parsedPath = ParsePrivateFilePath(objectPath);

    if (!parsedPath) {
      SendError(res, STORAGE_MESSAGES.FILE_NOT_FOUND, 404);
      return;
    }

    const isAdmin = account.role === Role.ADMIN;
    const isOwner = isAdmin ? true : await IsPrivateFileOwnedByAccount(parsedPath, account.sub);

    if (!isOwner) {
      SendError(res, STORAGE_MESSAGES.FILE_NOT_FOUND, 404);
      return;
    }

    const objectKey = BuildPrivateObjectKey(parsedPath.objectPath);
    const signedUrl = await CreatePresignedObjectUrl(objectKey, PRIVATE_FILE_SIGNED_URL_TTL_SECONDS);

    if (!signedUrl) {
      SendError(res, STORAGE_MESSAGES.STORAGE_UNAVAILABLE, 503);
      return;
    }

    // The redirect target carries a time-limited token, so it must never be cached or shared.
    res.set('Cache-Control', 'private, no-store');
    // Lets the frontend (klipday.com) embed proofs served from api.klipday.com; Helmet defaults to same-origin.
    res.set('Cross-Origin-Resource-Policy', 'same-site');
    res.redirect(302, signedUrl);
  } catch (error) {
    next(error);
  }
}

/**
 * Handles `GET /files/public/*filePath`: redirects to a presigned bucket URL for a non-sensitive image.
 * The bucket itself is private, so this route is how logos, avatars and thumbnails reach browsers.
 *
 * @param req - Express request with file path segments.
 * @param res - Express response object.
 * @param next - Express next function.
 */
export async function GetPublicFile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filePath = JoinFilePathParam(req.params.filePath);

    if (!IsValidPublicFilePath(filePath)) {
      SendError(res, STORAGE_MESSAGES.FILE_NOT_FOUND, 404);
      return;
    }

    const objectKey = BuildPublicObjectKey(filePath);
    const signingDate = ResolvePublicSigningDate();
    const signedUrl = await CreatePresignedObjectUrl(objectKey, PUBLIC_FILE_SIGNED_URL_TTL_SECONDS, signingDate);

    if (!signedUrl) {
      SendError(res, STORAGE_MESSAGES.STORAGE_UNAVAILABLE, 503);
      return;
    }

    res.set('Cache-Control', `public, max-age=${PUBLIC_FILE_REDIRECT_MAX_AGE_SECONDS}`);
    // Lets the frontend (klipday.com) embed images served from api.klipday.com; Helmet defaults to same-origin.
    res.set('Cross-Origin-Resource-Policy', 'same-site');
    res.redirect(302, signedUrl);
  } catch (error) {
    next(error);
  }
}
