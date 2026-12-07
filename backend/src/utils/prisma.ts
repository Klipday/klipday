import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

// Railway private networking runs over an encrypted WireGuard mesh that is unreachable from the
// internet, and Railway Postgres serves no TLS on it. Production therefore only accepts these hosts,
// so the database is never reached over a public network without encryption.
const PRIVATE_NETWORK_HOST_SUFFIX = '.railway.internal';

const DATABASE_CONNECTION_MESSAGES = {
  PUBLIC_HOST_IN_PRODUCTION:
    'DATABASE_URL di production wajib memakai host Railway private network (*.railway.internal).',
} as const;

/**
 * Checks whether a Postgres connection string points at a host on Railway's private network.
 *
 * @param connectionString - Raw Postgres connection URL.
 * @returns True when the URL host ends with `.railway.internal`, otherwise false.
 */
function IsPrivateNetworkHost(connectionString: string): boolean {
  if (!URL.canParse(connectionString)) {
    return false;
  }

  const hostname = new URL(connectionString).hostname.toLowerCase();
  const isPrivateHost = hostname.endsWith(PRIVATE_NETWORK_HOST_SUFFIX);
  return isPrivateHost;
}

/**
 * Reads `DATABASE_URL` and, in production, ensures it targets Railway's private network.
 *
 * @returns The Postgres connection string to use for the runtime Prisma client.
 * @throws Error when running in production against a host outside Railway's private network.
 */
function ResolveDatabaseUrl(): string {
  const connectionString = process.env.DATABASE_URL ?? '';

  if (process.env.NODE_ENV !== 'production') {
    return connectionString;
  }

  const isPrivateNetworkHost = IsPrivateNetworkHost(connectionString);
  if (!isPrivateNetworkHost) {
    throw new Error(DATABASE_CONNECTION_MESSAGES.PUBLIC_HOST_IN_PRODUCTION);
  }

  return connectionString;
}

const connectionString = ResolveDatabaseUrl();
const poolConfig = { connectionString };
const adapter = new PrismaPg(poolConfig);

/**
 * Shared Prisma client instance backed by the PostgreSQL driver adapter.
 * Import this instead of constructing new `PrismaClient` instances.
 */
export const prisma = new PrismaClient({ adapter });
