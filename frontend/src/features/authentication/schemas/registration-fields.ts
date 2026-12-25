import { z } from 'zod';
import { GetMaxBirthDateString } from '@/features/creator/utils/creator-profile';
import { AUTH_VALIDATION_MESSAGES, INDONESIAN_PHONE_REGEX } from '../constants';

/**
 * Reports a problem with a mandatory phone number, matching the backend register rules.
 *
 * @param phoneNumber - Phone number typed in the form.
 * @param ctx - Zod refinement context of the form schema.
 */
export function AddPhoneNumberIssue(phoneNumber: string, ctx: z.RefinementCtx): void {
  if (!phoneNumber) {
    ctx.addIssue({
      code: 'custom',
      path: ['phoneNumber'],
      message: AUTH_VALIDATION_MESSAGES.PHONE_REQUIRED,
    });
    return;
  }

  if (!INDONESIAN_PHONE_REGEX.test(phoneNumber.replace(/[\s-]/g, ''))) {
    ctx.addIssue({
      code: 'custom',
      path: ['phoneNumber'],
      message: AUTH_VALIDATION_MESSAGES.PHONE_INVALID,
    });
  }
}

/**
 * Reports a missing birth date or one below the minimum age.
 *
 * @param dateOfBirth - Birth date from the DatePicker (`YYYY-MM-DD`, or empty).
 * @param ctx - Zod refinement context of the form schema.
 */
export function AddDateOfBirthIssue(dateOfBirth: string, ctx: z.RefinementCtx): void {
  if (!dateOfBirth) {
    ctx.addIssue({
      code: 'custom',
      path: ['dateOfBirth'],
      message: AUTH_VALIDATION_MESSAGES.DATE_OF_BIRTH_REQUIRED,
    });
    return;
  }

  // YYYY-MM-DD strings sort in date order
  if (dateOfBirth > GetMaxBirthDateString()) {
    ctx.addIssue({
      code: 'custom',
      path: ['dateOfBirth'],
      message: AUTH_VALIDATION_MESSAGES.MIN_AGE_REQUIRED,
    });
  }
}

/** Consent checkbox that must be ticked before the form can be sent. */
export const acceptedTermsField = z.boolean().refine((accepted) => accepted, {
  message: AUTH_VALIDATION_MESSAGES.TERMS_ACCEPTANCE_REQUIRED,
});
