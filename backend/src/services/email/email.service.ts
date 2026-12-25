import { Resend } from 'resend';
import {
  BuildPasswordResetEmailHtml,
  BuildPasswordResetEmailText,
  BuildVerificationOtpEmailHtml,
  BuildVerificationOtpEmailText,
} from './email.templates.js';
import type {
  EmailSendResult,
  PasswordResetEmailTemplateParams,
  SendEmailOptions,
  VerificationEmailTemplateParams,
} from './email.types.js';

let cachedResendClient: Resend | null = null;

/**
 * Returns a cached Resend SDK client instance, initializing it lazily from `RESEND_API_KEY`.
 *
 * @returns Configured Resend client instance.
 */
function GetResendClient(): Resend {
  if (cachedResendClient) {
    return cachedResendClient;
  }

  const apiKey = process.env.RESEND_API_KEY ?? '';
  cachedResendClient = new Resend(apiKey);
  return cachedResendClient;
}

/**
 * Resolves the active email provider based on environment variables.
 * Never falls back to `'console'` when `NODE_ENV === 'production'` to avoid silent delivery failures.
 *
 * @returns One of `'resend'`, `'console'`, or `'unconfigured'`.
 */
function ResolveActiveEmailProvider(): 'resend' | 'console' | 'unconfigured' {
  if (process.env.NODE_ENV === 'test') {
    return 'console';
  }

  if (process.env.RESEND_API_KEY) {
    return 'resend';
  }

  if (process.env.NODE_ENV === 'production') {
    return 'unconfigured';
  }

  return 'console';
}

/**
 * Sends a transactional email using the resolved provider (Resend, or a no-op stub outside production).
 *
 * @param options - Recipient address, subject line, HTML body, and optional plain-text body.
 * @returns Result object containing success flag and message ID or error details.
 */
export async function SendEmail(options: SendEmailOptions): Promise<EmailSendResult> {
  const provider = ResolveActiveEmailProvider();

  const from = process.env.EMAIL_FROM ?? 'Klipday <no-reply@klipday.com>';

  if (provider === 'unconfigured') {
    return {
      success: false,
      error: 'Email provider is not configured for production.',
    };
  }

  if (provider === 'console') {
    return {
      success: true,
      messageId: `mock-console-${Date.now()}`,
    };
  }

  try {
    const resend = GetResendClient();

    const response = await resend.emails.send({
      from,
      to: [options.to],
      subject: options.subject,
      html: options.html,
      text: options.text,
    });

    if (response.error) {
      return {
        success: false,
        error: response.error.message,
      };
    }

    return {
      success: true,
      messageId: response.data?.id,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Resend error';

    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Sends a 6-digit OTP verification email to the user.
 *
 * @param to - Recipient email address.
 * @param params - OTP code and optional instant verification URL.
 * @returns Result of email dispatch.
 */
export async function SendVerificationOtpEmail(
  to: string,
  params: VerificationEmailTemplateParams,
): Promise<EmailSendResult> {
  const subject = 'Kode Verifikasi Akun Klipday Anda';

  const html = BuildVerificationOtpEmailHtml(params);

  const text = BuildVerificationOtpEmailText(params);

  const result = await SendEmail({
    to,
    subject,
    html,
    text,
  });

  return result;
}

/**
 * Sends a password reset email containing a secure 1-hour reset link.
 *
 * @param to - Recipient email address.
 * @param params - Reset URL containing the secret token.
 * @returns Result of email dispatch.
 */
export async function SendPasswordResetEmail(
  to: string,
  params: PasswordResetEmailTemplateParams,
): Promise<EmailSendResult> {
  const subject = 'Atur Ulang Kata Sandi Akun Klipday';
  const html = BuildPasswordResetEmailHtml(params);
  const text = BuildPasswordResetEmailText(params);

  const result = await SendEmail({
    to,
    subject,
    html,
    text,
  });

  return result;
}
