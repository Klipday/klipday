const MAX_REMOTE_IMAGE_BYTES = 5 * 1024 * 1024;
const REMOTE_IMAGE_TIMEOUT_MS = 10_000;

/**
 * Downloads an external image with strict SSRF redirect denial, timeouts, Content-Type verification,
 * and memory-bounded payload size ceiling.
 *
 * @param sourceUrl - External image URL to retrieve.
 * @returns Validated buffer and sanitized image MIME type, or null if blocked/invalid.
 */
async function FetchExternalImageSafely(
  sourceUrl: string,
): Promise<{ buffer: ArrayBuffer; contentType: string; extension: string } | null> {
  const response = await fetch(sourceUrl, {
    redirect: 'error',
    signal: AbortSignal.timeout(REMOTE_IMAGE_TIMEOUT_MS),
    headers: {
      Accept: 'image/*',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    },
  });

  if (!response.ok) {
    return null;
  }

  const rawContentType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!rawContentType.startsWith('image/')) {
    return null;
  }

  const declaredLength = Number(response.headers.get('content-length'));
  if (!Number.isNaN(declaredLength) && declaredLength > MAX_REMOTE_IMAGE_BYTES) {
    return null;
  }

  const buffer = await response.arrayBuffer();
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_REMOTE_IMAGE_BYTES) {
    return null;
  }

  const extension = rawContentType.includes('png') ? 'png' : rawContentType.includes('webp') ? 'webp' : 'jpeg';
  return { buffer, contentType: rawContentType, extension };
}

/**
 * Configuration helper for Supabase Storage.
 */
function GetSupabaseStorageConfig() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'campaign-thumbnails';

  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  const cleanUrl = supabaseUrl.replace(/\/+$/, '');
  const config = {
    supabaseUrl: cleanUrl,
    serviceRoleKey,
    bucket,
  };

  return config;
}

/**
 * Checks whether a given URL is already hosted on Supabase Storage.
 *
 * @param url - URL string to check.
 * @returns True if URL belongs to configured Supabase storage bucket.
 */
export function IsSupabaseStorageUrl(url: string | null | undefined): boolean {
  if (!url) {
    return false;
  }
  const config = GetSupabaseStorageConfig();
  if (config && url.includes(config.supabaseUrl)) {
    return true;
  }
  return url.includes('supabase.co');
}

/**
 * Uploads a raw buffer to Supabase Storage and returns its permanent public URL.
 *
 * @param path - Destination storage path (e.g. 'avatars/creator-123.jpg').
 * @param buffer - File contents as ArrayBuffer or Buffer.
 * @param contentType - MIME type of the file.
 * @returns Public URL string or null on failure.
 */
async function UploadToSupabaseStorage(path: string, buffer: ArrayBuffer | Buffer, contentType: string): Promise<string | null> {
  const config = GetSupabaseStorageConfig();
  if (!config) {
    return null;
  }

  const targetUrl = `${config.supabaseUrl}/storage/v1/object/${config.bucket}/${path}`;

  const response = await fetch(targetUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.serviceRoleKey}`,
      apikey: config.serviceRoleKey,
      'Content-Type': contentType,
      'x-upsert': 'true',
    },
    body: buffer,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    console.warn(`[Supabase Storage] Upload failed (${response.status}):`, errorText);
    return null;
  }

  const publicUrl = `${config.supabaseUrl}/storage/v1/object/public/${config.bucket}/${path}`;
  return publicUrl;
}

/**
 * Downloads an image from an external URL (e.g. TikTok CDN) and persists it permanently to Supabase Storage.
 * Generates a permanent public asset URL that avoids CDN link expiry.
 *
 * @param avatarSourceUrl - Ephemeral source image URL.
 * @param creatorId - Creator database identifier.
 * @param platform - Social media platform name.
 * @param username - Clean username handle.
 * @returns Permanent public Supabase storage URL or null if failed.
 */
export async function PersistSocialAvatarToStorage(
  avatarSourceUrl: string,
  creatorId: string,
  platform: string,
  username: string
): Promise<string | null> {
  const config = GetSupabaseStorageConfig();
  if (!config) {
    return null;
  }

  // If already hosted on Supabase Storage, reuse existing permanent URL
  if (IsSupabaseStorageUrl(avatarSourceUrl)) {
    return avatarSourceUrl;
  }

  try {
    const fetchedImage = await FetchExternalImageSafely(avatarSourceUrl);
    if (!fetchedImage) {
      return null;
    }

    const cleanUsername = username.replace(/^@/, '').toLowerCase().trim();
    const cleanPlatform = platform.toLowerCase().trim();
    const storagePath = `avatars/${creatorId}-${cleanPlatform}-${cleanUsername}.${fetchedImage.extension}`;

    const uploadedUrl = await UploadToSupabaseStorage(
      storagePath,
      fetchedImage.buffer,
      fetchedImage.contentType,
    );
    return uploadedUrl;
  } catch (err) {
    console.warn('[Supabase Storage] Failed to persist social avatar:', err);
    return null;
  }
}

/**
 * Downloads a video thumbnail from an external URL (e.g. TikTok CDN) and persists it permanently to Supabase Storage.
 * Generates a permanent public asset URL that avoids CDN link expiry and browser session/referral blocking.
 *
 * @param thumbnailSourceUrl - Ephemeral source image URL from video scrape.
 * @param identifier - Unique identifier for storage path naming (e.g. videoId, submissionId).
 * @returns Permanent public Supabase storage URL or null if failed.
 */
export async function PersistVideoThumbnailToStorage(thumbnailSourceUrl: string, identifier: string): Promise<string | null> {
  const config = GetSupabaseStorageConfig();
  if (!config) {
    return null;
  }

  // If already hosted on Supabase Storage, reuse existing permanent URL
  if (IsSupabaseStorageUrl(thumbnailSourceUrl)) {
    return thumbnailSourceUrl;
  }

  try {
    const fetchedImage = await FetchExternalImageSafely(thumbnailSourceUrl);
    if (!fetchedImage) {
      return null;
    }

    const cleanIdentifier = identifier
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .toLowerCase()
      .trim();
    const storagePath = `submissions/thumbnails/${cleanIdentifier}.${fetchedImage.extension}`;

    const uploadedUrl = await UploadToSupabaseStorage(
      storagePath,
      fetchedImage.buffer,
      fetchedImage.contentType,
    );
    return uploadedUrl;
  } catch (err) {
    console.warn('[Supabase Storage] Failed to persist video thumbnail:', err);
    return null;
  }
}
