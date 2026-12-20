import { z } from 'zod';
import type { CampaignDateFields, CampaignDateRules, RewardSchemaOptions } from '../types';
import { GetMinimumCampaignEndDate, MIN_CAMPAIGN_DURATION_MONTHS } from '../utils/campaign-detail';

const CPM_VIEW_DIVISOR = 1000;
export const MIN_CPM_VALUE = 1000;
export const MAX_SUBMISSIONS_LIMIT = 50;

/**
 * Returns today's calendar date string (YYYY-MM-DD) in Asia/Jakarta (WIB) timezone.
 *
 * @returns Today's WIB YYYY-MM-DD string.
 */
export function GetJakartaTodayDateString(): string {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return formatted;
}

const cpmField = z
  .number({ error: 'Tarif CPM wajib diisi angka.' })
  .min(MIN_CPM_VALUE, 'Tarif CPM minimal Rp 1.000.');

const minViewsField = z
  .number({ error: 'Penayangan minimum wajib diisi angka.' })
  .int('Penayangan minimum harus berupa bilangan bulat.')
  .positive('Penayangan minimum harus lebih besar dari 0.');

const maxViewsField = z
  .number({ error: 'Batas penayangan maksimum wajib diisi angka.' })
  .int('Batas penayangan maksimum harus berupa bilangan bulat.')
  .positive('Batas penayangan maksimum harus lebih besar dari 0.');

export const maxSubmissionsField = z
  .number({ error: 'Batas video per kreator wajib diisi angka.' })
  .int('Batas video per kreator harus berupa bilangan bulat.')
  .min(1, 'Minimal 1 video per kreator.')
  .max(MAX_SUBMISSIONS_LIMIT, 'Maksimal 50 video per kreator.')
  .nullable();

const budgetField = z.number({ error: 'Total anggaran wajib diisi angka.' }).positive('Total anggaran harus lebih besar dari Rp 0.');

export const startDateField = z.string().trim().min(1, 'Tanggal mulai kampanye wajib diisi.');

export const endDateField = z.string().trim().min(1, 'Tanggal berakhir kampanye wajib diisi.');

/**
 * Adds the campaign schedule issues shared by both Step 4 forms: the start date cannot be in the past
 * (except an unchanged start date on a paid revision), the end date must follow the start date by the
 * reward model's minimum period, and the end date must lie in the future.
 *
 * @param dates - The start and end dates in `YYYY-MM-DD` form.
 * @param ctx - Zod refinement context to report issues on.
 * @param rules - Paid revision allowance plus the minimum end date and its message.
 */
export function AddCampaignDateIssues(
  dates: CampaignDateFields,
  ctx: z.RefinementCtx,
  rules: CampaignDateRules,
): void {
  const todayWib = GetJakartaTodayDateString();
  const isUnchangedPaidRevisionStart =
    Boolean(rules.allowUnchangedPastStartDate) &&
    Boolean(rules.existingStartDate) &&
    dates.startDate === rules.existingStartDate;

  if (dates.startDate && !isUnchangedPaidRevisionStart && dates.startDate < todayWib) {
    ctx.addIssue({
      code: 'custom',
      message: 'Tanggal mulai tidak boleh lebih awal dari hari ini.',
      path: ['startDate'],
    });
  }

  if (dates.startDate && dates.endDate && dates.endDate <= dates.startDate) {
    ctx.addIssue({
      code: 'custom',
      message: 'Tanggal berakhir harus lebih lambat dari tanggal mulai.',
      path: ['endDate'],
    });
  }

  if (dates.startDate && dates.endDate && rules.minimumEndDate && dates.endDate < rules.minimumEndDate) {
    ctx.addIssue({
      code: 'custom',
      message: rules.durationMessage,
      path: ['endDate'],
    });
  }

  if (dates.endDate && dates.endDate <= todayWib) {
    ctx.addIssue({
      code: 'custom',
      message: 'Tanggal berakhir kampanye harus lebih lambat dari hari ini.',
      path: ['endDate'],
    });
  }
}

/**
 * Builds the validation schema for Step 4 (Hadiah & Anggaran),
 * supporting unchanged past `startDate` on paid REVISION campaigns.
 *
 * @param options - Optional locks for paid revision campaigns.
 * @returns Configured Zod schema enforcing pricing ratios, minimum payout coverage, and WIB dates.
 */
export function CreateRewardSchema(options?: RewardSchemaOptions) {
  return z
    .object({
      cpm: cpmField,
      minViews: minViewsField,
      maxViews: maxViewsField,
      maxSubmissions: maxSubmissionsField,
      budget: budgetField,
      startDate: startDateField,
      endDate: endDateField,
    })
    .refine((data) => data.maxViews >= data.minViews, {
      message: 'Batas penayangan maksimum tidak boleh lebih kecil dari penayangan minimum.',
      path: ['maxViews'],
    })
    .refine((data) => data.budget >= data.cpm, {
      message: 'Total anggaran tidak boleh lebih kecil dari tarif CPM.',
      path: ['budget'],
    })
    .refine(
      (data) => {
        const minRequiredPayout = Math.ceil((data.minViews * data.cpm) / CPM_VIEW_DIVISOR);
        return data.budget >= minRequiredPayout;
      },
      {
        message: 'Total anggaran harus cukup untuk membayar minimal satu kreator yang mencapai tayangan minimum.',
        path: ['budget'],
      }
    )
    .superRefine((data, ctx) => {
      const minimumEndDate = GetMinimumCampaignEndDate(data.startDate, 'CPM');
      AddCampaignDateIssues(data, ctx, {
        allowUnchangedPastStartDate: options?.allowUnchangedPastStartDate,
        existingStartDate: options?.existingStartDate,
        minimumEndDate,
        durationMessage: `Periode kampanye minimal ${MIN_CAMPAIGN_DURATION_MONTHS} bulan. Tanggal berakhir paling cepat ${MIN_CAMPAIGN_DURATION_MONTHS} bulan setelah tanggal mulai.`,
      });
    });
}

/**
 * Default validation schema for campaign creation wizard Step 4 (Hadiah & Anggaran).
 */
export const rewardSchema = CreateRewardSchema();

export type RewardFormValues = z.infer<typeof rewardSchema>;
