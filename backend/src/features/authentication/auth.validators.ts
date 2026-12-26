import { AUTH_MESSAGES } from './auth.constants.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.schemas.js';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  ResendVerificationInput,
  VerifyEmailInput,
} from './auth.types.js';

export function ValidateRegisterBody(body: unknown): RegisterInput | string {
  const result = registerSchema.safeParse(body);

  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const message = firstIssue?.message;

    if (!message || message.startsWith('Invalid discriminator') || message.startsWith('Invalid input')) {
      return AUTH_MESSAGES.INVALID_REQUEST;
    }

    return message;
  }

  return result.data;
}

export function ValidateLoginBody(body: unknown): LoginInput | string {
  const result = loginSchema.safeParse(body);

  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const message = firstIssue?.message;

    if (!message || message.startsWith('Invalid input')) {
      return AUTH_MESSAGES.EMAIL_OR_PASSWORD_REQUIRED;
    }

    return message;
  }

  return result.data;
}

export function ValidateVerifyEmailBody(body: unknown): VerifyEmailInput | string {
  const result = verifyEmailSchema.safeParse(body);

  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const message = firstIssue?.message ?? AUTH_MESSAGES.INVALID_REQUEST;
    return message;
  }

  return result.data;
}

export function ValidateResendVerificationBody(body: unknown): ResendVerificationInput | string {
  const result = resendVerificationSchema.safeParse(body);

  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const message = firstIssue?.message ?? AUTH_MESSAGES.INVALID_REQUEST;
    return message;
  }

  return result.data;
}

export function ValidateForgotPasswordBody(body: unknown): ForgotPasswordInput | string {
  const result = forgotPasswordSchema.safeParse(body);

  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const message = firstIssue?.message ?? AUTH_MESSAGES.INVALID_REQUEST;
    return message;
  }

  return result.data;
}

export function ValidateResetPasswordBody(body: unknown): ResetPasswordInput | string {
  const result = resetPasswordSchema.safeParse(body);

  if (!result.success) {
    const firstIssue = result.error.issues[0];
    const message = firstIssue?.message ?? AUTH_MESSAGES.INVALID_REQUEST;
    return message;
  }

  return result.data;
}
