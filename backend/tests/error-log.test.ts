import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import express, { type NextFunction, type Request, type Response } from 'express';
import request from 'supertest';
import { ErrorHandler } from '../src/middleware/error.middleware.js';
import {
  ParseErrorStack,
  RedactSensitiveFields,
  ResolveSafeErrorMessage,
  ResolveSafeStackTrace,
} from '../src/services/error-log/error-log.helper.js';
import { RecordError, RecordScraperError } from '../src/services/error-log/error-log.service.js';
import { ScrapeCreatorsApiError } from '../src/services/scrape-creators.js';
import { prisma } from '../src/utils/prisma.js';

const LOGIN_STACK = [
  'Error: secretOrPrivateKey must have a value',
  '    at module.exports [as sign] (/app/node_modules/jsonwebtoken/sign.js:111:20)',
  '    at SignSessionToken (/app/src/features/authentication/auth.helper.ts:88:10)',
  '    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)',
  '    at async IssueSession (file:///app/src/features/authentication/auth.handlers.ts:30:5)',
  '    at async LoginAccount (C:\\app\\src\\features\\authentication\\auth.handlers.ts:205:21)',
  '    at RequireAuth (/app/src/middleware/auth.middleware.ts:125:5)',
].join('\n');

/**
 * Replaces the error log insert and exposes what would have been saved.
 *
 * @returns Reader for the data of the first saved log.
 */
function MockErrorLogCreate() {
  const createSpy = jest.spyOn(prisma.errorLog, 'create').mockResolvedValue({} as never);
  const ReadSavedLog = () => createSpy.mock.calls[0]?.[0].data as Record<string, unknown>;
  return { createSpy, ReadSavedLog };
}

describe('ParseErrorStack', () => {
  it('reads the handler, failing function, call chain and location from our own frames', () => {
    const trace = ParseErrorStack(LOGIN_STACK);

    expect(trace).toEqual({
      handlerName: 'LoginAccount',
      functionName: 'SignSessionToken',
      callChain: ['LoginAccount', 'IssueSession', 'SignSessionToken'],
      sourceLocation: 'auth.helper.ts:88',
    });
  });

  it('keeps the known handler name when the stack has none of our frames', () => {
    const trace = ParseErrorStack('Error: x\n    at a (/app/node_modules/pg/index.js:1:2)', 'LoginAccount');

    expect(trace).toEqual({
      handlerName: 'LoginAccount',
      functionName: null,
      callChain: [],
      sourceLocation: null,
    });
  });

  it('locates an anonymous callback but names the function around it', () => {
    const stack = [
      'Error: x',
      '    at /app/dist/features/wallet/wallet.handlers.js:50:9',
      '    at async Proxy._transactionWithCallback (/app/node_modules/@prisma/client/runtime/client.js:1:1)',
      '    at async RequestWithdrawal (/app/dist/features/wallet/wallet.handlers.js:40:3)',
    ].join('\n');

    const trace = ParseErrorStack(stack);

    expect(trace.functionName).toBe('RequestWithdrawal');
    expect(trace.sourceLocation).toBe('wallet.handlers.js:50');
  });
});

describe('RedactSensitiveFields', () => {
  it('hides credentials and personal data at any depth without changing the original', () => {
    const payload = {
      email: 'user@mail.com',
      currentPassword: 'old',
      newPassword: 'new',
      code: '123456',
      nested: [{ accountNumber: '123', phone_number: '628', callToAction: 'Beli' }],
    };

    const redacted = RedactSensitiveFields(payload);

    expect(redacted).toEqual({
      email: 'user@mail.com',
      currentPassword: '[REDACTED]',
      newPassword: '[REDACTED]',
      code: '[REDACTED]',
      nested: [{ accountNumber: '[REDACTED]', phone_number: '[REDACTED]', callToAction: 'Beli' }],
    });
    expect(payload.newPassword).toBe('new');
  });

  it('survives circular references and BigInt values', () => {
    const payload: Record<string, unknown> = { views: 10n };
    payload.self = payload;

    const redacted = RedactSensitiveFields(payload);

    expect(() => JSON.stringify(redacted)).not.toThrow();
  });
});

describe('Prisma validation errors', () => {
  it('drops the query arguments from both the message and the stack', () => {
    const rawMessage =
      '\nInvalid `prisma.account.create()` invocation:\n\n{\n  data: {\n    passwordHash: "HASHVALUE"\n  }\n}\n\nArgument `role` is missing.';
    const error = new Error(rawMessage);
    error.name = 'PrismaClientValidationError';

    const message = ResolveSafeErrorMessage(error);
    const stack = ResolveSafeStackTrace(error, message);

    expect(message).toBe('Invalid `prisma.account.create()` invocation:\nArgument `role` is missing.');
    expect(stack).not.toContain('HASHVALUE');
    expect(stack).toContain('error-log.test.ts');
  });
});

describe('RecordError', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('never throws when the database is down', async () => {
    jest.spyOn(prisma.errorLog, 'create').mockRejectedValue(new Error('db down') as never);

    await expect(RecordError(new Error('boom'))).resolves.toBeUndefined();
  });

  it('records thrown values that are not errors', async () => {
    const { ReadSavedLog } = MockErrorLogCreate();

    await RecordError('plain text');

    expect(ReadSavedLog()).toMatchObject({ message: 'plain text', stackTrace: null });
  });

  it('saves the code of the underlying cause', async () => {
    const { ReadSavedLog } = MockErrorLogCreate();
    const cause = Object.assign(new Error('refused'), { code: 'ECONNREFUSED' });

    await RecordError(new Error('fetch failed', { cause }));

    expect(ReadSavedLog().errorCode).toBe('ECONNREFUSED');
  });
});

describe('ErrorHandler', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  /**
   * Builds an app whose only route fails with the given error.
   *
   * @param error - Error passed to `next`.
   * @returns Express app.
   */
  function BuildFailingApp(error: unknown) {
    /**
     * Route handler that always fails.
     */
    function LoginAccount(_req: Request, _res: Response, next: NextFunction): void {
      next(error);
    }

    const app = express();
    app.use(express.json());
    app.post('/auth/login', LoginAccount);
    app.use(ErrorHandler);
    return app;
  }

  it('records a crash with the handler, the path without its query, and a redacted payload', async () => {
    const { ReadSavedLog } = MockErrorLogCreate();
    const app = BuildFailingApp(new Error('boom'));

    const response = await request(app)
      .post('/auth/login?token=abc')
      .send({ email: 'user@mail.com', password: 'rahasia' });

    const savedLog = ReadSavedLog();
    expect(response.status).toBe(500);
    expect(savedLog).toMatchObject({
      handlerName: 'LoginAccount',
      endpoint: 'POST /auth/login',
      statusCode: 500,
      message: 'boom',
      metadata: {
        body: { email: 'user@mail.com', password: '[REDACTED]' },
        query: { token: '[REDACTED]' },
      },
    });
  });

  it('does not record expected client errors', async () => {
    const { createSpy } = MockErrorLogCreate();
    const clientError = Object.assign(new Error('bad request'), { status: 400 });

    const response = await request(BuildFailingApp(clientError)).post('/auth/login').send({});

    expect(response.status).toBe(400);
    expect(createSpy).not.toHaveBeenCalled();
  });
});

describe('RecordScraperError', () => {
  const mockRequest = {
    method: 'POST',
    originalUrl: '/campaigns/1/submission/submit',
    account: { sub: 'creator-1' },
  } as unknown as Request;

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  it('skips missing videos but records a scraper outage', async () => {
    const { createSpy, ReadSavedLog } = MockErrorLogCreate();
    const missingVideo = new ScrapeCreatorsApiError({
      message: 'not found',
      isRetryable: false,
      isVideoUnavailable: true,
    });
    const outage = new ScrapeCreatorsApiError({
      message: 'credits exhausted',
      statusCode: 402,
      isRetryable: false,
      isVideoUnavailable: false,
    });

    await RecordScraperError(missingVideo, mockRequest, 400);
    expect(createSpy).not.toHaveBeenCalled();

    await RecordScraperError(outage, mockRequest, 400);
    expect(ReadSavedLog()).toMatchObject({
      message: 'credits exhausted',
      statusCode: 400,
      accountId: 'creator-1',
    });
  });
});
