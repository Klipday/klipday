import type { AuthRole } from '../types';

const AUTH_ROUTE_PREFIXES = [
  '/signin',
  '/login',
  '/signup',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
] as const;

/**
 * Resolves the primary dashboard route URL according to the account's authenticated role.
 * Maps CREATOR -> /creator-dashboard, ADMIN -> /admin-dashboard, and BRAND -> /brand-dashboard.
 *
 * @param role - The authenticated account role ('CREATOR', 'ADMIN', 'BRAND', or undefined/null).
 * @returns The destination dashboard path.
 */
export function GetDashboardRouteByRole(role?: AuthRole | string | null): string {
  if (role === 'CREATOR') {
    const creatorPath = '/creator-dashboard';
    return creatorPath;
  }

  if (role === 'ADMIN') {
    const adminPath = '/admin-dashboard';
    return adminPath;
  }

  if (role === 'BRAND') {
    const brandPath = '/brand-dashboard';
    return brandPath;
  }

  const fallbackPath = '/dashboard';
  return fallbackPath;
}

const ADMIN_ONLY_PREFIXES = [
  '/admin-dashboard',
  '/admin-profile',
  '/dashboard/admin-campaigns',
  '/dashboard/admin-top-ups',
  '/dashboard/settlements',
  '/dashboard/withdrawals',
  '/dashboard/kyc',
] as const;

const CREATOR_ONLY_PREFIXES = [
  '/creator-dashboard',
  '/creator-submissions',
  '/creator-profile',
  '/creator-campaigns',
  '/creator-wallet',
  '/dashboard/submissions',
  '/dashboard/campaigns',
  '/dashboard/wallet',
] as const;

const BRAND_ONLY_PREFIXES = [
  '/brand-dashboard',
  '/brand-campaigns',
  '/brand-campaign',
  '/brand-wallet',
  '/brand-profile',
  '/profile',
  '/dashboard/profile',
] as const;

/**
 * Checks whether a normalized internal path matches one of the given route prefixes.
 *
 * @param pathOnly - Route pathname without query string or hash.
 * @param prefixes - List of route prefixes to check.
 * @returns True if the path matches or is nested under any prefix.
 */
function MatchesRoutePrefix(pathOnly: string, prefixes: readonly string[]): boolean {
  const isMatch = prefixes.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`),
  );
  return isMatch;
}

/**
 * Verifies that a target internal path is permitted for the authenticated account role,
 * preventing cross-role redirects (e.g. an ADMIN landing on `/creator-dashboard`).
 *
 * @param pathOnly - Route pathname without query string or hash.
 * @param role - Authenticated account role.
 * @returns True when the role is allowed to land on the path.
 */
export function IsRedirectPathAllowedForRole(
  pathOnly: string,
  role?: AuthRole | string | null,
): boolean {
  if (!role) {
    return true;
  }

  if (MatchesRoutePrefix(pathOnly, ADMIN_ONLY_PREFIXES)) {
    return role === 'ADMIN';
  }

  if (MatchesRoutePrefix(pathOnly, CREATOR_ONLY_PREFIXES)) {
    return role === 'CREATOR';
  }

  if (MatchesRoutePrefix(pathOnly, BRAND_ONLY_PREFIXES)) {
    return role === 'BRAND';
  }

  return true;
}

/**
 * Validates and normalizes an internal post-login redirect target from query params
 * or router location state. Rejects external URLs, protocol-relative paths, control characters,
 * authentication pages, and routes restricted to other roles.
 *
 * @param candidate - Redirect string or React Router location object.
 * @param role - Optional authenticated role to enforce role-scoped redirect targets.
 * @returns A safe internal relative path, or null if invalid or disallowed.
 */
export function ResolveSafeRedirectPath(
  candidate: unknown,
  role?: AuthRole | string | null,
): string | null {
  let rawPath = '';

  if (typeof candidate === 'string') {
    rawPath = candidate.trim();
  } else if (
    candidate &&
    typeof candidate === 'object' &&
    'pathname' in candidate &&
    typeof (candidate as { pathname?: unknown }).pathname === 'string'
  ) {
    const locationObj = candidate as {
      pathname: string;
      search?: string;
      hash?: string;
    };
    const search = typeof locationObj.search === 'string' ? locationObj.search : '';
    const hash = typeof locationObj.hash === 'string' ? locationObj.hash : '';
    rawPath = `${locationObj.pathname}${search}${hash}`.trim();
  }

  if (!rawPath) {
    return null;
  }

  if (
    !rawPath.startsWith('/') ||
    rawPath.startsWith('//') ||
    rawPath.startsWith('/\\') ||
    rawPath.includes('://') ||
    /[\r\n]/.test(rawPath)
  ) {
    return null;
  }

  const [pathOnly] = rawPath.split(/[?#]/);
  const isAuthRoute = MatchesRoutePrefix(pathOnly, AUTH_ROUTE_PREFIXES);

  if (isAuthRoute) {
    return null;
  }

  if (!IsRedirectPathAllowedForRole(pathOnly, role)) {
    return null;
  }

  return rawPath;
}
