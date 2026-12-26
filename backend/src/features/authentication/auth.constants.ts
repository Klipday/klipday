import { LegalDocument } from '../../generated/prisma/enums.js';

export const AUTH_SALT_ROUNDS = 10;
export const AUTH_TOKEN_EXPIRES_IN = '1d';
export const AUTH_JWT_ALGORITHM = 'HS256' as const;
export const AUTH_COOKIE_NAME = 'token';
export const AUTH_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const MIN_PASSWORD_LENGTH = 8;

export const EMAIL_VERIFICATION_CODE_LENGTH = 6;
export const EMAIL_VERIFICATION_EXPIRY_MS = 15 * 60 * 1000;
export const EMAIL_VERIFICATION_MAX_ATTEMPTS = 5;
export const PASSWORD_RESET_EXPIRY_MS = 60 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 60 * 1000;

export const LEGAL_DOCUMENT_VERSIONS: Record<LegalDocument, string> = {
  [LegalDocument.TERMS]: '2026-12-20',
  [LegalDocument.PRIVACY]: '2026-12-25',
};

export const INDONESIAN_PHONE_REGEX = /^628[1-9][0-9]{7,11}$/;

export const SIX_DIGIT_OTP_REGEX = /^[0-9]{6}$/;

export const AUTH_ERROR_CODES = {
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  RESEND_COOLDOWN_ACTIVE: 'RESEND_COOLDOWN_ACTIVE',
  EMAIL_DELIVERY_FAILED: 'EMAIL_DELIVERY_FAILED',
  CSRF_FORBIDDEN: 'CSRF_FORBIDDEN',
  INVALID_OR_EXPIRED_CODE: 'INVALID_OR_EXPIRED_CODE',
  INVALID_OR_EXPIRED_RESET_TOKEN: 'INVALID_OR_EXPIRED_RESET_TOKEN',
} as const;

export const AUTH_MESSAGES = {
  REGISTER_SUCCESS: 'Pendaftaran berhasil. Silakan masukkan kode verifikasi yang dikirim ke email Anda.',
  REGISTER_SUCCESS_OTP_NOT_SENT:
    'Akun berhasil dibuat, tapi kode verifikasi gagal terkirim. Silakan kirim ulang kode.',
  LOGIN_SUCCESS: 'Login successful.',
  LOGOUT_SUCCESS: 'Logout successful.',
  ACCOUNT_LOADED: 'Account loaded successfully.',

  INVALID_CREDENTIALS: 'Invalid email or password.',
  EMAIL_ALREADY_EXISTS: 'Email is already registered.',
  ACCOUNT_NOT_FOUND: 'Account not found.',
  AUTH_REQUIRED: 'Authentication required.',
  CONFIG_MISSING: 'Authentication configuration is missing.',
  SESSION_EXPIRED: 'Session has expired or is invalid.',
  EMAIL_VERIFICATION_REQUIRED: 'Email Anda belum diverifikasi. Silakan masukkan kode verifikasi.',
  EMAIL_DELIVERY_FAILED: 'Gagal mengirim email verifikasi. Silakan coba beberapa saat lagi.',
  CSRF_FORBIDDEN: 'Permintaan ditolak karena origin tidak valid.',

  INVALID_OR_EXPIRED_CODE:
    'Kode verifikasi tidak valid atau telah kedaluwarsa. Periksa kembali atau kirim ulang kode.',
  VERIFICATION_SUCCESS: 'Email Anda berhasil diverifikasi. Selamat datang di Klipday!',
  RESEND_COOLDOWN_ACTIVE: 'Harap tunggu 60 detik sebelum meminta kode baru.',
  CODE_RESENT_SUCCESS: 'Kode verifikasi baru telah dikirimkan ke email Anda.',
  ACCOUNT_ALREADY_VERIFIED: 'Email Anda sudah terverifikasi. Silakan masuk.',
  FORGOT_PASSWORD_GENERIC_SUCCESS: 'Jika email terdaftar, tautan pengaturan ulang kata sandi telah dikirimkan.',
  INVALID_OR_EXPIRED_RESET_TOKEN: 'Tautan pengaturan ulang kata sandi tidak valid atau telah kedaluwarsa.',
  PASSWORD_RESET_SUCCESS: 'Kata sandi Anda berhasil diperbarui. Silakan masuk kembali.',
  TOKEN_REQUIRED: 'Token diperlukan.',
  CODE_REQUIRED: 'Kode verifikasi 6 digit diperlukan.',
  CODE_INVALID: 'Kode verifikasi harus terdiri dari 6 angka.',

  INVALID_REQUEST: 'Invalid request data.',
  EMAIL_OR_PASSWORD_REQUIRED: 'Email or password is required.',

  PASSWORD_REQUIRED: 'Password is required.',
  PASSWORD_MIN_LENGTH: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
  PASSWORD_UPPERCASE: 'Password must contain at least one uppercase letter.',
  PASSWORD_NUMBER: 'Password must contain at least one number.',
  PASSWORD_SYMBOL: 'Password must contain at least one symbol.',
  EMAIL_REQUIRED: 'Email is required.',
  EMAIL_INVALID: 'Invalid email address.',
  PHONE_REQUIRED: 'Nomor telepon wajib diisi.',
  PHONE_INVALID: 'Nomor telepon harus diawali dengan 62 (contoh: 628123456789).',
  COMPANY_NAME_REQUIRED: 'Company name is required for brand accounts.',
  INDUSTRY_INVALID: 'Selected industry is invalid.',
  FULL_NAME_REQUIRED: 'Full name is required for creator accounts.',
  TERMS_ACCEPTANCE_REQUIRED: 'Anda wajib menyetujui Syarat & Ketentuan dan Kebijakan Privasi.',
} as const;
