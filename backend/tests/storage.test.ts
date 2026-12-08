import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { Request, Response } from 'express';
import { Role } from '../src/generated/prisma/enums.js';
import { UploadTopUpProof } from '../src/features/wallet/wallet.handlers.js';
import { PRIVATE_FILE_SCOPES, STORAGE_MESSAGES } from '../src/features/storage/storage.constants.js';
import { GetPrivateFile, GetPublicFile } from '../src/features/storage/storage.handlers.js';
import {
  BuildPublicFileUrl,
  DeleteReplacedPublicFile,
  ExtractPublicFilePath,
  IsValidPublicFilePath,
  ParsePrivateFilePath,
  ResolveOwnedPrivateFileUrl,
  ResolvePublicSigningDate,
} from '../src/features/storage/storage.helper.js';
import { prisma } from '../src/utils/prisma.js';
import {
  BuildMockPrivateFileUrl,
  CreateMockNext,
  CreateMockRequest,
  CreateMockResponse,
  MOCK_API_ORIGIN_REQUEST,
} from './helpers/mock-express.js';
import {
  ClearMockObjectStorageEnv,
  GetSentObjectKey,
  MOCK_API_PUBLIC_URL,
  MOCK_STORAGE_BUCKET,
  MockS3Send,
  SetMockObjectStorageEnv,
} from './helpers/mock-object-storage.js';

/**
 * Creates a mock Response that also spies on `set` and `redirect`, used by the private file route.
 *
 * @returns The mock response plus redirect/set spies and the shared status/json spies.
 */
function CreateRedirectMockResponse() {
  const base = CreateMockResponse();
  const setMock = jest.fn();
  const redirectMock = jest.fn();
  const res = Object.assign(base.res, { set: setMock, redirect: redirectMock }) as unknown as Response;
  setMock.mockReturnValue(res);
  return { ...base, res, setMock, redirectMock };
}

const BUCKET_URL_PREFIX = `https://${MOCK_STORAGE_BUCKET}.t3.storageapi.dev/`;

describe('File Storage', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    SetMockObjectStorageEnv();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    jest.restoreAllMocks();
  });

  describe('ParsePrivateFilePath', () => {
    it('parses a well-formed proof path into scope and owner id', () => {
      const parsed = ParsePrivateFilePath('brands/brand-1/payout-proof-171.jpeg');

      expect(parsed).toEqual({
        objectPath: 'brands/brand-1/payout-proof-171.jpeg',
        scope: PRIVATE_FILE_SCOPES.BRAND,
        ownerId: 'brand-1',
      });
    });

    it.each([
      ['path traversal', 'brands/../payout-proof-1.jpeg'],
      ['unknown scope', 'avatars/creator-1/payout-proof-1.jpeg'],
      ['file name not matching scope', 'wallet/acc-1/payout-proof-1.jpeg'],
      ['extra depth', 'campaigns/camp-1/nested/payment-proof-1.jpeg'],
      ['missing file name', 'wallet/acc-1'],
      ['encoded characters', 'wallet/acc-1/top-up-proof-1%2F.jpeg'],
    ])('rejects %s', (_label, objectPath) => {
      expect(ParsePrivateFilePath(objectPath)).toBeNull();
    });
  });

  describe('ResolveOwnedPrivateFileUrl', () => {
    const req = CreateMockRequest({ ...MOCK_API_ORIGIN_REQUEST });

    it('returns the canonical URL for a proof owned by the expected tenant', () => {
      const submittedUrl = BuildMockPrivateFileUrl('wallet/acc-1/top-up-proof-1.png');

      const resolved = ResolveOwnedPrivateFileUrl(req, submittedUrl, PRIVATE_FILE_SCOPES.WALLET, 'acc-1');

      expect(resolved).toBe(submittedUrl);
    });

    it("rejects another tenant's proof", () => {
      const submittedUrl = BuildMockPrivateFileUrl('wallet/acc-2/top-up-proof-1.png');

      const resolved = ResolveOwnedPrivateFileUrl(req, submittedUrl, PRIVATE_FILE_SCOPES.WALLET, 'acc-1');

      expect(resolved).toBeNull();
    });

    it('rejects a proof from a different scope with the same owner id', () => {
      const submittedUrl = BuildMockPrivateFileUrl('campaigns/acc-1/payment-proof-1.png');

      const resolved = ResolveOwnedPrivateFileUrl(req, submittedUrl, PRIVATE_FILE_SCOPES.WALLET, 'acc-1');

      expect(resolved).toBeNull();
    });

    it('rejects external and public file URLs', () => {
      const externalUrl = 'https://evil.example.com/files/private-ish/wallet/acc-1/top-up-proof-1.png';
      const publicBucketUrl = `${MOCK_API_PUBLIC_URL}/files/public/wallet/acc-1/top-up-proof-1.png`;

      expect(ResolveOwnedPrivateFileUrl(req, externalUrl, PRIVATE_FILE_SCOPES.WALLET, 'acc-1')).toBeNull();
      expect(ResolveOwnedPrivateFileUrl(req, publicBucketUrl, PRIVATE_FILE_SCOPES.WALLET, 'acc-1')).toBeNull();
      expect(ResolveOwnedPrivateFileUrl(req, 'not a url', PRIVATE_FILE_SCOPES.WALLET, 'acc-1')).toBeNull();
    });

    it('rebuilds the URL on the API origin instead of trusting the submitted host', () => {
      const foreignHostUrl = 'https://attacker.example.com/files/private/wallet/acc-1/top-up-proof-1.png';

      const resolved = ResolveOwnedPrivateFileUrl(req, foreignHostUrl, PRIVATE_FILE_SCOPES.WALLET, 'acc-1');

      expect(resolved).toBe(BuildMockPrivateFileUrl('wallet/acc-1/top-up-proof-1.png'));
    });
  });

  describe('Proof upload routing (UploadTopUpProof)', () => {
    const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48]);

    /**
     * Builds a streaming request carrying a small PNG body, as the upload endpoint receives it.
     *
     * @returns Request-like readable stream with auth, headers, and API origin.
     */
    function CreatePngUploadRequest() {
      const stream = Readable.from([PNG_HEADER]);
      const req = Object.assign(stream, {
        ...MOCK_API_ORIGIN_REQUEST,
        account: { sub: 'acc-brand-1', role: Role.BRAND },
        headers: { 'content-type': 'image/png', 'content-length': String(PNG_HEADER.byteLength) },
      });
      return req as unknown as Request;
    }

    it('uploads under the private prefix and returns an access-controlled file URL', async () => {
      const sendSpy = MockS3Send();
      const { res, statusMock, jsonMock } = CreateMockResponse();

      await UploadTopUpProof(CreatePngUploadRequest(), res, CreateMockNext());

      expect(GetSentObjectKey(sendSpy)).toMatch(/^private\/wallet\/acc-brand-1\/top-up-proof-\d+\.png$/);
      expect(statusMock).toHaveBeenCalledWith(200);
      const body = jsonMock.mock.calls[0]?.[0] as { data: { url: string } };
      expect(body.data.url).toMatch(
        /^https:\/\/api\.klipday\.test\/files\/private\/wallet\/acc-brand-1\/top-up-proof-\d+\.png$/,
      );
      expect(body.data.url).not.toContain('storageapi.dev');
    });

    it('fails closed with 500 when storage is not configured', async () => {
      ClearMockObjectStorageEnv();
      const sendSpy = MockS3Send();
      const { res, statusMock } = CreateMockResponse();

      await UploadTopUpProof(CreatePngUploadRequest(), res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(sendSpy).not.toHaveBeenCalled();
    });

    it('rejects a body whose bytes are not the declared image type', async () => {
      MockS3Send();
      const htmlBytes = Buffer.from('<html><script>alert(1)</script></html>');
      const req = Object.assign(Readable.from([htmlBytes]), {
        ...MOCK_API_ORIGIN_REQUEST,
        account: { sub: 'acc-brand-1', role: Role.BRAND },
        headers: { 'content-type': 'image/png', 'content-length': String(htmlBytes.byteLength) },
      }) as unknown as Request;
      const { res, statusMock } = CreateMockResponse();

      await UploadTopUpProof(req, res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(400);
    });
  });

  describe('GetPrivateFile Handler', () => {
    it('returns 401 when unauthenticated', async () => {
      const req = CreateMockRequest({ params: { filePath: ['wallet', 'acc-1', 'top-up-proof-1.png'] } });
      const { res, statusMock, jsonMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(401);
      expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({ message: STORAGE_MESSAGES.AUTH_REQUIRED }));
    });

    it('returns 404 for a malformed path without calling storage', async () => {
      const req = CreateMockRequest({
        account: { sub: 'acc-1', role: Role.ADMIN },
        params: { filePath: ['wallet', '..', 'top-up-proof-1.png'] },
      });
      const { res, statusMock, redirectMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(redirectMock).not.toHaveBeenCalled();
    });

    it("returns 404 when a brand requests another account's top-up proof", async () => {
      const req = CreateMockRequest({
        account: { sub: 'acc-1', role: Role.BRAND },
        params: { filePath: ['wallet', 'acc-2', 'top-up-proof-1.png'] },
      });
      const { res, statusMock, redirectMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(redirectMock).not.toHaveBeenCalled();
    });

    it("returns 404 when a brand requests a campaign receipt it does not own", async () => {
      jest.spyOn(prisma.campaign, 'findFirst').mockResolvedValue(null);
      const req = CreateMockRequest({
        account: { sub: 'acc-1', role: Role.BRAND },
        params: { filePath: ['campaigns', 'camp-9', 'payment-proof-1.png'] },
      });
      const { res, statusMock, redirectMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(prisma.campaign.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id: 'camp-9', brand: expect.objectContaining({ accountId: 'acc-1' }) }),
        }),
      );
      expect(statusMock).toHaveBeenCalledWith(404);
      expect(redirectMock).not.toHaveBeenCalled();
    });

    it('redirects the owning creator to a short-lived signed URL without caching', async () => {
      jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue({ id: 'creator-1' } as never);
      const req = CreateMockRequest({
        account: { sub: 'acc-creator', role: Role.CREATOR },
        params: { filePath: ['creators', 'creator-1', 'payout-proof-1.jpeg'] },
      });
      const { res, setMock, redirectMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(setMock).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
      const redirectUrl = String(redirectMock.mock.calls[0]?.[1]);
      expect(redirectMock.mock.calls[0]?.[0]).toBe(302);
      expect(redirectUrl.startsWith(`${BUCKET_URL_PREFIX}private/creators/creator-1/payout-proof-1.jpeg?`)).toBe(true);
      expect(redirectUrl).toContain('X-Amz-Expires=60');
      expect(redirectUrl).toContain('X-Amz-Signature=');
    });

    it('lets admins open any proof without an ownership query', async () => {
      const brandSpy = jest.spyOn(prisma.brand, 'findFirst');
      const req = CreateMockRequest({
        account: { sub: 'acc-admin', role: Role.ADMIN },
        params: { filePath: ['brands', 'brand-1', 'payout-proof-1.jpeg'] },
      });
      const { res, redirectMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(brandSpy).not.toHaveBeenCalled();
      expect(redirectMock).toHaveBeenCalledWith(302, expect.stringContaining('private/brands/brand-1/payout-proof-1.jpeg'));
    });

    it('returns 503 when storage is not configured', async () => {
      ClearMockObjectStorageEnv();
      const req = CreateMockRequest({
        account: { sub: 'acc-1', role: Role.BRAND },
        params: { filePath: ['wallet', 'acc-1', 'top-up-proof-1.png'] },
      });
      const { res, statusMock, redirectMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(503);
      expect(redirectMock).not.toHaveBeenCalled();
    });
  });

  describe('Public file URLs', () => {
    it('builds public URLs on the configured API origin and reads them back', () => {
      const fileUrl = BuildPublicFileUrl('brands/brand-1/logo-1.png');

      expect(fileUrl).toBe(`${MOCK_API_PUBLIC_URL}/files/public/brands/brand-1/logo-1.png`);
      expect(ExtractPublicFilePath(fileUrl)).toBe('brands/brand-1/logo-1.png');
    });

    it('does not treat foreign hosts or private file URLs as our public files', () => {
      expect(ExtractPublicFilePath('https://evil.example.com/files/public/brands/brand-1/logo-1.png')).toBeNull();
      expect(ExtractPublicFilePath(`${MOCK_API_PUBLIC_URL}/files/private/wallet/acc-1/top-up-proof-1.png`)).toBeNull();
    });

    it('refuses to build public URLs in production without API_PUBLIC_URL', () => {
      delete process.env.API_PUBLIC_URL;
      process.env.NODE_ENV = 'production';

      expect(BuildPublicFileUrl('brands/brand-1/logo-1.png')).toBeNull();
    });

    it.each([
      ['traversal', 'brands/../logo-1.png'],
      ['single segment', 'logo-1.png'],
      ['too deep', 'a/b/c/d/e.png'],
      ['encoded slash', 'brands/brand-1/logo%2F1.png'],
    ])('rejects %s paths', (_label, filePath) => {
      expect(IsValidPublicFilePath(filePath)).toBe(false);
    });

    it('keeps the signing date fixed within one day so redirect targets stay cacheable', () => {
      const morning = ResolvePublicSigningDate(new Date('2026-12-07T01:00:00Z'));
      const evening = ResolvePublicSigningDate(new Date('2026-12-07T22:00:00Z'));
      const nextDay = ResolvePublicSigningDate(new Date('2026-12-08T01:00:00Z'));

      expect(morning.getTime()).toBe(evening.getTime());
      expect(nextDay.getTime()).toBeGreaterThan(morning.getTime());
    });
  });

  describe('GetPublicFile Handler', () => {
    it('redirects to a presigned public object URL with a cacheable redirect', async () => {
      const req = CreateMockRequest({ params: { filePath: ['brands', 'brand-1', 'logo-1.png'] } });
      const { res, setMock, redirectMock } = CreateRedirectMockResponse();

      await GetPublicFile(req, res, CreateMockNext());

      const redirectUrl = String(redirectMock.mock.calls[0]?.[1]);
      expect(redirectUrl.startsWith(`${BUCKET_URL_PREFIX}public/brands/brand-1/logo-1.png?`)).toBe(true);
      expect(setMock).toHaveBeenCalledWith('Cache-Control', 'public, max-age=3600');
    });

    it('returns the same URL for repeated requests on the same day', async () => {
      const first = CreateRedirectMockResponse();
      const second = CreateRedirectMockResponse();
      const params = { filePath: ['submissions', 'thumbnails', 'video-1.jpeg'] };

      await GetPublicFile(CreateMockRequest({ params }), first.res, CreateMockNext());
      await GetPublicFile(CreateMockRequest({ params }), second.res, CreateMockNext());

      expect(first.redirectMock.mock.calls[0]?.[1]).toBe(second.redirectMock.mock.calls[0]?.[1]);
    });

    it('returns 404 for a malformed path', async () => {
      const req = CreateMockRequest({ params: { filePath: ['brands', '..', 'logo-1.png'] } });
      const { res, statusMock, redirectMock } = CreateRedirectMockResponse();

      await GetPublicFile(req, res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(redirectMock).not.toHaveBeenCalled();
    });
  });

  describe('DeleteReplacedPublicFile', () => {
    it('deletes a replaced file that sits under the owner prefix', async () => {
      const sendSpy = MockS3Send();
      const previousUrl = `${MOCK_API_PUBLIC_URL}/files/public/brands/brand-1/logo-100.png`;

      await DeleteReplacedPublicFile(previousUrl, 'brands/brand-1/logo-');

      expect(sendSpy).toHaveBeenCalledTimes(1);
      expect(GetSentObjectKey(sendSpy)).toBe('public/brands/brand-1/logo-100.png');
    });

    it('never deletes a file outside the owner prefix or from another origin', async () => {
      const sendSpy = MockS3Send();
      const otherBrandUrl = `${MOCK_API_PUBLIC_URL}/files/public/brands/brand-2/logo-100.png`;

      await DeleteReplacedPublicFile(otherBrandUrl, 'brands/brand-1/logo-');
      await DeleteReplacedPublicFile('https://evil.example/files/public/brands/brand-1/logo-1.png', 'brands/brand-1/logo-');
      await DeleteReplacedPublicFile(null, 'brands/brand-1/logo-');

      expect(sendSpy).not.toHaveBeenCalled();
    });
  });
});
