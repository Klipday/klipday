import { z } from 'zod';
import { Category } from '../../generated/prisma/enums.js';
import {
  CREATOR_LIMITS,
  CREATOR_MESSAGES,
  INDONESIAN_PHONE_REGEX,
} from './creator.constants.js';
import { IsAtLeastMinimumAge, ParseBirthDate } from './creator.age.js';

/**
 * Validates Indonesian phone number formats starting with 62 (e.g. 628998732627).
 *
 * @param phoneStr - The raw phone number string.
 * @returns True if valid Indonesian phone number starting with 62.
 */
function ValidateIndonesianPhoneNumber(phoneStr: string): boolean {
  const cleanPhone = phoneStr.replace(/[\s-]/g, '');
  return INDONESIAN_PHONE_REGEX.test(cleanPhone);
}

/**
 * Required birth date (YYYY-MM-DD) that must belong to someone of at least the minimum age.
 * Shared by registration and the profile form, so the 18+ rule is written once.
 */
export const birthDateField = z
  .string({ error: CREATOR_MESSAGES.DATE_OF_BIRTH_REQUIRED })
  .trim()
  .min(1, CREATOR_MESSAGES.DATE_OF_BIRTH_REQUIRED)
  .superRefine((value, ctx) => {
    if (!value) {
      return;
    }

    const birthDate = ParseBirthDate(value);
    if (!birthDate) {
      ctx.addIssue({ code: 'custom', message: CREATOR_MESSAGES.INVALID_DATE_OF_BIRTH });
      return;
    }

    if (birthDate.getTime() > Date.now()) {
      ctx.addIssue({ code: 'custom', message: CREATOR_MESSAGES.FUTURE_DATE_NOT_ALLOWED });
      return;
    }

    if (!IsAtLeastMinimumAge(birthDate)) {
      ctx.addIssue({ code: 'custom', message: CREATOR_MESSAGES.MIN_AGE_REQUIRED });
    }
  });

export const UpdateCreatorProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, CREATOR_MESSAGES.FULL_NAME_REQUIRED)
    .max(CREATOR_LIMITS.MAX_FULL_NAME_LENGTH, CREATOR_MESSAGES.FULL_NAME_TOO_LONG)
    .optional(),
  dateOfBirth: birthDateField.optional(),
  phoneNumber: z
    .string({ error: CREATOR_MESSAGES.PHONE_NUMBER_REQUIRED })
    .trim()
    .min(1, CREATOR_MESSAGES.PHONE_NUMBER_REQUIRED)
    .refine(ValidateIndonesianPhoneNumber, {
      message: CREATOR_MESSAGES.INVALID_PHONE_NUMBER,
    })
    .optional(),
  location: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .optional(),
  bio: z
    .string()
    .trim()
    .max(CREATOR_LIMITS.MAX_BIO_LENGTH, CREATOR_MESSAGES.BIO_TOO_LONG)
    .nullable()
    .optional(),
  contentCategories: z
    .array(z.nativeEnum(Category))
    .min(CREATOR_LIMITS.MIN_CATEGORIES, CREATOR_MESSAGES.CATEGORY_COUNT_INVALID)
    .max(CREATOR_LIMITS.MAX_CATEGORIES, CREATOR_MESSAGES.CATEGORY_COUNT_INVALID)
    .refine((categories) => new Set(categories).size === categories.length, {
      message: CREATOR_MESSAGES.DUPLICATE_CATEGORIES,
    })
    .optional(),
});

export type UpdateCreatorProfileInput = z.infer<typeof UpdateCreatorProfileSchema>;
