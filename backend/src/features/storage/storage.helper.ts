import type { Request } from 'express';
import {
  PRIVATE_FILE_ROUTE_PREFIX,
  PRIVATE_FILE_SCOPES,
  PRIVATE_FILE_SEGMENT_COUNT,
  PRIVATE_FILE_SEGMENT_PATTERN,
} from './storage.constants.js';
import type { ParsedPrivateFilePath, PrivateFileScope } from './storage.types.js';

/**
 * Validates a private object path and splits it into its owner scope and owner id.
 * Rejects traversal, unknown scopes, unexpected depth, and file names that do not match the scope.
 *
 * @param objectPath - Candidate path inside the private bucket.
 * @returns Parsed path details, or null when the path is not a well-formed private proof path.
 */
export function ParsePrivateFilePath(objectPath: string): ParsedPrivateFilePath | null {
  const segments = objectPath.split('/');
  if (segments.length !== PRIVATE_FILE_SEGMENT_COUNT) {
    return null;
  }

  const hasInvalidSegment = segments.some(
    (segment) => segment === '.' || segment === '..' || !PRIVATE_FILE_SEGMENT_PATTERN.test(segment),
  );
  if (hasInvalidSegment) {
    return null;
  }

  const [scopeSegment, ownerId, fileName] = segments;
  const scope = Object.values(PRIVATE_FILE_SCOPES).find((candidate) => candidate.segment === scopeSegment);
  if (!scope || !fileName.startsWith(scope.fileNamePrefix)) {
    return null;
  }

  const parsedPath: ParsedPrivateFilePath = { objectPath, scope, ownerId };
  return parsedPath;
}

/**
 * Builds the absolute, access-controlled URL for a private object, using the origin the client
 * reached the API on (honours `trust proxy`, so it resolves to https://api.<domain> in production).
 *
 * @param req - Express request used to resolve the API origin.
 * @param objectPath - Object path inside the private bucket.
 * @returns Absolute URL served by the private file route.
 */
export function BuildPrivateFileUrl(req: Request, objectPath: string): string {
  const apiOrigin = `${req.protocol}://${req.get('host')}`;
  const fileUrl = `${apiOrigin}${PRIVATE_FILE_ROUTE_PREFIX}/${objectPath}`;
  return fileUrl;
}

/**
 * Converts a client-submitted proof URL into a canonical private file URL, but only when it points
 * at the private file route, matches the expected owner scope, and belongs to the expected owner.
 * Prevents tenants from attaching external links or another tenant's proof to their records.
 *
 * @param req - Express request used to rebuild the canonical URL.
 * @param submittedUrl - Proof URL received from the client (as returned by an upload endpoint).
 * @param expectedScope - Owner scope the proof must belong to.
 * @param expectedOwnerId - Owner id (account, brand, creator, or campaign id) the proof must belong to.
 * @returns Canonical private file URL, or null when the URL is not an owned private proof.
 */
export function ResolveOwnedPrivateFileUrl(
  req: Request,
  submittedUrl: string,
  expectedScope: PrivateFileScope,
  expectedOwnerId: string,
): string | null {
  if (!URL.canParse(submittedUrl)) {
    return null;
  }

  const { pathname } = new URL(submittedUrl);
  const routePrefix = `${PRIVATE_FILE_ROUTE_PREFIX}/`;
  if (!pathname.startsWith(routePrefix)) {
    return null;
  }

  const objectPath = decodeURIComponent(pathname.slice(routePrefix.length));
  const parsedPath = ParsePrivateFilePath(objectPath);
  if (!parsedPath || parsedPath.scope !== expectedScope || parsedPath.ownerId !== expectedOwnerId) {
    return null;
  }

  const canonicalUrl = BuildPrivateFileUrl(req, parsedPath.objectPath);
  return canonicalUrl;
}
