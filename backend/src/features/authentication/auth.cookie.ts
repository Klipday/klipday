import type { CookieOptions } from 'express';
import { AUTH_COOKIE_MAX_AGE_MS } from './auth.constants.js';

export function IsCookieSecure(): boolean {
  if (process.env.COOKIE_SECURE !== undefined) {
    return process.env.COOKIE_SECURE === 'true';
  }

  const secure = process.env.NODE_ENV === 'production';

  return secure;
}

export function ResolveCookieSameSite(): 'lax' | 'strict' | 'none' {
  const secure = IsCookieSecure();

  if (process.env.COOKIE_SAME_SITE) {
    const configured = process.env.COOKIE_SAME_SITE.toLowerCase();
    if (configured === 'none') {
      return secure ? 'none' : 'lax';
    }
    if (configured === 'lax' || configured === 'strict') {
      return configured;
    }
  }

  const sameSite = secure ? 'none' : 'lax';

  return sameSite;
}

export function GetAuthCookieOptions(): CookieOptions {
  const secure = IsCookieSecure();
  const sameSite = ResolveCookieSameSite();
  const configuredDomain = process.env.COOKIE_DOMAIN?.trim();

  const options: CookieOptions = {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    maxAge: AUTH_COOKIE_MAX_AGE_MS,
    ...(configuredDomain ? { domain: configuredDomain } : {}),
  };

  return options;
}

export function GetAuthClearCookieOptions(): CookieOptions {
  const secure = IsCookieSecure();
  const sameSite = ResolveCookieSameSite();
  const configuredDomain = process.env.COOKIE_DOMAIN?.trim();

  const options: CookieOptions = {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    ...(configuredDomain ? { domain: configuredDomain } : {}),
  };

  return options;
}
