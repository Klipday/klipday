import type { PRIVATE_FILE_SCOPES } from './storage.constants.js';

export type PrivateFileScope = (typeof PRIVATE_FILE_SCOPES)[keyof typeof PRIVATE_FILE_SCOPES];

export interface ParsedPrivateFilePath {
  objectPath: string;
  scope: PrivateFileScope;
  ownerId: string;
}
