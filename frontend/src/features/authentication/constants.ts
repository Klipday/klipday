/**
 * Domain constants, limits, and validation messages for the authentication feature module.
 */

import { CREATOR_LIMITS } from '@/features/creator/constants';

export const MIN_PASSWORD_LENGTH = 8;
export const OTP_CODE_LENGTH = 6;
export const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Regex for validating Indonesian mobile phone numbers starting with 62.
 * Validates prefix 628 followed by a non-zero digit and 7-11 trailing digits (total 11-15 digits).
 */
export const INDONESIAN_PHONE_REGEX = /^628[1-9][0-9]{7,11}$/;

/**
 * Regex for validating 6-digit numeric OTP codes.
 */
export const SIX_DIGIT_OTP_REGEX = /^[0-9]{6}$/;

export const INDUSTRY_OPTIONS = [
  'E_COMMERCE',
  'FOOD_AND_BEVERAGE',
  'FASHION_AND_BEAUTY',
  'TECHNOLOGY',
  'FINANCE',
  'HEALTH_AND_WELLNESS',
  'ENTERTAINMENT',
  'EDUCATION',
  'TRAVEL_AND_HOSPITALITY',
  'OTHER',
] as const;

export type Industry = (typeof INDUSTRY_OPTIONS)[number];

export const AUTH_VALIDATION_MESSAGES = {
  EMAIL_INVALID: 'Email tidak valid.',
  PASSWORD_MIN: `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`,
  PASSWORD_UPPERCASE: 'Kata sandi harus mengandung huruf kapital.',
  PASSWORD_NUMBER: 'Kata sandi harus mengandung angka.',
  PASSWORD_SYMBOL: 'Kata sandi harus mengandung simbol.',
  CONFIRM_PASSWORD_REQUIRED: 'Konfirmasi kata sandi wajib diisi.',
  CONFIRM_PASSWORD_MISMATCH: 'Kata sandi dan konfirmasi kata sandi tidak cocok.',
  FULL_NAME_REQUIRED: 'Nama lengkap wajib diisi.',
  COMPANY_NAME_REQUIRED: 'Nama perusahaan wajib diisi.',
  PHONE_REQUIRED: 'Nomor telepon wajib diisi.',
  PHONE_INVALID: 'Nomor telepon harus diawali dengan 62 (contoh: 628123456789).',
  DATE_OF_BIRTH_REQUIRED: 'Tanggal lahir wajib diisi.',
  MIN_AGE_REQUIRED: `Usia minimal untuk mendaftar adalah ${CREATOR_LIMITS.MIN_AGE} tahun.`,
  TERMS_ACCEPTANCE_REQUIRED: 'Anda wajib menyetujui Syarat & Ketentuan dan Kebijakan Privasi.',
  INDUSTRY_REQUIRED: 'Industri wajib dipilih.',
  INDUSTRY_INVALID: 'Pilih industri yang valid dari daftar.',
  OTP_REQUIRED: 'Kode verifikasi wajib diisi.',
  OTP_INVALID: 'Kode verifikasi harus terdiri dari 6 angka.',
} as const;
