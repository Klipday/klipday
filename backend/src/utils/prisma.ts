import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ConnectionOptions } from 'node:tls';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

// pg merges libpq SSL params parsed from the URL over the explicit `ssl` option,
// so they must be stripped or a `sslmode=require` in DATABASE_URL would silently replace the CA config.
const URL_SSL_PARAMS = ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'uselibpqcompat'] as const;

// Railway private networking runs over an encrypted WireGuard mesh that is unreachable from the
// internet, and Railway Postgres serves no TLS on it, so only these hosts may connect without TLS.
const PRIVATE_NETWORK_HOST_SUFFIX = '.railway.internal';

const DATABASE_SSL_MESSAGES = {
  MISSING_CA_IN_PRODUCTION:
    'DATABASE_CA_CERT_PATH wajib diisi di production untuk database di luar Railway private network.',
  CA_NOT_READABLE: 'Sertifikat CA database tidak dapat dibaca dari DATABASE_CA_CERT_PATH',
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
 * Removes libpq SSL query parameters from a Postgres connection string so they cannot
 * override the explicit TLS configuration passed to the driver.
 *
 * @param connectionString - Raw Postgres connection URL.
 * @returns The connection URL without SSL query parameters, or the input unchanged if it is not a valid URL.
 */
function StripUrlSslParams(connectionString: string): string {
  if (!URL.canParse(connectionString)) {
    return connectionString;
  }

  const parsedUrl = new URL(connectionString);
  for (const param of URL_SSL_PARAMS) {
    parsedUrl.searchParams.delete(param);
  }

  const cleanedUrl = parsedUrl.toString();
  return cleanedUrl;
}

/**
 * Builds a verify-full TLS configuration from the CA certificate referenced by
 * `DATABASE_CA_CERT_PATH` (absolute, or relative to the process working directory).
 *
 * @param connectionString - Raw Postgres connection URL, used to detect Railway private network hosts.
 * @returns TLS options pinning the CA, or `undefined` for Railway private network hosts and for
 *   non-production runs without a CA path.
 * @throws Error when the CA path is missing in production for a public host or the certificate file cannot be read.
 */
function BuildDatabaseSslConfig(connectionString: string): ConnectionOptions | undefined {
  const isPrivateNetworkHost = IsPrivateNetworkHost(connectionString);
  if (isPrivateNetworkHost) {
    return undefined;
  }

  const caCertPath = process.env.DATABASE_CA_CERT_PATH?.trim();

  if (!caCertPath) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(DATABASE_SSL_MESSAGES.MISSING_CA_IN_PRODUCTION);
    }
    return undefined;
  }

  const resolvedPath = resolve(process.cwd(), caCertPath);

  try {
    const caCertificate = readFileSync(resolvedPath, 'utf8');
    const sslConfig: ConnectionOptions = { ca: caCertificate, rejectUnauthorized: true };
    return sslConfig;
  } catch (error) {
    throw new Error(`${DATABASE_SSL_MESSAGES.CA_NOT_READABLE}: ${resolvedPath}`, { cause: error });
  }
}

const rawConnectionString = process.env.DATABASE_URL ?? '';
const sslConfig = BuildDatabaseSslConfig(rawConnectionString);
const connectionString = sslConfig ? StripUrlSslParams(rawConnectionString) : rawConnectionString;

// Runtime queries use DATABASE_URL; migrations use DIRECT_URL via prisma.config.ts.
const poolConfig = sslConfig ? { connectionString, ssl: sslConfig } : { connectionString };
const adapter = new PrismaPg(poolConfig);

/**
 * Shared Prisma client instance backed by the PostgreSQL driver adapter.
 * Import this instead of constructing new `PrismaClient` instances.
 */
export const prisma = new PrismaClient({ adapter });
