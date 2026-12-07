import type { Readable } from 'node:stream';
import { jest } from '@jest/globals';
import { S3Client } from '@aws-sdk/client-s3';

export const MOCK_STORAGE_BUCKET = 'klipday-test-bucket';
export const MOCK_STORAGE_ENDPOINT = 'https://t3.storageapi.dev';
export const MOCK_API_PUBLIC_URL = 'https://api.klipday.test';

/**
 * Sets the Railway bucket and public API variables used by the object storage service.
 */
export function SetMockObjectStorageEnv(): void {
  process.env.AWS_S3_BUCKET_NAME = MOCK_STORAGE_BUCKET;
  process.env.AWS_ENDPOINT_URL = MOCK_STORAGE_ENDPOINT;
  process.env.AWS_DEFAULT_REGION = 'auto';
  process.env.AWS_ACCESS_KEY_ID = 'test-access-key';
  process.env.AWS_SECRET_ACCESS_KEY = 'test-secret-key';
  process.env.API_PUBLIC_URL = MOCK_API_PUBLIC_URL;
}

/**
 * Removes the Railway bucket variables so storage reports itself as unconfigured.
 */
export function ClearMockObjectStorageEnv(): void {
  delete process.env.AWS_S3_BUCKET_NAME;
  delete process.env.AWS_ENDPOINT_URL;
  delete process.env.AWS_DEFAULT_REGION;
  delete process.env.AWS_ACCESS_KEY_ID;
  delete process.env.AWS_SECRET_ACCESS_KEY;
}

/**
 * Spies on `S3Client.send` and drains streamed request bodies, so upload validation streams run
 * exactly as they would during a real upload without any network access.
 *
 * @returns The send spy; each call's first argument is the command with its `input`.
 */
export function MockS3Send() {
  const sendSpy = jest.spyOn(S3Client.prototype, 'send').mockImplementation((async (command: {
    input: { Body?: unknown };
  }) => {
    const body = command.input.Body as Readable | undefined;
    if (body && typeof (body as Readable)[Symbol.asyncIterator] === 'function') {
      for await (const _chunk of body) {
        // Consume the stream to trigger validation errors.
      }
    }
    return {};
  }) as never);
  return sendSpy;
}

/**
 * Reads the bucket key of the command passed to the Nth `S3Client.send` call.
 *
 * @param sendSpy - Spy returned by `MockS3Send`.
 * @param callIndex - Zero-based call index.
 * @returns Object key sent to storage.
 */
export function GetSentObjectKey(sendSpy: ReturnType<typeof MockS3Send>, callIndex = 0): string {
  const command = sendSpy.mock.calls[callIndex]?.[0] as { input: { Key: string } } | undefined;
  const objectKey = command?.input.Key ?? '';
  return objectKey;
}
