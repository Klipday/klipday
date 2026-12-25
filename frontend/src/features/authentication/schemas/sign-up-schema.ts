import { z } from 'zod';
import {
  AUTH_VALIDATION_MESSAGES,
  INDONESIAN_PHONE_REGEX,
  INDUSTRY_OPTIONS,
  type Industry,
} from '../constants';
import { passwordField } from './recovery-schemas';
import { acceptedTermsField, AddDateOfBirthIssue, AddPhoneNumberIssue } from './registration-fields';

export {
  AUTH_VALIDATION_MESSAGES,
  INDONESIAN_PHONE_REGEX,
  INDUSTRY_OPTIONS,
  type Industry,
};

/**
 * Flat shape for every field the form can hold. Which fields are required
 * depends on the chosen role and is enforced by the refinement below.
 */
const signUpBaseSchema = z.object({
  role: z.enum(['CREATOR', 'BRAND']),
  email: z.string().trim().email('Email tidak valid.'),
  password: passwordField,
  confirmPassword: z.string(),
  fullName: z.string().trim(),
  companyName: z.string().trim(),
  phoneNumber: z.string().trim(),
  industry: z.string().trim(),
  dateOfBirth: z.string().trim(),
  acceptedTerms: acceptedTermsField,
});

export const signUpSchema = signUpBaseSchema.superRefine((values, ctx) => {
  if (!values.confirmPassword) {
    ctx.addIssue({
      code: 'custom',
      path: ['confirmPassword'],
      message: AUTH_VALIDATION_MESSAGES.CONFIRM_PASSWORD_REQUIRED,
    });
  } else if (values.password !== values.confirmPassword) {
    ctx.addIssue({
      code: 'custom',
      path: ['confirmPassword'],
      message: AUTH_VALIDATION_MESSAGES.CONFIRM_PASSWORD_MISMATCH,
    });
  }

  AddPhoneNumberIssue(values.phoneNumber, ctx);

  // check field based on role
  if (values.role === 'CREATOR') {
    if (!values.fullName) {
      ctx.addIssue({
        code: 'custom',
        path: ['fullName'],
        message: AUTH_VALIDATION_MESSAGES.FULL_NAME_REQUIRED,
      });
    }

    AddDateOfBirthIssue(values.dateOfBirth, ctx);
  } else if (values.role === 'BRAND') {
    if (!values.companyName) {
      ctx.addIssue({
        code: 'custom',
        path: ['companyName'],
        message: AUTH_VALIDATION_MESSAGES.COMPANY_NAME_REQUIRED,
      });
    }

    if (!values.industry) {
      ctx.addIssue({
        code: 'custom',
        path: ['industry'],
        message: AUTH_VALIDATION_MESSAGES.INDUSTRY_REQUIRED,
      });
    } else if (!INDUSTRY_OPTIONS.includes(values.industry as Industry)) {
      ctx.addIssue({
        code: 'custom',
        path: ['industry'],
        message: AUTH_VALIDATION_MESSAGES.INDUSTRY_INVALID,
      });
    }
  }

  return;
});

export type SignUpFormValues = z.infer<typeof signUpBaseSchema>;
