import { afterAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { CreateApp } from '../src/app.js';
import { Role } from '../src/generated/prisma/enums.js';
import { ACCOUNT_RATE_LIMITS, LOGIN_EMAIL_RATE_LIMIT, RATE_LIMIT_MESSAGES } from '../src/rate-limiter/rate-limiter.constants.js';
import { prisma } from '../src/utils/prisma.js';

const TEST_JWT_SECRET = 'test-secret-key-12345';

/**
 * Signs a dummy session token at session version 0 for the given role.
 *
 * @param accountId - Dummy account id.
 * @param role - Account role.
 * @returns Signed bearer token.
 */
function SignTestSession(accountId: string, role: Role): string {
  const token = jwt.sign({ sub: accountId, role, sv: 0 }, TEST_JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });
  return token;
}

describe('Per-account rate limiters on costly routes', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.NODE_ENV = 'test';
    jest.restoreAllMocks();
  });

  afterAll(() => {
    process.env = { ...originalEnv };
  });

  it('returns 429 once one creator exceeds the paid scraper call limit', async () => {
    jest
      .spyOn(prisma.account, 'findFirst')
      .mockResolvedValue({ role: Role.CREATOR, sessionVersion: 0 } as never);
    jest.spyOn(prisma.creator, 'findFirst').mockResolvedValue(null as never);

    const app = CreateApp();
    const token = SignTestSession('creator-limit-test', Role.CREATOR);
    const statuses: number[] = [];

    for (let i = 0; i <= ACCOUNT_RATE_LIMITS.SCRAPER_MAX_REQUESTS; i++) {
      const response = await request(app)
        .post('/social-accounts/tiktok/verify')
        .set('Authorization', `Bearer ${token}`)
        .send({ username: 'dummy_handle' });
      statuses.push(response.status);
    }

    const lastResponse = await request(app)
      .post('/campaigns/camp-1/submission/submit')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(statuses.slice(0, ACCOUNT_RATE_LIMITS.SCRAPER_MAX_REQUESTS)).not.toContain(429);
    expect(statuses[ACCOUNT_RATE_LIMITS.SCRAPER_MAX_REQUESTS]).toBe(429);
    // Final submit shares the same scraper bucket.
    expect(lastResponse.status).toBe(429);
    expect(lastResponse.body.message).toBe(RATE_LIMIT_MESSAGES.TOO_MANY_REQUESTS);
  });

  it('returns 429 once one brand exceeds the upload limit', async () => {
    jest
      .spyOn(prisma.account, 'findFirst')
      .mockResolvedValue({ role: Role.BRAND, sessionVersion: 0 } as never);
    jest.spyOn(prisma.brand, 'findFirst').mockResolvedValue(null as never);

    const app = CreateApp();
    const token = SignTestSession('brand-limit-test', Role.BRAND);
    const statuses: number[] = [];

    for (let i = 0; i <= ACCOUNT_RATE_LIMITS.UPLOAD_MAX_REQUESTS; i++) {
      const response = await request(app)
        .post('/brand/profile/logo')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'image/png')
        .send(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
      statuses.push(response.status);
    }

    expect(statuses.slice(0, ACCOUNT_RATE_LIMITS.UPLOAD_MAX_REQUESTS)).not.toContain(429);
    expect(statuses[ACCOUNT_RATE_LIMITS.UPLOAD_MAX_REQUESTS]).toBe(429);
  });
});

describe('Failed login limiter per email', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = TEST_JWT_SECRET;
    process.env.NODE_ENV = 'test';
    jest.restoreAllMocks();
  });

  /**
   * Sends a login request from a given client address.
   *
   * @param app - Express app.
   * @param email - Submitted email.
   * @param ip - Client address seen by the server.
   * @returns HTTP status.
   */
  async function SendLogin(app: ReturnType<typeof CreateApp>, email: string, ip: string): Promise<number> {
    const response = await request(app)
      .post('/auth/login')
      .set('X-Forwarded-For', ip)
      .send({ email, password: 'Rahasia123!' });
    return response.status;
  }

  it('blocks one email across many IPs without blocking other emails', async () => {
    jest.spyOn(prisma.account, 'findFirst').mockResolvedValue(null as never);
    const app = CreateApp();
    const statuses: number[] = [];

    for (let i = 0; i < LOGIN_EMAIL_RATE_LIMIT.MAX_FAILED_ATTEMPTS; i++) {
      const status = await SendLogin(app, 'korban@klipday.com', `10.0.0.${i + 1}`);
      statuses.push(status);
    }
    const blockedStatus = await SendLogin(app, ' KORBAN@klipday.com ', '10.0.1.1');
    const otherEmailStatus = await SendLogin(app, 'lain@klipday.com', '10.0.1.2');

    expect(new Set(statuses)).toEqual(new Set([401]));
    expect(blockedStatus).toBe(429);
    expect(otherEmailStatus).toBe(401);
  });

  it('does not count successful logins', async () => {
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);
    jest.spyOn(prisma.account, 'findFirst').mockResolvedValue({
      id: 'acc-1',
      email: 'rajin@klipday.com',
      passwordHash: 'hash',
      role: Role.CREATOR,
      isEmailVerified: true,
      sessionVersion: 0,
    } as never);
    const app = CreateApp();
    const statuses: number[] = [];

    for (let i = 0; i <= LOGIN_EMAIL_RATE_LIMIT.MAX_FAILED_ATTEMPTS; i++) {
      const status = await SendLogin(app, 'rajin@klipday.com', `10.0.2.${i + 1}`);
      statuses.push(status);
    }

    expect(new Set(statuses)).toEqual(new Set([200]));
  });
});
