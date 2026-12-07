import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Parses a `YYYY-MM-DD` date string (or the date part of an ISO timestamp) into a local Date at midnight.
 * `new Date('YYYY-MM-DD')` is read as UTC and can land on the previous day in UTC-negative zones,
 * so the parts are read by hand.
 *
 * @param value - Date string starting with `YYYY-MM-DD`.
 * @returns Local Date, or undefined when the value is empty or invalid.
 */
export function ParseDateInputValue(value?: string | null): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value?.trim() ?? '');
  if (!match) {
    return undefined;
  }

  const parsedDate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const isValidDate = !Number.isNaN(parsedDate.getTime());
  return isValidDate ? parsedDate : undefined;
}

/**
 * Formats a local Date into a `YYYY-MM-DD` string.
 *
 * @param date - Local Date to format.
 * @returns Date string in `YYYY-MM-DD` form.
 */
export function FormatDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const formatted = `${year}-${month}-${day}`;
  return formatted;
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Validates and sanitizes a URL string to ensure it uses safe HTTP or HTTPS protocols.
 * Neutralizes dangerous pseudo-schemes such as `javascript:`, `data:`, or `vbscript:` to prevent DOM XSS.
 *
 * @param url - Untrusted URL string to test.
 * @returns The trimmed sanitized URL string if valid, or null if dangerous, empty, or non-HTTP.
 */
export function SanitizeHttpUrl(url?: string | null): string | null {
  if (!url) {
    return null;
  }

  const trimmedUrl = url.trim();
  const isHttpOrHttps = /^https?:\/\//i.test(trimmedUrl);
  if (!isHttpOrHttps) {
    return null;
  }

  return trimmedUrl;
}

/**
 * Normalizes a raw phone number input into standard Indonesian international format starting with 62.
 * Strips whitespace, hyphens, parentheses, and leading '+'. Converts leading '08' or '8' to '628'.
 *
 * @param input - The raw phone number string from user input or storage.
 * @returns Cleaned phone string starting with 62, or empty string if empty/null.
 */
export function NormalizePhoneNumberTo62(input?: string | null): string {
  if (!input || !input.trim()) {
    return '';
  }

  let cleaned = input.trim().replace(/[\s-()]/g, '');

  if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  }

  if (cleaned.startsWith('08')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }

  return cleaned;
}
