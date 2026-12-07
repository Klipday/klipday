import { Readable } from 'node:stream';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ExtractStreamValidationErrorCode } from '../utils/image-stream.js';

// Railway Buckets are always private, so one bucket holds both kinds of files under separate prefixes.
// Access control lives in the API routes: `public/` is served by /files/public, `private/` only by the
// auth- and ownership-checked /files/private.
const PUBLIC_OBJECT_PREFIX = 'public/';
const PRIVATE_OBJECT_PREFIX = 'private/';

interface ObjectStorageConfig {
  client: S3Client;
  bucket: string;
}

let cachedClient: S3Client | null = null;

/**
 * Reads the Railway bucket credentials (AWS SDK variable names) and returns a shared S3 client.
 *
 * @returns Client and bucket name, or null when any storage variable is missing.
 */
function ResolveObjectStorageConfig(): ObjectStorageConfig | null {
  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  const endpoint = process.env.AWS_ENDPOINT_URL?.trim();
  const region = process.env.AWS_DEFAULT_REGION?.trim();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();

  if (!bucket || !endpoint || !region || !accessKeyId || !secretAccessKey) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      // Newer SDK defaults add CRC checksums with aws-chunked bodies, which S3-compatible stores may reject.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    });
  }

  const config: ObjectStorageConfig = { client: cachedClient, bucket };
  return config;
}

/**
 * Checks whether all object storage variables are configured.
 *
 * @returns True when uploads and signed URLs can be served.
 */
export function IsObjectStorageConfigured(): boolean {
  const config = ResolveObjectStorageConfig();
  return config !== null;
}

/**
 * Builds the bucket key for a non-sensitive file (logos, avatars, thumbnails).
 *
 * @param filePath - Path relative to the public area (e.g. `brands/<id>/logo-1.png`).
 * @returns Bucket object key.
 */
export function BuildPublicObjectKey(filePath: string): string {
  const objectKey = `${PUBLIC_OBJECT_PREFIX}${filePath}`;
  return objectKey;
}

/**
 * Builds the bucket key for a financial proof that may only be served after an ownership check.
 *
 * @param filePath - Owner-scoped private path (e.g. `wallet/<accountId>/top-up-proof-1.png`).
 * @returns Bucket object key.
 */
export function BuildPrivateObjectKey(filePath: string): string {
  const objectKey = `${PRIVATE_OBJECT_PREFIX}${filePath}`;
  return objectKey;
}

/**
 * Streams a validated upload body into the bucket without buffering it in memory.
 *
 * @param objectKey - Destination bucket key.
 * @param webStream - Request body piped through the image validation stream.
 * @param contentType - Validated MIME type of the file.
 * @param contentLength - Declared request body size, required by S3 for streamed bodies.
 * @returns True when the object was stored, false on a storage failure.
 * @throws Error with a stream validation code (`FILE_SIZE_EXCEEDED`, `INVALID_IMAGE_SIGNATURE`) when the body is rejected.
 */
export async function UploadObjectStream(
  objectKey: string,
  webStream: ReadableStream<Uint8Array>,
  contentType: string,
  contentLength: number,
): Promise<boolean> {
  const config = ResolveObjectStorageConfig();
  if (!config) {
    return false;
  }

  const body = Readable.fromWeb(webStream as NodeReadableStream<Uint8Array>);
  // The SDK may surface a generic socket error when the body aborts, so keep the original validation error.
  let bodyError: unknown = null;
  body.on('error', (error) => {
    bodyError = error;
  });

  try {
    const putCommand = new PutObjectCommand({
      Bucket: config.bucket,
      Key: objectKey,
      Body: body,
      ContentType: contentType,
      ContentLength: contentLength,
    });
    await config.client.send(putCommand);
    return true;
  } catch (error) {
    const validationCode = ExtractStreamValidationErrorCode(bodyError) ?? ExtractStreamValidationErrorCode(error);
    if (validationCode) {
      throw new Error(validationCode);
    }

    console.error(`[Object Storage] Upload failed for ${objectKey}:`, error);
    return false;
  }
}

/**
 * Uploads an in-memory file (already size-limited) into the bucket.
 *
 * @param objectKey - Destination bucket key.
 * @param buffer - File contents.
 * @param contentType - MIME type of the file.
 * @returns True when the object was stored, false otherwise.
 */
export async function UploadObjectBuffer(objectKey: string, buffer: Uint8Array, contentType: string): Promise<boolean> {
  const config = ResolveObjectStorageConfig();
  if (!config) {
    return false;
  }

  try {
    const putCommand = new PutObjectCommand({
      Bucket: config.bucket,
      Key: objectKey,
      Body: buffer,
      ContentType: contentType,
    });
    await config.client.send(putCommand);
    return true;
  } catch (error) {
    console.warn(`[Object Storage] Upload failed for ${objectKey}:`, error);
    return false;
  }
}

/**
 * Best-effort deletion of a bucket object. Never throws.
 *
 * @param objectKey - Bucket key to delete.
 */
export async function DeleteObject(objectKey: string): Promise<void> {
  const config = ResolveObjectStorageConfig();
  if (!config) {
    return;
  }

  try {
    const deleteCommand = new DeleteObjectCommand({ Bucket: config.bucket, Key: objectKey });
    await config.client.send(deleteCommand);
  } catch (error) {
    console.warn(`[Object Storage] Delete failed for ${objectKey}:`, error);
  }
}

/**
 * Creates a presigned GET URL for a bucket object. Signing is local, so no network call is made.
 *
 * @param objectKey - Bucket key to sign.
 * @param expiresInSeconds - URL lifetime in seconds.
 * @param signingDate - Optional fixed signing time, used to keep URLs identical across requests for caching.
 * @returns Presigned URL, or null when storage is not configured.
 */
export async function CreatePresignedObjectUrl(
  objectKey: string,
  expiresInSeconds: number,
  signingDate?: Date,
): Promise<string | null> {
  const config = ResolveObjectStorageConfig();
  if (!config) {
    return null;
  }

  const getCommand = new GetObjectCommand({ Bucket: config.bucket, Key: objectKey });
  const presignOptions = { expiresIn: expiresInSeconds, signingDate };
  const signedUrl = await getSignedUrl(config.client, getCommand, presignOptions);
  return signedUrl;
}
