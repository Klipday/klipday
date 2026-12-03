const DEFAULT_HEADER_INSPECT_BYTES = 12;

/**
 * Inspects initial file bytes to confirm authentic image binary signatures (JPEG, PNG, or WEBP),
 * preventing spoofed MIME headers carrying arbitrary executables or HTML/SVG scripts.
 *
 * @param bytes - Initial file bytes from the upload stream.
 * @returns Detected canonical extension or null if unrecognized.
 */
export function DetectImageMagicBytes(bytes: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg';
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'png';
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'webp';
  }

  return null;
}

/**
 * Concatenates small buffered header chunks into a single Uint8Array for magic-byte verification.
 *
 * @param chunks - Buffered chunks captured before reaching header inspection length.
 * @param totalLength - Combined byte count across all chunks.
 * @returns Single contiguous Uint8Array containing the header bytes.
 */
export function MergeImageHeaderChunks(chunks: Uint8Array[], totalLength: number): Uint8Array {
  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

/**
 * Unwraps stream validation error tokens (including Undici `fetch` `TypeError.cause` wrappers).
 *
 * @param error - Unknown caught error object.
 * @returns Known stream validation error token or null.
 */
export function ExtractStreamValidationErrorCode(
  error: unknown,
): 'FILE_SIZE_EXCEEDED' | 'INVALID_IMAGE_SIGNATURE' | null {
  if (!(error instanceof Error)) {
    return null;
  }

  if (error.message === 'FILE_SIZE_EXCEEDED' || error.message === 'INVALID_IMAGE_SIGNATURE') {
    return error.message;
  }

  const errorWithCause = error as Error & { cause?: unknown };
  if (errorWithCause.cause instanceof Error) {
    const causeMsg = errorWithCause.cause.message;
    if (causeMsg === 'FILE_SIZE_EXCEEDED' || causeMsg === 'INVALID_IMAGE_SIGNATURE') {
      return causeMsg;
    }
  }

  return null;
}

/**
 * Creates a streaming `TransformStream` enforcing both byte-count DoS ceilings and
 * binary magic-byte image signature matching against the declared file extension.
 *
 * @param maxSizeBytes - Maximum permitted upload payload size in bytes.
 * @param expectedExtension - Declared image extension ('jpg', 'png', or 'webp').
 * @returns TransformStream filtering raw request chunks safely.
 */
export function CreateImageValidationStream(
  maxSizeBytes: number,
  expectedExtension: string,
): TransformStream<Uint8Array, Uint8Array> {
  let bytesReceived = 0;
  let headerValidated = false;
  let headerBufferedLength = 0;
  let headerChunks: Uint8Array[] = [];

  return new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytesReceived += chunk.byteLength;
      if (bytesReceived > maxSizeBytes) {
        controller.error(new Error('FILE_SIZE_EXCEEDED'));
        return;
      }

      if (headerValidated) {
        controller.enqueue(chunk);
        return;
      }

      headerChunks.push(chunk);
      headerBufferedLength += chunk.byteLength;

      if (headerBufferedLength >= DEFAULT_HEADER_INSPECT_BYTES) {
        const mergedHeader = MergeImageHeaderChunks(headerChunks, headerBufferedLength);
        const detectedExtension = DetectImageMagicBytes(mergedHeader);
        if (detectedExtension !== expectedExtension) {
          controller.error(new Error('INVALID_IMAGE_SIGNATURE'));
          return;
        }

        headerValidated = true;
        headerChunks = [];
        controller.enqueue(mergedHeader);
      }
    },
    flush(controller) {
      if (headerValidated) {
        return;
      }

      if (headerBufferedLength === 0) {
        controller.error(new Error('INVALID_IMAGE_SIGNATURE'));
        return;
      }

      const mergedHeader = MergeImageHeaderChunks(headerChunks, headerBufferedLength);
      const detectedExtension = DetectImageMagicBytes(mergedHeader);
      if (detectedExtension !== expectedExtension) {
        controller.error(new Error('INVALID_IMAGE_SIGNATURE'));
        return;
      }

      headerValidated = true;
      headerChunks = [];
      controller.enqueue(mergedHeader);
    },
  });
}
