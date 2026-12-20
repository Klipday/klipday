import type { PerVideoRewardFormValues } from '../schemas';
import type { Campaign, CampaignEditInput, PerVideoProjections } from '../types';
import { CalculateCampaignDurationDays, FormatDateForInput } from './campaign-reward';

/**
 * Resolves how many paid video slots a per-video campaign has, mirroring the backend helper:
 * slots only exist when the budget is an exact multiple of the price per video.
 *
 * @param budget - Campaign budget in whole Rupiah.
 * @param ratePerVideo - Fixed price per approved video in whole Rupiah.
 * @returns The whole number of slots, or null when either amount is missing or they do not divide evenly.
 */
export function ResolvePerVideoSlotCount(budget: number, ratePerVideo: number): number | null {
  const safeBudget = Number.isFinite(budget) ? Math.round(budget) : 0;
  const safeRate = Number.isFinite(ratePerVideo) ? Math.round(ratePerVideo) : 0;

  if (safeBudget <= 0 || safeRate <= 0 || safeBudget % safeRate !== 0) {
    return null;
  }

  const slotCount = safeBudget / safeRate;
  return slotCount;
}

/**
 * Maps campaign entity data into form values for the per-video Step 4 form.
 * The slot count is derived from the stored budget and price, so a budget saved under the CPM model
 * (which rarely divides evenly) starts the form at zero slots instead of a misleading number.
 *
 * @param campaign - Partial campaign entity retrieved from the backend.
 * @returns Clean form values conforming to PerVideoRewardFormValues.
 */
export function GetInitialPerVideoReward(campaign?: Partial<Campaign> | null): PerVideoRewardFormValues {
  const ratePerVideo = campaign?.ratePerVideo != null ? Number(campaign.ratePerVideo) : 0;
  const budget = campaign?.budget != null ? Number(campaign.budget) : 0;
  const videoSlots = ResolvePerVideoSlotCount(budget, ratePerVideo) ?? 0;
  const maxSubmissions = campaign?.maxSubmissions === undefined ? 1 : campaign.maxSubmissions;
  const startDate = campaign?.startDate ? FormatDateForInput(campaign.startDate) : '';
  const endDate = campaign?.endDate ? FormatDateForInput(campaign.endDate) : '';

  const initialValues: PerVideoRewardFormValues = {
    ratePerVideo,
    videoSlots,
    maxSubmissions,
    startDate,
    endDate,
  };

  return initialValues;
}

/**
 * Turns per-video form values into the campaign edit payload. The budget is stored as
 * price per video times the number of videos, so payment and escrow keep working on `budget` alone.
 *
 * @param values - Validated per-video Step 4 form values.
 * @returns The fields to send to the campaign edit endpoint.
 */
export function BuildPerVideoRewardPayload(values: PerVideoRewardFormValues): CampaignEditInput {
  const budget = values.ratePerVideo * values.videoSlots;

  const payload: CampaignEditInput = {
    ratePerVideo: values.ratePerVideo,
    budget,
    maxSubmissions: values.maxSubmissions,
    startDate: values.startDate,
    endDate: values.endDate,
  };

  return payload;
}

/**
 * Calculates the live summary shown under the per-video Step 4 form and on the review step.
 *
 * @param values - Partial per-video form values.
 * @returns Total budget, slot count, the fewest creators needed to fill every slot, and the campaign duration.
 */
export function CalculatePerVideoProjections(values: Partial<PerVideoRewardFormValues>): PerVideoProjections {
  const ratePerVideo = Number(values.ratePerVideo) || 0;
  const videoSlots = Number(values.videoSlots) || 0;
  const totalBudget = ratePerVideo * videoSlots;

  // With a per-creator limit, filling every slot needs at least slots / limit different creators
  const maxSubmissions = values.maxSubmissions;
  const minCreators =
    typeof maxSubmissions === 'number' && maxSubmissions > 0 && videoSlots > 0
      ? Math.ceil(videoSlots / maxSubmissions)
      : null;

  const durationDays = CalculateCampaignDurationDays(values.startDate, values.endDate);

  const projections: PerVideoProjections = {
    totalBudget,
    videoSlots,
    minCreators,
    durationDays,
  };

  return projections;
}
