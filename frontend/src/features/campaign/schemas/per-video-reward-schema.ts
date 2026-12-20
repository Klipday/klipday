import { z } from 'zod';
import type { RewardSchemaOptions } from '../types';
import { GetMinimumCampaignEndDate, MIN_PER_VIDEO_CAMPAIGN_DURATION_DAYS } from '../utils/campaign-detail';
import { AddCampaignDateIssues, endDateField, maxSubmissionsField, startDateField } from './reward-schema';

// Mirrors backend CAMPAIGN_FIELD_LIMITS: one approved video must reach the Rp50.000 minimum withdrawal on its own.
export const MIN_RATE_PER_VIDEO = 50_000;
export const MAX_RATE_PER_VIDEO = 1_000_000_000;
export const MAX_VIDEO_SLOTS = 10_000;
export const MAX_CAMPAIGN_BUDGET = 100_000_000_000;

const ratePerVideoField = z
  .number({ error: 'Harga per video wajib diisi angka.' })
  .int('Harga per video harus berupa bilangan bulat Rupiah.')
  .min(MIN_RATE_PER_VIDEO, 'Harga per video minimal Rp 50.000.')
  .max(MAX_RATE_PER_VIDEO, 'Harga per video melebihi batas maksimum yang diizinkan.');

const videoSlotsField = z
  .number({ error: 'Jumlah video wajib diisi angka.' })
  .int('Jumlah video harus berupa bilangan bulat.')
  .min(1, 'Minimal 1 video.')
  .max(MAX_VIDEO_SLOTS, 'Jumlah video yang dibutuhkan maksimal 10.000 video.');

/**
 * Builds the validation schema for Step 4 on per-video campaigns. The brand sets a price per video and
 * the number of videos it needs; the budget is their product, so it always splits into whole slots.
 *
 * @param options - Optional locks for paid revision campaigns.
 * @returns Configured Zod schema enforcing per-video pricing, slot limits, and WIB dates.
 */
export function CreatePerVideoRewardSchema(options?: RewardSchemaOptions) {
  return z
    .object({
      ratePerVideo: ratePerVideoField,
      videoSlots: videoSlotsField,
      maxSubmissions: maxSubmissionsField,
      startDate: startDateField,
      endDate: endDateField,
    })
    .refine((data) => data.ratePerVideo * data.videoSlots <= MAX_CAMPAIGN_BUDGET, {
      message: 'Total anggaran melebihi batas maksimum yang diizinkan.',
      path: ['videoSlots'],
    })
    .refine((data) => data.maxSubmissions === null || data.maxSubmissions <= data.videoSlots, {
      message: 'Batas video per kreator tidak boleh lebih dari jumlah video yang dibutuhkan.',
      path: ['maxSubmissions'],
    })
    .superRefine((data, ctx) => {
      const minimumEndDate = GetMinimumCampaignEndDate(data.startDate, 'PER_VIDEO');
      AddCampaignDateIssues(data, ctx, {
        allowUnchangedPastStartDate: options?.allowUnchangedPastStartDate,
        existingStartDate: options?.existingStartDate,
        minimumEndDate,
        durationMessage: `Periode kampanye bayar per video minimal ${MIN_PER_VIDEO_CAMPAIGN_DURATION_DAYS} hari. Tanggal berakhir paling cepat ${MIN_PER_VIDEO_CAMPAIGN_DURATION_DAYS} hari setelah tanggal mulai.`,
      });
    });
}

/**
 * Default validation schema for Step 4 on per-video campaigns.
 */
export const perVideoRewardSchema = CreatePerVideoRewardSchema();

export type PerVideoRewardFormValues = z.infer<typeof perVideoRewardSchema>;
