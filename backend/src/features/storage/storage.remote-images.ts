import { BuildPublicObjectKey, UploadObjectBuffer } from '../../services/object-storage.js';
import { REMOTE_IMAGE_LIMITS } from './storage.constants.js';
import { BuildPublicFileUrl, IsOwnPublicFileUrl } from './storage.helper.js';
import type { FetchedRemoteImage } from './storage.types.js';

/**
 * Downloads an external image with redirect denial, a timeout, Content-Type verification,
 * and a memory-bounded size ceiling.
 *
 * @param sourceUrl - External image URL to retrieve.
 * @returns Image bytes with MIME type and extension, or null when blocked or invalid.
 */
async function FetchExternalImageSafely(sourceUrl: string): Promise<FetchedRemoteImage | null> {
  const response = await fetch(sourceUrl, {
    redirect: 'error',
    signal: AbortSignal.timeout(REMOTE_IMAGE_LIMITS.TIMEOUT_MS),
    headers: {
      Accept: 'image/*',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    },
  });

  if (!response.ok) {
    return null;
  }

  const contentType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!contentType.startsWith('image/')) {
    return null;
  }

  const declaredLength = Number(response.headers.get('content-length'));
  if (!Number.isNaN(declaredLength) && declaredLength > REMOTE_IMAGE_LIMITS.MAX_BYTES) {
    return null;
  }

  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > REMOTE_IMAGE_LIMITS.MAX_BYTES) {
    return null;
  }

  const bytes = new Uint8Array(arrayBuffer);
  const extension = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpeg';
  const fetchedImage: FetchedRemoteImage = { bytes, contentType, extension };
  return fetchedImage;
}

/**
 * Copies a remote image into public storage and returns its permanent public file URL.
 * Images already stored by this API are returned unchanged.
 *
 * @param sourceUrl - Remote image URL (e.g. a TikTok CDN link that expires).
 * @param buildFilePath - Builds the public file path from the detected file extension.
 * @param logLabel - Label for warning logs.
 * @returns Public file URL, or null when the copy failed.
 */
async function PersistRemoteImageToPublicStorage(
  sourceUrl: string,
  buildFilePath: (extension: string) => string,
  logLabel: string,
): Promise<string | null> {
  if (IsOwnPublicFileUrl(sourceUrl)) {
    return sourceUrl;
  }

  try {
    const fetchedImage = await FetchExternalImageSafely(sourceUrl);
    if (!fetchedImage) {
      return null;
    }

    const filePath = buildFilePath(fetchedImage.extension);
    const publicUrl = BuildPublicFileUrl(filePath);
    if (!publicUrl) {
      return null;
    }

    const objectKey = BuildPublicObjectKey(filePath);
    const isUploaded = await UploadObjectBuffer(objectKey, fetchedImage.bytes, fetchedImage.contentType);
    if (!isUploaded) {
      return null;
    }

    return publicUrl;
  } catch (error) {
    console.warn(`[Object Storage] Failed to persist ${logLabel}:`, error);
    return null;
  }
}

/**
 * Downloads a social profile avatar (e.g. from the TikTok CDN, whose links expire) and stores it permanently.
 *
 * @param avatarSourceUrl - Ephemeral source image URL.
 * @param creatorId - Creator database identifier.
 * @param platform - Social media platform name.
 * @param username - Social handle.
 * @returns Permanent public file URL, or null when the copy failed.
 */
export async function PersistSocialAvatarToStorage(
  avatarSourceUrl: string,
  creatorId: string,
  platform: string,
  username: string,
): Promise<string | null> {
  const cleanUsername = username.replace(/^@/, '').toLowerCase().trim().replace(/[^a-z0-9._-]/g, '_');
  const cleanPlatform = platform.toLowerCase().trim();
  const buildFilePath = (extension: string): string =>
    `avatars/${creatorId}-${cleanPlatform}-${cleanUsername}.${extension}`;

  const publicUrl = await PersistRemoteImageToPublicStorage(avatarSourceUrl, buildFilePath, 'social avatar');
  return publicUrl;
}

/**
 * Downloads a video cover (e.g. from the TikTok CDN, whose links expire) and stores it permanently.
 *
 * @param thumbnailSourceUrl - Ephemeral source image URL from the video scrape.
 * @param identifier - Unique identifier for the file name (e.g. video id or submission id).
 * @returns Permanent public file URL, or null when the copy failed.
 */
export async function PersistVideoThumbnailToStorage(
  thumbnailSourceUrl: string,
  identifier: string,
): Promise<string | null> {
  const cleanIdentifier = identifier
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .toLowerCase()
    .trim();
  const buildFilePath = (extension: string): string => `submissions/thumbnails/${cleanIdentifier}.${extension}`;

  const publicUrl = await PersistRemoteImageToPublicStorage(thumbnailSourceUrl, buildFilePath, 'video thumbnail');
  return publicUrl;
}
