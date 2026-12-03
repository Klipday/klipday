import { z } from 'zod';

/**
 * Builds a Zod string schema enforcing a valid WHATWG URL restricted to HTTP/HTTPS protocols.
 * Blocks XSS pseudo-schemes such as `javascript:`, `data:`, `vbscript:`, and `file:`.
 *
 * @param invalidUrlMessage - Validation message returned when URL format or protocol is invalid.
 * @param requiredMessage - Validation message returned when the field is missing or not a string.
 * @returns Trimmed Zod URL schema permitting only `http://` and `https://`.
 */
export function CreateHttpUrlSchema(invalidUrlMessage: string, requiredMessage = invalidUrlMessage) {
  return z
    .string({ error: requiredMessage })
    .trim()
    .pipe(z.url({ protocol: /^https?$/, error: invalidUrlMessage }));
}
