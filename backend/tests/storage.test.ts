import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { Request, Response } from 'express';
import { Role } from '../src/generated/prisma/enums.js';
import { UploadTopUpProof } from '../src/features/wallet/wallet.handlers.js';
import { PRIVATE_FILE_SCOPES, STORAGE_MESSAGES } from '../src/features/storage/storage.constants.js';
import { GetPrivateFile } from '../src/features/storage/storage.handlers.js';
import { ParsePrivateFilePath, ResolveOwnedPrivateFileUrl } from '../src/features/storage/storage.helper.js';
import { prisma } from '../src/utils/prisma.js';
import {
  BuildMockPrivateFileUrl,
  CreateMockNext,
  CreateMockRequest,
  CreateMockResponse,
  MOCK_API_ORIGIN_REQUEST,
} from './helpers/mock-express.js';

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

/**
 * Mocks the Supabase sign endpoint with a successful signed URL response.
 *
 * @returns The fetch spy.
 */
function MockSignedUrlFetch() {
  const signedPayload = { signedURL: '/object/sign/klipday-private/path?token=abc' };
  const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => signedPayload,
    text: async () => '',
  } as unknown as globalThis.Response);
  return fetchSpy;
}

describe('Private File Storage', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.SUPABASE_URL = 'https://project-ref.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-test-key';
    process.env.SUPABASE_PRIVATE_BUCKET = 'klipday-private';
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

    it('rejects external and public bucket URLs', () => {
      const externalUrl = 'https://evil.example.com/files/private-ish/wallet/acc-1/top-up-proof-1.png';
      const publicBucketUrl =
        'https://project-ref.supabase.co/storage/v1/object/public/klipday-public/wallet/acc-1/top-up-proof-1.png';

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

    it('uploads to the private bucket and returns an access-controlled file URL', async () => {
      process.env.SUPABASE_PUBLIC_BUCKET = 'klipday-public';
      const fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
        // Drain the streamed body so the validation stream runs like a real upload.
        await new globalThis.Response(init?.body as BodyInit).arrayBuffer();
        return { ok: true, text: async () => '' } as unknown as globalThis.Response;
      });
      const { res, statusMock, jsonMock } = CreateMockResponse();

      await UploadTopUpProof(CreatePngUploadRequest(), res, CreateMockNext());

      const targetUrl = String(fetchSpy.mock.calls[0]?.[0]);
      expect(targetUrl).toMatch(
        /^https:\/\/project-ref\.supabase\.co\/storage\/v1\/object\/klipday-private\/wallet\/acc-brand-1\/top-up-proof-\d+\.png$/,
      );
      expect(statusMock).toHaveBeenCalledWith(200);
      const body = jsonMock.mock.calls[0]?.[0] as { data: { url: string } };
      expect(body.data.url).toMatch(
        /^https:\/\/api\.klipday\.test\/files\/private\/wallet\/acc-brand-1\/top-up-proof-\d+\.png$/,
      );
      expect(body.data.url).not.toContain('supabase.co');
    });

    it('fails closed instead of falling back to the public bucket when the private bucket is missing', async () => {
      delete process.env.SUPABASE_PRIVATE_BUCKET;
      process.env.SUPABASE_PUBLIC_BUCKET = 'klipday-public';
      const fetchSpy = jest.spyOn(globalThis, 'fetch');
      const { res, statusMock } = CreateMockResponse();

      await UploadTopUpProof(CreatePngUploadRequest(), res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(500);
      expect(fetchSpy).not.toHaveBeenCalled();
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
      const { res, statusMock } = CreateRedirectMockResponse();
      const fetchSpy = MockSignedUrlFetch();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("returns 404 when a brand requests another account's top-up proof", async () => {
      const req = CreateMockRequest({
        account: { sub: 'acc-1', role: Role.BRAND },
        params: { filePath: ['wallet', 'acc-2', 'top-up-proof-1.png'] },
      });
      const { res, statusMock, redirectMock } = CreateRedirectMockResponse();
      const fetchSpy = MockSignedUrlFetch();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(redirectMock).not.toHaveBeenCalled();
      expect(fetchSpy).not.toHaveBeenCalled();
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
      const fetchSpy = MockSignedUrlFetch();
      const req = CreateMockRequest({
        account: { sub: 'acc-creator', role: Role.CREATOR },
        params: { filePath: ['creators', 'creator-1', 'payout-proof-1.jpeg'] },
      });
      const { res, setMock, redirectMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(fetchSpy).toHaveBeenCalledWith(
        'https://project-ref.supabase.co/storage/v1/object/sign/klipday-private/creators/creator-1/payout-proof-1.jpeg',
        expect.objectContaining({ method: 'POST' }),
      );
      expect(setMock).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
      expect(redirectMock).toHaveBeenCalledWith(
        302,
        'https://project-ref.supabase.co/storage/v1/object/sign/klipday-private/path?token=abc',
      );
    });

    it('lets admins open any proof without an ownership query', async () => {
      const brandSpy = jest.spyOn(prisma.brand, 'findFirst');
      MockSignedUrlFetch();
      const req = CreateMockRequest({
        account: { sub: 'acc-admin', role: Role.ADMIN },
        params: { filePath: ['brands', 'brand-1', 'payout-proof-1.jpeg'] },
      });
      const { res, redirectMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(brandSpy).not.toHaveBeenCalled();
      expect(redirectMock).toHaveBeenCalledWith(302, expect.stringContaining('token=abc'));
    });

    it('returns 404 when the private bucket is not configured', async () => {
      delete process.env.SUPABASE_PRIVATE_BUCKET;
      const req = CreateMockRequest({
        account: { sub: 'acc-1', role: Role.BRAND },
        params: { filePath: ['wallet', 'acc-1', 'top-up-proof-1.png'] },
      });
      const { res, statusMock, redirectMock } = CreateRedirectMockResponse();

      await GetPrivateFile(req, res, CreateMockNext());

      expect(statusMock).toHaveBeenCalledWith(404);
      expect(redirectMock).not.toHaveBeenCalled();
    });
  });
});
