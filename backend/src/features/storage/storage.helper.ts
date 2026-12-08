import { Readable } from 'node:stream';
import type { Request } from 'express';
import { BuildPublicObjectKey, DeleteObject, UploadObjectStream } from '../../services/object-storage.js';
import { CreateImageValidationStream } from '../../utils/image-stream.js';
import {
  PRIVATE_FILE_ROUTE_PREFIX,
  PRIVATE_FILE_SCOPES,
  PRIVATE_FILE_SEGMENT_COUNT,
  PRIVATE_FILE_SEGMENT_PATTERN,
  PUBLIC_FILE_MAX_SEGMENT_COUNT,
  PUBLIC_FILE_MIN_SEGMENT_COUNT,
  PUBLIC_FILE_ROUTE_PREFIX,
  PUBLIC_FILE_SIGNING_WINDOW_SECONDS,
} from './storage.constants.js';
import type {
  ImageStreamUploadOptions,
  ParsedPrivateFilePath,
  PrivateFileScope,
} from './storage.types.js';

const DEFAULT_LOCAL_API_PORT = '3000';

/**
 * Resolves the public API origin used in stored public file URLs. Public URLs are persisted in the
 * database and also built outside requests (avatar and thumbnail copies), so they cannot use `req`.
 *
 * @returns Origin such as `https://api.klipday.com`, or null in production when `API_PUBLIC_URL` is unset or invalid.
 */
export function ResolveApiPublicOrigin(): string | null {
  const configuredUrl = process.env.API_PUBLIC_URL?.trim();

  if (!configuredUrl) {
    if (process.env.NODE_ENV === 'production') {
      return null;
    }
    const localOrigin = `http://localhost:${process.env.PORT ?? DEFAULT_LOCAL_API_PORT}`;
    return localOrigin;
  }

  if (!URL.canParse(configuredUrl)) {
    return null;
  }

  const apiOrigin = new URL(configuredUrl).origin;
  return apiOrigin;
}

/**
 * Validates a public file path: 2 to 4 safe segments with no traversal.
 *
 * @param filePath - Candidate path relative to the public area.
 * @returns True when the path is well formed.
 */
export function IsValidPublicFilePath(filePath: string): boolean {
  const segments = filePath.split('/');
  if (segments.length < PUBLIC_FILE_MIN_SEGMENT_COUNT || segments.length > PUBLIC_FILE_MAX_SEGMENT_COUNT) {
    return false;
  }

  const isValid = segments.every(
    (segment) => segment !== '.' && segment !== '..' && PRIVATE_FILE_SEGMENT_PATTERN.test(segment),
  );
  return isValid;
}

/**
 * Builds the absolute URL stored for a public file, served by the public file route.
 *
 * @param filePath - Path relative to the public area (e.g. `brands/<id>/logo-1.png`).
 * @returns Absolute public file URL, or null when the API origin is not configured.
 */
export function BuildPublicFileUrl(filePath: string): string | null {
  const apiOrigin = ResolveApiPublicOrigin();
  if (!apiOrigin) {
    return null;
  }

  const fileUrl = `${apiOrigin}${PUBLIC_FILE_ROUTE_PREFIX}/${filePath}`;
  return fileUrl;
}

/**
 * Extracts the public file path from a URL that this API issued.
 *
 * @param url - Stored file URL.
 * @returns Path relative to the public area, or null when the URL is not one of our public files.
 */
export function ExtractPublicFilePath(url: string | null | undefined): string | null {
  const apiOrigin = ResolveApiPublicOrigin();
  if (!url || !apiOrigin || !URL.canParse(url)) {
    return null;
  }

  const parsedUrl = new URL(url);
  const routePrefix = `${PUBLIC_FILE_ROUTE_PREFIX}/`;
  if (parsedUrl.origin !== apiOrigin || !parsedUrl.pathname.startsWith(routePrefix)) {
    return null;
  }

  const filePath = decodeURIComponent(parsedUrl.pathname.slice(routePrefix.length));
  if (!IsValidPublicFilePath(filePath)) {
    return null;
  }

  return filePath;
}

/**
 * Checks whether a URL points at a public file already stored by this API.
 *
 * @param url - URL to check.
 * @returns True when the URL is one of our public file URLs.
 */
export function IsOwnPublicFileUrl(url: string | null | undefined): boolean {
  const filePath = ExtractPublicFilePath(url);
  return filePath !== null;
}

/**
 * Best-effort deletion of a replaced public file, limited to files under the owner's own path prefix
 * so a stored URL pointing elsewhere can never delete another owner's object. Never throws.
 *
 * @param previousUrl - Previously stored public file URL.
 * @param ownerPathPrefix - Allowed path prefix such as `brands/<brandId>/logo-`.
 */
export async function DeleteReplacedPublicFile(
  previousUrl: string | null | undefined,
  ownerPathPrefix: string,
): Promise<void> {
  const filePath = ExtractPublicFilePath(previousUrl);
  if (!filePath || !filePath.startsWith(ownerPathPrefix)) {
    return;
  }

  const objectKey = BuildPublicObjectKey(filePath);
  await DeleteObject(objectKey);
}

/**
 * Returns the start of the current public signing window, so presigned URLs stay identical within it.
 *
 * @param now - Current time.
 * @returns Signing date aligned to the window start.
 */
export function ResolvePublicSigningDate(now: Date = new Date()): Date {
  const windowMs = PUBLIC_FILE_SIGNING_WINDOW_SECONDS * 1000;
  const windowStartMs = Math.floor(now.getTime() / windowMs) * windowMs;
  const signingDate = new Date(windowStartMs);
  return signingDate;
}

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

/**
 * Streams an image request body into the bucket through the shared byte-limit and magic-byte validator,
 * without buffering the file in memory. Callers validate MIME type and Content-Length first.
 *
 * @param req - Incoming Express request whose body is the raw image.
 * @param options - Destination key, validated MIME type and extension, declared length, and size ceiling.
 * @returns True when stored, false on a storage failure.
 * @throws Error with `FILE_SIZE_EXCEEDED` or `INVALID_IMAGE_SIGNATURE` when the body is rejected.
 */
export async function StreamImageUploadToStorage(req: Request, options: ImageStreamUploadOptions): Promise<boolean> {
  const streamValidator = CreateImageValidationStream(options.maxSizeBytes, options.fileExtension);
  const webStream = Readable.toWeb(req).pipeThrough(streamValidator);
  const isUploaded = await UploadObjectStream(
    options.objectKey,
    webStream as ReadableStream<Uint8Array>,
    options.contentType,
    options.contentLength,
  );
  return isUploaded;
}
