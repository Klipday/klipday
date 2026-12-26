import { afterAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { CreateApp } from '../src/app.js';
import {
  AUTH_COOKIE_NAME,
  AUTH_ERROR_CODES,
  AUTH_MESSAGES,
  AUTH_SALT_ROUNDS,
  AUTH_TOKEN_EXPIRES_IN,
  LEGAL_DOCUMENT_VERSIONS,
} from '../src/features/authentication/auth.constants.js';
import {
  GetAuthClearCookieOptions,
  GetAuthCookieOptions,
  IsCookieSecure,
  ResolveCookieSameSite,
} from '../src/features/authentication/auth.cookie.js';
import {
  GetCurrentAccount,
  LoginAccount,
  LogoutAccount,
  RegisterAccount,
} from '../src/features/authentication/auth.handlers.js';
import {
  ValidateLoginBody,
  ValidateRegisterBody,
} from '../src/features/authentication/auth.validators.js';
import {
  BuildInitialWalletCreateData,
  BuildLegalAcceptanceCreateData,
} from '../src/features/authentication/auth.helper.js';
import { CREATOR_MESSAGES } from '../src/features/creator/creator.constants.js';
import { Prisma } from '../src/generated/prisma/client.js';
import { Industry, LegalDocument, Role, Status } from '../src/generated/prisma/enums.js';
import { RequireAuth } from '../src/middleware/auth.middleware.js';
import { VerifyCsrfOrigin } from '../src/middleware/csrf.middleware.js';
import { prisma } from '../src/utils/prisma.js';
import {
  CreateMockNext,
  CreateMockRequest,
  CreateMockResponse,
} from './helpers/mock-express.js';
import {
  mockAdminAccount,
  mockBrandAccount,
  mockCreatorAccount,
  validBrandRegisterPayload,
  validCreatorRegisterPayload,
  validLoginPayload,
} from './helpers/test-fixtures.js';

describe('Authentication Feature Module', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret-key-12345';
    process.env.NODE_ENV = 'test';
    jest.clearAllMocks();
    jest.spyOn(prisma.wallet, 'findFirst').mockResolvedValue(null as never);
    jest.spyOn(prisma.wallet, 'create').mockResolvedValue({
      id: 'mock-wallet-id',
      accountId: 'mock-account-id',
      balance: new Prisma.Decimal(0),
      status: Status.ACTIVE,
    } as never);
    jest
      .spyOn(prisma.emailVerificationCode, 'updateMany')
      .mockResolvedValue({ count: 0 } as never);
    jest
      .spyOn(prisma.emailVerificationCode, 'create')
      .mockResolvedValue({ id: 'mock-code-id' } as never);
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  // ===========================================================================
  // Tier 1 & 2: Validation Schemas & Input Validators
  // ===========================================================================
  describe('Validation Suite', () => {
    describe('ValidateLoginBody', () => {
      it('returns parsed credentials when payload is valid', () => {
        const result = ValidateLoginBody(validLoginPayload);

        expect(typeof result).toBe('object');
        expect(result).not.toBeNull();
        if (typeof result === 'object' && result !== null) {
          expect(result.email).toBe(validLoginPayload.email);
          expect(result.password).toBe(validLoginPayload.password);
        }
      });

      it('trims and lowercases email input', () => {
        const result = ValidateLoginBody({
          email: '  CREATOR@Example.COM  ',
          password: 'Password123!',
        });

        expect(typeof result).toBe('object');
        if (typeof result === 'object' && result !== null) {
          expect(result.email).toBe('creator@example.com');
        }
      });

      it('returns email required error when email is missing or empty', () => {
        const result = ValidateLoginBody({ password: 'Password123!' });
        expect(result).toBe(AUTH_MESSAGES.EMAIL_REQUIRED);
      });

      it('returns email invalid error for malformed email format', () => {
        const result = ValidateLoginBody({
          email: 'not-a-valid-email',
          password: 'Password123!',
        });
        expect(result).toBe(AUTH_MESSAGES.EMAIL_INVALID);
      });

      it('returns password required error when password is empty', () => {
        const result = ValidateLoginBody({
          email: 'test@example.com',
          password: '',
        });
        expect(result).toBe(AUTH_MESSAGES.PASSWORD_REQUIRED);
      });

      it('returns email required error when body is an empty object', () => {
        const result = ValidateLoginBody({});
        expect(result).toBe(AUTH_MESSAGES.EMAIL_REQUIRED);
      });
    });

    describe('ValidateRegisterBody', () => {
      it('returns parsed brand payload with normalized phone and trimmed fields', () => {
        const result = ValidateRegisterBody({
          role: Role.BRAND,
          email: '  BRAND@COMPANY.ID ',
          password: 'Password123!',
          companyName: '  PT Klipday Digital  ',
          phoneNumber: '62812-3456-7890',
          industry: Industry.TECHNOLOGY,
          acceptedTerms: true,
        });

        expect(typeof result).toBe('object');
        if (typeof result === 'object' && result !== null) {
          expect(result.role).toBe(Role.BRAND);
          expect(result.email).toBe('brand@company.id');
          if (result.role === Role.BRAND) {
            expect(result.companyName).toBe('PT Klipday Digital');
            expect(result.phoneNumber).toBe('6281234567890');
            expect(result.industry).toBe(Industry.TECHNOLOGY);
          }
        }
      });

      it('returns parsed creator payload with trimmed full name', () => {
        const result = ValidateRegisterBody({
          role: Role.CREATOR,
          email: 'creator@example.com',
          password: 'Password123!',
          fullName: '  Budi Santoso  ',
          phoneNumber: '6281234567890',
          dateOfBirth: '2000-05-15',
          acceptedTerms: true,
        });

        expect(typeof result).toBe('object');
        if (typeof result === 'object' && result !== null) {
          expect(result.role).toBe(Role.CREATOR);
          expect(result.email).toBe('creator@example.com');
          if (result.role === Role.CREATOR) {
            expect(result.fullName).toBe('Budi Santoso');
          }
        }
      });

      it('rejects empty or non-object body with invalid request message', () => {
        expect(ValidateRegisterBody({})).toBe(AUTH_MESSAGES.INVALID_REQUEST);
        expect(ValidateRegisterBody(null)).toBe(AUTH_MESSAGES.INVALID_REQUEST);
      });

      it('enforces password minimum length of 8 characters', () => {
        const result = ValidateRegisterBody({
          ...validCreatorRegisterPayload,
          password: 'P1!',
        });
        expect(result).toBe(AUTH_MESSAGES.PASSWORD_MIN_LENGTH);
      });

      it('enforces password uppercase requirement', () => {
        const result = ValidateRegisterBody({
          ...validCreatorRegisterPayload,
          password: 'password123!',
        });
        expect(result).toBe(AUTH_MESSAGES.PASSWORD_UPPERCASE);
      });

      it('enforces password number requirement', () => {
        const result = ValidateRegisterBody({
          ...validCreatorRegisterPayload,
          password: 'Password!',
        });
        expect(result).toBe(AUTH_MESSAGES.PASSWORD_NUMBER);
      });

      it('enforces password symbol requirement', () => {
        const result = ValidateRegisterBody({
          ...validCreatorRegisterPayload,
          password: 'Password123',
        });
        expect(result).toBe(AUTH_MESSAGES.PASSWORD_SYMBOL);
      });

      it('validates brand phone format against Indonesian phone regex requiring 62 prefix', () => {
        const invalidPhone = ValidateRegisterBody({
          ...validBrandRegisterPayload,
          phoneNumber: '12345',
        });
        expect(invalidPhone).toBe(AUTH_MESSAGES.PHONE_INVALID);

        const startsWithZero = ValidateRegisterBody({
          ...validBrandRegisterPayload,
          phoneNumber: '081234567890',
        });
        expect(startsWithZero).toBe(AUTH_MESSAGES.PHONE_INVALID);

        const startsWithZero899 = ValidateRegisterBody({
          ...validBrandRegisterPayload,
          phoneNumber: '08998732627',
        });
        expect(startsWithZero899).toBe(AUTH_MESSAGES.PHONE_INVALID);

        const startsWithPlus = ValidateRegisterBody({
          ...validBrandRegisterPayload,
          phoneNumber: '+628998732627',
        });
        expect(startsWithPlus).toBe(AUTH_MESSAGES.PHONE_INVALID);

        const startsWithEight = ValidateRegisterBody({
          ...validBrandRegisterPayload,
          phoneNumber: '8998732627',
        });
        expect(startsWithEight).toBe(AUTH_MESSAGES.PHONE_INVALID);

        const valid628 = ValidateRegisterBody({
          ...validBrandRegisterPayload,
          phoneNumber: '628998732627',
        });
        expect(typeof valid628).toBe('object');
        if (typeof valid628 === 'object' && valid628 !== null && valid628.role === Role.BRAND) {
          expect(valid628.phoneNumber).toBe('628998732627');
        }
      });

      it('requires company name for brand accounts', () => {
        const missingCompany = ValidateRegisterBody({
          ...validBrandRegisterPayload,
          companyName: '   ',
        });
        expect(missingCompany).toBe(AUTH_MESSAGES.COMPANY_NAME_REQUIRED);
      });

      it('requires full name for creator accounts', () => {
        const missingName = ValidateRegisterBody({
          ...validCreatorRegisterPayload,
          fullName: '   ',
        });
        expect(missingName).toBe(AUTH_MESSAGES.FULL_NAME_REQUIRED);
      });
    });
  });

  // ===========================================================================
  // Tier 1 & 3: Handler Unit Tests
  // ===========================================================================
  describe('Handler Unit Tests', () => {

    describe('Creator age and legal consent on register', () => {
      it.each([
        ['phone number', { phoneNumber: undefined }, AUTH_MESSAGES.PHONE_REQUIRED],
        ['birth date', { dateOfBirth: undefined }, CREATOR_MESSAGES.DATE_OF_BIRTH_REQUIRED],
        ['real calendar day', { dateOfBirth: '2000-02-31' }, CREATOR_MESSAGES.INVALID_DATE_OF_BIRTH],
        ['consent', { acceptedTerms: undefined }, AUTH_MESSAGES.TERMS_ACCEPTANCE_REQUIRED],
        ['ticked consent', { acceptedTerms: false }, AUTH_MESSAGES.TERMS_ACCEPTANCE_REQUIRED],
      ])('rejects a creator without a %s', (_label, override, expectedMessage) => {
        const result = ValidateRegisterBody({ ...validCreatorRegisterPayload, ...override });
        expect(result).toBe(expectedMessage);
      });

      it('rejects a brand that did not accept the legal documents', () => {
        const result = ValidateRegisterBody({ ...validBrandRegisterPayload, acceptedTerms: false });
        expect(result).toBe(AUTH_MESSAGES.TERMS_ACCEPTANCE_REQUIRED);
      });

      it('accepts someone turning 18 today in WIB and rejects someone one day younger', () => {
        // 2026-12-24 17:30 UTC is already 25 December in Jakarta
        const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(Date.UTC(2026, 11, 24, 17, 30));

        const turnsEighteenToday = ValidateRegisterBody({
          ...validCreatorRegisterPayload,
          dateOfBirth: '2008-12-25',
        });
        const oneDayYounger = ValidateRegisterBody({
          ...validCreatorRegisterPayload,
          dateOfBirth: '2008-12-26',
        });
        nowSpy.mockRestore();

        expect(typeof turnsEighteenToday).toBe('object');
        expect(oneDayYounger).toBe(CREATOR_MESSAGES.MIN_AGE_REQUIRED);
      });
    });

    describe('BuildLegalAcceptanceCreateData', () => {
      it('records both documents with the IP and user agent as received', () => {
        const result = BuildLegalAcceptanceCreateData('1.1.1.1', 'Mozilla/5.0 Test');
        const evidence = { ipAddress: '1.1.1.1', userAgent: 'Mozilla/5.0 Test' };

        expect(result).toEqual({
          create: [
            { document: LegalDocument.TERMS, version: LEGAL_DOCUMENT_VERSIONS.TERMS, ...evidence },
            { document: LegalDocument.PRIVACY, version: LEGAL_DOCUMENT_VERSIONS.PRIVACY, ...evidence },
          ],
        });
      });
    });

    describe('RegisterAccount', () => {
      it('still returns 201 with a resend message when the OTP cannot be sent', async () => {
        const req = CreateMockRequest({ body: validCreatorRegisterPayload });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();
        const createdAccount = { id: 'acc-no-otp', email: validCreatorRegisterPayload.email };

        jest.spyOn(prisma.account, 'findFirst').mockResolvedValue(null);
        jest.spyOn(bcrypt, 'hash').mockResolvedValue('mock-hashed-password' as never);
        jest.spyOn(prisma.account, 'create').mockResolvedValue(createdAccount as never);
        jest.spyOn(prisma.emailVerificationCode, 'create').mockRejectedValue(new Error('send failed'));

        await RegisterAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(201);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: { ...createdAccount, isOTPSent: false },
          message: AUTH_MESSAGES.REGISTER_SUCCESS_OTP_NOT_SENT,
        });
        expect(next).not.toHaveBeenCalled();
      });

      it('creates a brand account and returns 201 Created', async () => {
        const req = CreateMockRequest({ body: validBrandRegisterPayload });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.account, 'findFirst').mockResolvedValue(null);
        jest
          .spyOn(bcrypt, 'hash')
          .mockResolvedValue('mock-hashed-password' as never);

        const createdAccount = {
          id: 'acc-new-brand',
          email: validBrandRegisterPayload.email,
          role: Role.BRAND,
          createdAt: new Date('2026-01-01T00:00:00Z'),
        };

        jest
          .spyOn(prisma.account, 'create')
          .mockResolvedValue(createdAccount as never);

        await RegisterAccount(req, res, next);

        expect(bcrypt.hash).toHaveBeenCalledWith(
          validBrandRegisterPayload.password,
          AUTH_SALT_ROUNDS,
        );
        expect(prisma.account.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              email: validBrandRegisterPayload.email,
              passwordHash: 'mock-hashed-password',
              role: Role.BRAND,
              brand: {
                create: {
                  companyName: validBrandRegisterPayload.companyName,
                  phoneNumber: validBrandRegisterPayload.phoneNumber,
                  industry: validBrandRegisterPayload.industry,
                },
              },
              wallet: {
                create: {
                  balance: expect.any(Prisma.Decimal),
                  status: Status.ACTIVE,
                },
              },
            }),
          }),
        );
        expect(prisma.wallet.create).not.toHaveBeenCalled();
        expect(statusMock).toHaveBeenCalledWith(201);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: { ...createdAccount, isOTPSent: true },
          message: AUTH_MESSAGES.REGISTER_SUCCESS,
        });
        expect(next).not.toHaveBeenCalled();
      });

      it('creates a creator account and returns 201 Created', async () => {
        const req = CreateMockRequest({ body: validCreatorRegisterPayload });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.account, 'findFirst').mockResolvedValue(null);
        jest
          .spyOn(bcrypt, 'hash')
          .mockResolvedValue('mock-hashed-password' as never);

        const createdAccount = {
          id: 'acc-new-creator',
          email: validCreatorRegisterPayload.email,
          role: Role.CREATOR,
          createdAt: new Date('2026-01-01T00:00:00Z'),
        };

        jest
          .spyOn(prisma.account, 'create')
          .mockResolvedValue(createdAccount as never);

        await RegisterAccount(req, res, next);

        expect(prisma.account.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: expect.objectContaining({
              email: validCreatorRegisterPayload.email,
              passwordHash: 'mock-hashed-password',
              role: Role.CREATOR,
              creator: {
                create: {
                  fullName: validCreatorRegisterPayload.fullName,
                  phoneNumber: validCreatorRegisterPayload.phoneNumber,
                  dateOfBirth: new Date('2000-05-15'),
                },
              },
              legalAcceptances: {
                create: Object.values(LegalDocument).map((document) => ({
                  document,
                  version: LEGAL_DOCUMENT_VERSIONS[document],
                  ipAddress: undefined,
                  userAgent: undefined,
                })),
              },
              wallet: {
                create: {
                  balance: expect.any(Prisma.Decimal),
                  status: Status.ACTIVE,
                },
              },
            }),
          }),
        );
        expect(prisma.wallet.create).not.toHaveBeenCalled();
        expect(statusMock).toHaveBeenCalledWith(201);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: { ...createdAccount, isOTPSent: true },
          message: AUTH_MESSAGES.REGISTER_SUCCESS,
        });
      });

      it('returns 400 when validation fails', async () => {
        const req = CreateMockRequest({ body: { invalid: 'data' } });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();
        const createSpy = jest.spyOn(prisma.account, 'create');

        await RegisterAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.INVALID_REQUEST,
        });
        expect(createSpy).not.toHaveBeenCalled();
      });

      it('returns 409 Conflict when active account with same email already exists', async () => {
        const req = CreateMockRequest({ body: validCreatorRegisterPayload });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();
        const createSpy = jest.spyOn(prisma.account, 'create');

        jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue(mockCreatorAccount as never);

        await RegisterAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(409);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.EMAIL_ALREADY_EXISTS,
        });
        expect(createSpy).not.toHaveBeenCalled();
      });

      it('returns 409 Conflict when Prisma throws P2002 unique collision', async () => {
        const req = CreateMockRequest({ body: validCreatorRegisterPayload });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.account, 'findFirst').mockResolvedValue(null);
        jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashed' as never);

        const prismaError = new Prisma.PrismaClientKnownRequestError(
          'Unique constraint failed',
          { code: 'P2002', clientVersion: '7.9.1' },
        );
        jest.spyOn(prisma.account, 'create').mockRejectedValue(prismaError);

        await RegisterAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(409);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.EMAIL_ALREADY_EXISTS,
        });
      });

      it('forwards unexpected exceptions to next(err)', async () => {
        const req = CreateMockRequest({ body: validCreatorRegisterPayload });
        const { res } = CreateMockResponse();
        const next = CreateMockNext();

        const dbError = new Error('Database connection failed');
        jest.spyOn(prisma.account, 'findFirst').mockRejectedValue(dbError);

        await RegisterAccount(req, res, next);

        expect(next).toHaveBeenCalledWith(dbError);
      });
    });

    describe('LoginAccount', () => {
      it('validates credentials, sets httpOnly cookie, and returns 200 with summary', async () => {
        const req = CreateMockRequest({ body: validLoginPayload });
        const { res, statusMock, jsonMock, cookieMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue(mockCreatorAccount as never);
        jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
        jest.spyOn(jwt, 'sign').mockReturnValue('mocked-signed-jwt' as never);

        await LoginAccount(req, res, next);

        expect(bcrypt.compare).toHaveBeenCalledWith(
          validLoginPayload.password,
          mockCreatorAccount.passwordHash,
        );
        expect(jwt.sign).toHaveBeenCalledWith(
          { sub: mockCreatorAccount.id, role: mockCreatorAccount.role, sv: 0 },
          'test-secret-key-12345',
          { expiresIn: AUTH_TOKEN_EXPIRES_IN, algorithm: 'HS256' },
        );
        expect(cookieMock).toHaveBeenCalledWith(
          AUTH_COOKIE_NAME,
          'mocked-signed-jwt',
          GetAuthCookieOptions(),
        );
        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: {
            id: mockCreatorAccount.id,
            email: mockCreatorAccount.email,
            role: mockCreatorAccount.role,
          },
          message: AUTH_MESSAGES.LOGIN_SUCCESS,
        });
      });

      it('returns 400 when login payload is malformed', async () => {
        const req = CreateMockRequest({ body: { email: 'bad' } });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await LoginAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(400);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.EMAIL_INVALID,
        });
      });

      it('returns 401 when account is not found in database', async () => {
        const req = CreateMockRequest({ body: validLoginPayload });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.account, 'findFirst').mockResolvedValue(null);
        const compareSpy = jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);

        await LoginAccount(req, res, next);

        // An unknown email must cost the same bcrypt work as a wrong password, and never log in
        const comparedHash = compareSpy.mock.calls[0]?.[1] as string;
        expect(compareSpy).toHaveBeenCalledTimes(1);
        expect(bcrypt.getRounds(comparedHash)).toBe(AUTH_SALT_ROUNDS);
        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.INVALID_CREDENTIALS,
        });
      });

      it('returns 401 when password does not match hash', async () => {
        const req = CreateMockRequest({ body: validLoginPayload });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue(mockCreatorAccount as never);
        jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

        await LoginAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.INVALID_CREDENTIALS,
        });
      });

      it('returns 500 when JWT_SECRET configuration is missing', async () => {
        delete process.env.JWT_SECRET;

        const req = CreateMockRequest({ body: validLoginPayload });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue(mockCreatorAccount as never);
        jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);

        await LoginAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(500);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.CONFIG_MISSING,
        });
      });

      it('forwards unexpected errors to next(err)', async () => {
        const req = CreateMockRequest({ body: validLoginPayload });
        const { res } = CreateMockResponse();
        const next = CreateMockNext();

        const dbError = new Error('DB unreachable');
        jest.spyOn(prisma.account, 'findFirst').mockRejectedValue(dbError);

        await LoginAccount(req, res, next);

        expect(next).toHaveBeenCalledWith(dbError);
      });
    });

    describe('LogoutAccount', () => {
      it('clears the authentication cookie and returns 200', async () => {
        const req = CreateMockRequest();
        const { res, statusMock, jsonMock, clearCookieMock } =
          CreateMockResponse();
        const next = CreateMockNext();

        await LogoutAccount(req, res, next);

        expect(clearCookieMock).toHaveBeenCalledWith(
          AUTH_COOKIE_NAME,
          GetAuthClearCookieOptions(),
        );
        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: null,
          message: AUTH_MESSAGES.LOGOUT_SUCCESS,
        });
      });

      it('revokes the presented session server-side by bumping its session version', async () => {
        jest
          .spyOn(jwt, 'verify')
          .mockReturnValue({ sub: 'acc-creator-456', role: Role.CREATOR, sv: 3 } as never);
        const updateManySpy = jest
          .spyOn(prisma.account, 'updateMany')
          .mockResolvedValue({ count: 1 } as never);

        const req = CreateMockRequest({
          cookies: { [AUTH_COOKIE_NAME]: 'live-session-token' },
        });
        const { res, statusMock, clearCookieMock } = CreateMockResponse();
        const next = CreateMockNext();

        await LogoutAccount(req, res, next);

        expect(updateManySpy).toHaveBeenCalledWith({
          where: { id: 'acc-creator-456', sessionVersion: 3 },
          data: { sessionVersion: { increment: 1 } },
        });
        expect(clearCookieMock).toHaveBeenCalledWith(
          AUTH_COOKIE_NAME,
          GetAuthClearCookieOptions(),
        );
        expect(statusMock).toHaveBeenCalledWith(200);
      });
    });

    describe('GetCurrentAccount', () => {
      it('returns profile data with companyName as displayName for Brand account', async () => {
        const req = CreateMockRequest({
          account: { sub: mockBrandAccount.id, role: Role.BRAND },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue(mockBrandAccount as never);

        await GetCurrentAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: {
            id: mockBrandAccount.id,
            email: mockBrandAccount.email,
            role: Role.BRAND,
            name: mockBrandAccount.brand.companyName,
            avatarUrl: null,
            isEmailVerified: mockBrandAccount.isEmailVerified,
            brand: {
              id: mockBrandAccount.brand.id,
              companyName: mockBrandAccount.brand.companyName,
              phoneNumber: mockBrandAccount.brand.phoneNumber,
              industry: mockBrandAccount.brand.industry,
              logoUrl: null,
            },
            creator: null,
            admin: null,
          },
          message: AUTH_MESSAGES.ACCOUNT_LOADED,
        });
      });

      it('returns profile data with fullName as displayName for Creator account', async () => {
        const req = CreateMockRequest({
          account: { sub: mockCreatorAccount.id, role: Role.CREATOR },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue(mockCreatorAccount as never);

        await GetCurrentAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: {
            id: mockCreatorAccount.id,
            email: mockCreatorAccount.email,
            role: Role.CREATOR,
            name: mockCreatorAccount.creator.fullName,
            avatarUrl: null,
            isEmailVerified: mockCreatorAccount.isEmailVerified,
            brand: null,
            creator: {
              id: mockCreatorAccount.creator.id,
              fullName: mockCreatorAccount.creator.fullName,
              avatarUrl: null,
            },
            admin: null,
          },
          message: AUTH_MESSAGES.ACCOUNT_LOADED,
        });
      });

      it('returns profile data with admin fullName as displayName for Admin account', async () => {
        const req = CreateMockRequest({
          account: { sub: mockAdminAccount.id, role: Role.ADMIN },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue(mockAdminAccount as never);

        await GetCurrentAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(200);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: {
            id: mockAdminAccount.id,
            email: mockAdminAccount.email,
            role: Role.ADMIN,
            name: mockAdminAccount.admin.fullName,
            avatarUrl: null,
            isEmailVerified: mockAdminAccount.isEmailVerified,
            brand: null,
            creator: null,
            admin: mockAdminAccount.admin,
          },
          message: AUTH_MESSAGES.ACCOUNT_LOADED,
        });
      });

      it('returns 401 when req.account.sub is missing', async () => {
        const req = CreateMockRequest({ account: undefined });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await GetCurrentAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.AUTH_REQUIRED,
        });
      });

      it('returns 404 when account is deleted or not found in database', async () => {
        const req = CreateMockRequest({
          account: { sub: 'non-existent', role: Role.CREATOR },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.account, 'findFirst').mockResolvedValue(null);

        await GetCurrentAccount(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(404);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.ACCOUNT_NOT_FOUND,
        });
      });
    });
  });

  // ===========================================================================
  // Tier 3 & 4: Middleware & Edge Cases
  // ===========================================================================
  describe('Middleware & Edge Cases', () => {
    describe('RequireAuth Middleware', () => {
      it('authenticates user from token cookie, pins HS256, and takes the role from the database', async () => {
        const payload = { sub: 'user-123', role: Role.CREATOR, sv: 2 };
        jest.spyOn(jwt, 'verify').mockReturnValue(payload as never);
        const findFirstSpy = jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue({ role: Role.CREATOR, sessionVersion: 2 } as never);

        const req = CreateMockRequest({
          cookies: { [AUTH_COOKIE_NAME]: 'valid-cookie-token' },
        });
        const { res } = CreateMockResponse();
        const next = CreateMockNext();

        await RequireAuth(req, res, next);

        expect(jwt.verify).toHaveBeenCalledWith(
          'valid-cookie-token',
          'test-secret-key-12345',
          { algorithms: ['HS256'] },
        );
        expect(findFirstSpy).toHaveBeenCalledWith({
          where: { id: 'user-123', status: Status.ACTIVE },
          select: { role: true, sessionVersion: true },
        });
        expect(req.account).toEqual(payload);
        expect(next).toHaveBeenCalledWith();
      });

      it('authenticates user from Authorization: Bearer header when cookie is missing', async () => {
        const payload = { sub: 'bearer-user', role: Role.BRAND };
        jest.spyOn(jwt, 'verify').mockReturnValue(payload as never);
        jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue({ role: Role.BRAND, sessionVersion: 0 } as never);

        const req = CreateMockRequest({
          cookies: {},
          headers: { authorization: 'Bearer my-bearer-token' } as never,
        });
        const { res } = CreateMockResponse();
        const next = CreateMockNext();

        await RequireAuth(req, res, next);

        expect(jwt.verify).toHaveBeenCalledWith(
          'my-bearer-token',
          'test-secret-key-12345',
          { algorithms: ['HS256'] },
        );
        expect(req.account).toEqual({ ...payload, sv: 0 });
        expect(next).toHaveBeenCalledWith();
      });

      it('returns 401 when the token was issued before a password reset or logout bumped the session version', async () => {
        jest
          .spyOn(jwt, 'verify')
          .mockReturnValue({ sub: 'user-123', role: Role.CREATOR, sv: 0 } as never);
        jest
          .spyOn(prisma.account, 'findFirst')
          .mockResolvedValue({ role: Role.CREATOR, sessionVersion: 1 } as never);

        const req = CreateMockRequest({
          cookies: { [AUTH_COOKIE_NAME]: 'stale-token' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await RequireAuth(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.SESSION_EXPIRED,
        });
        expect(req.account).toBeUndefined();
        expect(next).not.toHaveBeenCalled();
      });

      it('returns 401 when the account is no longer active', async () => {
        jest
          .spyOn(jwt, 'verify')
          .mockReturnValue({ sub: 'deleted-user', role: Role.BRAND, sv: 0 } as never);
        jest.spyOn(prisma.account, 'findFirst').mockResolvedValue(null as never);

        const req = CreateMockRequest({
          cookies: { [AUTH_COOKIE_NAME]: 'token-of-deleted-account' },
        });
        const { res, statusMock } = CreateMockResponse();
        const next = CreateMockNext();

        await RequireAuth(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
      });

      it('returns 401 when neither cookie nor Bearer token is provided', async () => {
        const req = CreateMockRequest({ cookies: {}, headers: {} });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await RequireAuth(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.AUTH_REQUIRED,
        });
        expect(next).not.toHaveBeenCalled();
      });

      it('returns 500 when JWT_SECRET environment variable is missing', async () => {
        delete process.env.JWT_SECRET;

        const req = CreateMockRequest({
          cookies: { [AUTH_COOKIE_NAME]: 'token-123' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await RequireAuth(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(500);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.CONFIG_MISSING,
        });
      });

      it('returns 401 when token verification fails or is expired', async () => {
        jest.spyOn(jwt, 'verify').mockImplementation(() => {
          throw new jwt.JsonWebTokenError('invalid token');
        });

        const req = CreateMockRequest({
          cookies: { [AUTH_COOKIE_NAME]: 'forged-token' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        await RequireAuth(req, res, next);

        expect(statusMock).toHaveBeenCalledWith(401);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: null,
          message: AUTH_MESSAGES.SESSION_EXPIRED,
        });
        expect(next).not.toHaveBeenCalled();
      });
    });

    describe('Rate Limiter Concurrency Edge Case', () => {
      it('triggers HTTP 429 after exceeding request limit threshold on auth endpoints', async () => {
        const app = CreateApp();
        const responses: request.Response[] = [];

        // AuthRateLimiter threshold is 20 requests per 15 minutes.
        // Send 22 rapid requests to /auth/login.
        for (let i = 0; i < 22; i++) {
          const res = await request(app)
            .post('/auth/login')
            .send({ email: 'bad@format', password: '' });
          responses.push(res);
        }

        // The first 20 requests get through to the handler (returning 400 validation error)
        expect(responses[0]?.status).toBe(400);
        expect(responses[19]?.status).toBe(400);

        // The 21st and 22nd requests must be intercepted by AuthRateLimiter with 429
        const rateLimitedResponse = responses[20];
        expect(rateLimitedResponse?.status).toBe(429);
        expect(rateLimitedResponse?.body).toEqual({
          status: 'error',
          data: null,
          message: 'Too many requests. Please try again later.',
        });
      });
    });

    describe('Authentication Helpers & Wallet Provisioning', () => {
      it('BuildInitialWalletCreateData builds an active wallet with a zero balance', () => {
        const result = BuildInitialWalletCreateData();
        expect(result).toEqual({
          create: { balance: new Prisma.Decimal(0), status: Status.ACTIVE },
        });
      });

      it('RegisterAccount builds an atomic payload and creates Account, Profile, and Wallet in a single DB query', async () => {
        const req = CreateMockRequest({ body: validBrandRegisterPayload });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        jest.spyOn(prisma.account, 'findFirst').mockResolvedValue(null);
        jest.spyOn(bcrypt, 'hash').mockResolvedValue('mock-hashed-password' as never);

        const createdAccount = {
          id: 'acc-atomic-brand',
          email: validBrandRegisterPayload.email,
          role: Role.BRAND,
          createdAt: new Date('2026-01-01T00:00:00Z'),
        };
        const createAccountSpy = jest
          .spyOn(prisma.account, 'create')
          .mockResolvedValue(createdAccount as never);
        const createWalletSpy = jest.spyOn(prisma.wallet, 'create');

        await RegisterAccount(req, res, next);

        expect(createAccountSpy).toHaveBeenCalledWith({
          data: {
            email: validBrandRegisterPayload.email,
            passwordHash: 'mock-hashed-password',
            role: Role.BRAND,
            isEmailVerified: false,
            brand: {
              create: {
                companyName: validBrandRegisterPayload.companyName,
                phoneNumber: validBrandRegisterPayload.phoneNumber,
                industry: validBrandRegisterPayload.industry,
              },
            },
            wallet: {
              create: {
                balance: expect.any(Prisma.Decimal),
                status: Status.ACTIVE,
              },
            },
            legalAcceptances: {
              create: Object.values(LegalDocument).map((document) => ({
                document,
                version: LEGAL_DOCUMENT_VERSIONS[document],
                ipAddress: undefined,
                userAgent: undefined,
              })),
            },
          },
          select: { id: true, email: true, role: true, isEmailVerified: true, createdAt: true },
        });

        // Verifies zero separate wallet queries are triggered (pure relational payload builder pattern)
        expect(createWalletSpy).not.toHaveBeenCalled();
        expect(statusMock).toHaveBeenCalledWith(201);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'success',
          data: { ...createdAccount, isOTPSent: true },
          message: AUTH_MESSAGES.REGISTER_SUCCESS,
        });
        expect(next).not.toHaveBeenCalled();
      });
    });

    describe('Secure HTTPS Cookie Configuration', () => {
      const originalEnv = { ...process.env };

      beforeEach(() => {
        process.env = { ...originalEnv };
      });

      afterAll(() => {
        process.env = { ...originalEnv };
      });

      it('evaluates secure flag based on COOKIE_SECURE and NODE_ENV', () => {
        delete process.env.COOKIE_SECURE;
        process.env.NODE_ENV = 'test';
        expect(IsCookieSecure()).toBe(false);

        process.env.COOKIE_SECURE = 'true';
        expect(IsCookieSecure()).toBe(true);

        process.env.COOKIE_SECURE = 'false';
        process.env.NODE_ENV = 'production';
        expect(IsCookieSecure()).toBe(false);

        delete process.env.COOKIE_SECURE;
        process.env.NODE_ENV = 'production';
        expect(IsCookieSecure()).toBe(true);

        process.env.NODE_ENV = 'development';
        expect(IsCookieSecure()).toBe(false);
      });

      it('resolves SameSite=none for secure HTTPS and SameSite=lax for insecure HTTP', () => {
        delete process.env.COOKIE_SAME_SITE;
        delete process.env.COOKIE_SECURE;
        process.env.NODE_ENV = 'test';
        expect(ResolveCookieSameSite()).toBe('lax');

        process.env.COOKIE_SECURE = 'true';
        expect(ResolveCookieSameSite()).toBe('none');

        process.env.COOKIE_SAME_SITE = 'strict';
        expect(ResolveCookieSameSite()).toBe('strict');

        process.env.COOKIE_SAME_SITE = 'lax';
        expect(ResolveCookieSameSite()).toBe('lax');

        // SameSite=none without Secure=true must safely downgrade to lax
        process.env.COOKIE_SECURE = 'false';
        process.env.COOKIE_SAME_SITE = 'none';
        expect(ResolveCookieSameSite()).toBe('lax');
      });

      it('constructs complete secure cookie options with path and optional domain', () => {
        process.env.COOKIE_SECURE = 'true';
        process.env.COOKIE_DOMAIN = ' .klipday.com ';
        delete process.env.COOKIE_SAME_SITE;

        const options = GetAuthCookieOptions();
        expect(options).toEqual({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/',
          maxAge: 24 * 60 * 60 * 1000,
          domain: '.klipday.com',
        });

        const clearOptions = GetAuthClearCookieOptions();
        expect(clearOptions).toEqual({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/',
          domain: '.klipday.com',
        });
      });

      it('omits domain attribute when COOKIE_DOMAIN is empty or not set', () => {
        delete process.env.COOKIE_DOMAIN;
        delete process.env.COOKIE_SECURE;
        process.env.NODE_ENV = 'test';

        const options = GetAuthCookieOptions();
        expect(options.domain).toBeUndefined();
        expect(options.path).toBe('/');
        expect(options.secure).toBe(false);
        expect(options.sameSite).toBe('lax');
      });
    });

    describe('VerifyCsrfOrigin Middleware', () => {
      it('allows safe HTTP methods (GET, HEAD, OPTIONS) without Origin header', () => {
        for (const method of ['GET', 'HEAD', 'OPTIONS']) {
          const req = CreateMockRequest({ method, headers: {} });
          const { res, statusMock } = CreateMockResponse();
          const next = CreateMockNext();

          VerifyCsrfOrigin(req, res, next);

          expect(next).toHaveBeenCalledTimes(1);
          expect(statusMock).not.toHaveBeenCalled();
        }
      });

      it('allows state-changing requests from a trusted CORS_ORIGIN', () => {
        process.env.CORS_ORIGIN = 'https://klipday.com, https://app.klipday.com';
        const req = CreateMockRequest({
          method: 'POST',
          headers: { origin: 'https://app.klipday.com' },
        });
        const { res, statusMock } = CreateMockResponse();
        const next = CreateMockNext();

        VerifyCsrfOrigin(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(statusMock).not.toHaveBeenCalled();
      });

      it('blocks state-changing requests from an untrusted Origin with 403', () => {
        process.env.CORS_ORIGIN = 'https://klipday.com';
        const req = CreateMockRequest({
          method: 'POST',
          headers: { origin: 'https://evil.example.com' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        VerifyCsrfOrigin(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(statusMock).toHaveBeenCalledWith(403);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: { code: AUTH_ERROR_CODES.CSRF_FORBIDDEN },
          message: AUTH_MESSAGES.CSRF_FORBIDDEN,
        });
      });

      it('blocks state-changing requests from an untrusted Referer when Origin is absent', () => {
        process.env.CORS_ORIGIN = 'https://klipday.com';
        const req = CreateMockRequest({
          method: 'POST',
          headers: { referer: 'https://attacker.site/csrf-form' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        VerifyCsrfOrigin(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(statusMock).toHaveBeenCalledWith(403);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: { code: AUTH_ERROR_CODES.CSRF_FORBIDDEN },
          message: AUTH_MESSAGES.CSRF_FORBIDDEN,
        });
      });

      it('blocks state-changing requests with Sec-Fetch-Site: cross-site when Origin and Referer are absent', () => {
        process.env.CORS_ORIGIN = 'https://klipday.com';
        const req = CreateMockRequest({
          method: 'POST',
          headers: { 'sec-fetch-site': 'cross-site' },
        });
        const { res, statusMock, jsonMock } = CreateMockResponse();
        const next = CreateMockNext();

        VerifyCsrfOrigin(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(statusMock).toHaveBeenCalledWith(403);
        expect(jsonMock).toHaveBeenCalledWith({
          status: 'error',
          data: { code: AUTH_ERROR_CODES.CSRF_FORBIDDEN },
          message: AUTH_MESSAGES.CSRF_FORBIDDEN,
        });
      });
    });
  });
});

