import type { PRIVATE_FILE_SCOPES } from './storage.constants.js';

export type PrivateFileScope = (typeof PRIVATE_FILE_SCOPES)[keyof typeof PRIVATE_FILE_SCOPES];

export interface FetchedRemoteImage {
  bytes: Uint8Array;
  contentType: string;
  extension: string;
}

export interface ParsedPrivateFilePath {
  objectPath: string;
  scope: PrivateFileScope;
  ownerId: string;
}

export interface ImageStreamUploadOptions {
  objectKey: string;
  contentType: string;
  fileExtension: string;
  contentLength: number;
  maxSizeBytes: number;
}
