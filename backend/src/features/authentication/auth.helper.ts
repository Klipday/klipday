import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Prisma } from '../../generated/prisma/client.js';
import { LegalDocument, Status } from '../../generated/prisma/enums.js';
import {
  BuildPasswordResetEmailHtml,
  BuildPasswordResetEmailText,
  BuildVerificationOtpEmailHtml,
  BuildVerificationOtpEmailText,
  SendPasswordResetEmail,
  SendVerificationOtpEmail,
} from '../../services/email/index.js';

export {
  BuildPasswordResetEmailHtml,
  BuildPasswordResetEmailText,
  BuildVerificationOtpEmailHtml,
  BuildVerificationOtpEmailText,
};
import { prisma } from '../../utils/prisma.js';
import {
  AUTH_JWT_ALGORITHM,
  AUTH_MESSAGES,
  AUTH_TOKEN_EXPIRES_IN,
  EMAIL_VERIFICATION_CODE_LENGTH,
  EMAIL_VERIFICATION_EXPIRY_MS,
  LEGAL_DOCUMENT_VERSIONS,
  PASSWORD_RESET_EXPIRY_MS,
} from './auth.constants.js';
import type { SessionTokenAccount } from './auth.types.js';

/**
 * Error thrown when an outbound authentication email cannot be accepted for delivery.
 */
export class EmailDeliveryError extends Error {
  /**
   * Creates an EmailDeliveryError instance.
   *
   * @param message - Human-readable or provider-supplied delivery failure reason.
   */
  constructor(message: string) {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}

/**
 * Builds the nested create payload for a new account's empty wallet.
 * Registration only accepts brands and creators, and both get a wallet.
 *
 * @returns Nested wallet create payload.
 */
export function BuildInitialWalletCreateData(): Prisma.WalletCreateNestedOneWithoutAccountInput {
  const walletData: Prisma.WalletCreateNestedOneWithoutAccountInput = {
    create: {
      balance: new Prisma.Decimal(0),
      status: Status.ACTIVE,
    },
  };

  return walletData;
}

/**
 * Builds the nested create payload recording that a new account agreed to the current
 * Terms and Privacy Policy.
 *
 * @param ipAddress - Client IP the agreement was sent from, when known.
 * @param userAgent - User-Agent header of the request, when sent.
 * @returns Nested legal acceptance create payload.
 */
export function BuildLegalAcceptanceCreateData(
  ipAddress: string | undefined,
  userAgent: string | undefined,
): Prisma.LegalAcceptanceCreateNestedManyWithoutAccountInput {
  const legalAcceptanceData: Prisma.LegalAcceptanceCreateNestedManyWithoutAccountInput = {
    create: [
      {
        document: LegalDocument.TERMS,
        version: LEGAL_DOCUMENT_VERSIONS.TERMS,
        ipAddress,
        userAgent,
      },
      {
        document: LegalDocument.PRIVACY,
        version: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
        ipAddress,
        userAgent,
      },
    ],
  };

  return legalAcceptanceData;
}

/**
 * Generates a cryptographically random numeric OTP string of specified length (default 6 digits).
 *
 * @param length - Number of digits (default 6).
 * @returns Zero-padded numeric string.
 */
export function GenerateNumericOtp(length: number = EMAIL_VERIFICATION_CODE_LENGTH): string {
  const max = 10 ** length;
  const num = crypto.randomInt(0, max);
  const otp = num.toString().padStart(length, '0');
  return otp;
}

/**
 * Generates a cryptographically secure random hexadecimal token string.
 *
 * @param bytes - Byte length before hex encoding (default 32).
 * @returns Hex-encoded random string.
 */
export function GenerateSecureHexToken(bytes: number = 32): string {
  const token = crypto.randomBytes(bytes).toString('hex');
  return token;
}

/**
 * Computes a deterministic SHA-256 digest of a raw token or OTP code.
 * Ensures raw secrets are never persisted in the database.
 *
 * @param raw - Plain-text secret token or code.
 * @returns 64-character lowercase hexadecimal hash.
 */
export function HashTokenOrCode(raw: string): string {
  const hash = crypto.createHash('sha256').update(raw.trim()).digest('hex');
  return hash;
}

/**
 * Resolves the public frontend client base URL for email action links.
 *
 * @returns Resolved origin URL string without trailing slash.
 */
function ResolveClientBaseUrl(): string {
  const configuredAppUrl = process.env.APP_URL?.trim();
  const configuredOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';

  const primaryOrigin =
    configuredAppUrl ||
    configuredOrigin.split(',')[0]?.trim() ||
    'http://localhost:5173';

  const sanitized = primaryOrigin.replace(/\/+$/, '');

  return sanitized;
}

/**
 * Invalidates prior active verification codes for an account, persists a new 6-digit OTP,
 * and sends the verification email.
 *
 * @param accountId - Primary key of the account.
 * @param email - Target email address.
 * @returns The raw 6-digit OTP code sent.
 * @throws {EmailDeliveryError} When the email provider fails to accept the message.
 */
export async function CreateAndSendVerificationOtp(
  accountId: string,
  email: string,
): Promise<string> {
  const now = new Date();

  const expiresAt = new Date(now.getTime() + EMAIL_VERIFICATION_EXPIRY_MS);

  const rawOtp = GenerateNumericOtp();

  const codeHash = HashTokenOrCode(rawOtp);

  await prisma.emailVerificationCode.updateMany({
    where: {
      accountId,
      usedAt: null,
    },
    data: {
      usedAt: now,
    },
  });

  const createdCode = await prisma.emailVerificationCode.create({
    data: {
      accountId,
      codeHash,
      expiresAt,
    },
  });

  const baseUrl = ResolveClientBaseUrl();

  const verificationUrl = `${baseUrl}/verify-email?email=${encodeURIComponent(email)}&code=${rawOtp}`;

  const emailResult = await SendVerificationOtpEmail(email, {
    otpCode: rawOtp,
    verificationUrl,
  });

  if (!emailResult.success) {
    await prisma.emailVerificationCode.delete({ where: { id: createdCode.id } });

    const errorMessage = emailResult.error ?? AUTH_MESSAGES.EMAIL_DELIVERY_FAILED;
    throw new EmailDeliveryError(errorMessage);
  }

  return rawOtp;
}

/**
 * Invalidates prior active password reset tokens for an account, persists a new 1-hour token,
 * and sends the password reset email.
 *
 * @param accountId - Primary key of the account.
 * @param email - Target email address.
 * @returns The raw secret hex token sent.
 * @throws {EmailDeliveryError} When the email provider fails to accept the message.
 */
export async function CreateAndSendPasswordResetToken(
  accountId: string,
  email: string,
): Promise<string> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_EXPIRY_MS);
  const rawToken = GenerateSecureHexToken();
  const tokenHash = HashTokenOrCode(rawToken);

  // Invalidate any existing unused reset tokens for this account
  await prisma.passwordResetToken.updateMany({
    where: {
      accountId,
      usedAt: null,
    },
    data: {
      usedAt: now,
    },
  });

  // Persist fresh reset token record
  const createdToken = await prisma.passwordResetToken.create({
    data: {
      accountId,
      tokenHash,
      expiresAt,
    },
  });

  const baseUrl = ResolveClientBaseUrl();
  const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

  const emailResult = await SendPasswordResetEmail(email, {
    resetUrl,
  });

  if (!emailResult.success) {
    // Best-effort rollback so failed delivery does not lock the user out of requesting again
    try {
      if (createdToken?.id) {
        await prisma.passwordResetToken.delete({
          where: { id: createdToken.id },
        });
      }
    } catch {
      // The delivery error thrown below matters more than a failed cleanup
    }

    const errorMessage = emailResult.error ?? AUTH_MESSAGES.EMAIL_DELIVERY_FAILED;
    throw new EmailDeliveryError(errorMessage);
  }

  return rawToken;
}

/**
 * Signs a session token bound to the account's current session version, so a later password
 * change or logout (which increments the version) revokes it.
 *
 * @param account - Account id, role and current session version.
 * @param jwtSecret - Secret used to sign session tokens.
 * @returns Signed session token.
 */
export function SignSessionToken(account: SessionTokenAccount, jwtSecret: string): string {
  const tokenPayload = { sub: account.id, role: account.role, sv: account.sessionVersion };
  const token = jwt.sign(tokenPayload, jwtSecret, {
    expiresIn: AUTH_TOKEN_EXPIRES_IN,
    algorithm: AUTH_JWT_ALGORITHM,
  });
  return token;
}
