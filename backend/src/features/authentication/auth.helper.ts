import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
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
  AUTH_SALT_ROUNDS,
  AUTH_TOKEN_EXPIRES_IN,
  EMAIL_VERIFICATION_CODE_LENGTH,
  EMAIL_VERIFICATION_EXPIRY_MS,
  LEGAL_DOCUMENT_VERSIONS,
  PASSWORD_RESET_EXPIRY_MS,
} from './auth.constants.js';
import type { SessionTokenAccount } from './auth.types.js';

export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}

export function BuildInitialWalletCreateData(): Prisma.WalletCreateNestedOneWithoutAccountInput {
  const walletData: Prisma.WalletCreateNestedOneWithoutAccountInput = {
    create: {
      balance: new Prisma.Decimal(0),
      status: Status.ACTIVE,
    },
  };

  return walletData;
}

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

export function GenerateNumericOtp(length: number = EMAIL_VERIFICATION_CODE_LENGTH): string {
  const max = 10 ** length;
  const num = crypto.randomInt(0, max);
  const otp = num.toString().padStart(length, '0');
  return otp;
}

export function GenerateSecureHexToken(bytes: number = 32): string {
  const token = crypto.randomBytes(bytes).toString('hex');
  return token;
}

export function HashTokenOrCode(raw: string): string {
  const hash = crypto.createHash('sha256').update(raw.trim()).digest('hex');
  return hash;
}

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

export async function CreateAndSendPasswordResetToken(
  accountId: string,
  email: string,
): Promise<string> {
  const now = new Date();
  
  const expiresAt = new Date(now.getTime() + PASSWORD_RESET_EXPIRY_MS);

  const rawToken = GenerateSecureHexToken();

  const tokenHash = HashTokenOrCode(rawToken);

  await prisma.passwordResetToken.updateMany({
    where: {
      accountId,
      usedAt: null,
    },
    data: {
      usedAt: now,
    },
  });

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
    await prisma.passwordResetToken.delete({
      where: { id: createdToken.id },
    });

    const errorMessage = emailResult.error ?? AUTH_MESSAGES.EMAIL_DELIVERY_FAILED;
    throw new EmailDeliveryError(errorMessage);
  }

  return rawToken;
}

const UNKNOWN_ACCOUNT_PASSWORD_HASH = bcrypt.hashSync(
  crypto.randomBytes(32).toString('hex'),
  AUTH_SALT_ROUNDS,
);

export async function VerifyPasswordInConstantTime(
  password: string,
  passwordHash: string | undefined,
): Promise<boolean> {
  const hashToCompare = passwordHash ?? UNKNOWN_ACCOUNT_PASSWORD_HASH;

  const isMatch = await bcrypt.compare(password, hashToCompare);

  return passwordHash !== undefined && isMatch;
}

export function SignSessionToken(account: SessionTokenAccount, jwtSecret: string): string {
  const tokenPayload = { sub: account.id, role: account.role, sv: account.sessionVersion };

  const token = jwt.sign(tokenPayload, jwtSecret, {
    expiresIn: AUTH_TOKEN_EXPIRES_IN,
    algorithm: AUTH_JWT_ALGORITHM,
  });
  
  return token;
}
