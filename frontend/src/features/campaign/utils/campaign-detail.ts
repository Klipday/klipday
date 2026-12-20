/**
 * Utility functions specific to the Campaign Detail view.
 * Handles countdown calculation, date range formatting, earning calculations,
 * and clipboard copy operations for social media instructions.
 */
import { addDays, addMonths } from 'date-fns';
import { FormatDateInputValue, ParseDateInputValue } from '@/lib/utils';
import type { RewardModelOption } from '../schemas';
import type { CampaignCapacitySource } from '../types';
import { CalculateExactRewardRupiah } from './campaign-reward';

// Mirrors backend CAMPAIGN_FIELD_LIMITS.MIN_CAMPAIGN_DURATION_MONTHS and MIN_PER_VIDEO_CAMPAIGN_DURATION_DAYS.
export const MIN_CAMPAIGN_DURATION_MONTHS = 3;
export const MIN_PER_VIDEO_CAMPAIGN_DURATION_DAYS = 14;

/**
 * Returns the earliest allowed campaign end date for a start date and reward model.
 * CPM campaigns run at least 3 calendar months (`addMonths` clamps to the end of shorter months,
 * 30 November -> 28 February, matching the backend rule); per-video campaigns run at least 14 days.
 *
 * @param startDate - Campaign start date in `YYYY-MM-DD` form.
 * @param rewardModel - The campaign's reward model, CPM when omitted.
 * @returns Earliest end date in `YYYY-MM-DD` form, or an empty string when the start date is not set.
 */
export function GetMinimumCampaignEndDate(startDate?: string | null, rewardModel: RewardModelOption = 'CPM'): string {
  const parsedStartDate = ParseDateInputValue(startDate);
  if (!parsedStartDate) {
    return '';
  }

  const minimumEndDate =
    rewardModel === 'PER_VIDEO'
      ? addDays(parsedStartDate, MIN_PER_VIDEO_CAMPAIGN_DURATION_DAYS)
      : addMonths(parsedStartDate, MIN_CAMPAIGN_DURATION_MONTHS);
  const formatted = FormatDateInputValue(minimumEndDate);
  return formatted;
}

// Mirrors the backend JoinCampaign gate: views only sync once a day, so new clippers are stopped
// before the remaining budget runs dry on videos that have not been counted yet.
export const JOIN_MIN_REMAINING_BUDGET_PERCENT = 10;

/**
 * Checks whether a campaign no longer accepts new creators. Per-video campaigns close once every
 * paid slot is taken; CPM campaigns close once the remaining budget reaches the join threshold.
 *
 * @param campaign - Campaign reward model with its remaining slots and budget percentage.
 * @returns True when new creators can no longer join.
 */
export function IsCampaignClosedForNewJoins(campaign: CampaignCapacitySource): boolean {
  if (campaign.rewardModel === 'PER_VIDEO') {
    const isSlotsFull = typeof campaign.remainingSlots === 'number' && campaign.remainingSlots <= 0;
    return isSlotsFull;
  }

  if (typeof campaign.remainingBudgetPercent !== 'number') {
    return false;
  }

  const isClosed = campaign.remainingBudgetPercent <= JOIN_MIN_REMAINING_BUDGET_PERCENT;
  return isClosed;
}

/**
 * Calculates remaining active days for a campaign based on its end date.
 *
 * @param endDate - The ISO date string or Date representation of the campaign deadline.
 * @returns Object with remaining day count, expiration flag, and localized label.
 */
export function CalculateDaysRemaining(endDate?: string | null): {
  days: number;
  isExpired: boolean;
  label: string;
} {
  const daysResult = {
    days: 0,
    isExpired: false,
    label: 'Tanpa batas waktu',
  };

  if (!endDate) return daysResult;

  const endMs = new Date(endDate).getTime();
  const nowMs = Date.now();

  if (isNaN(endMs)) {
    daysResult.label = 'Jadwal Invalid';
    return daysResult;
  }

  const diffMs = endMs - nowMs;
  const dayMs = 1000 * 60 * 60 * 24;

  if (diffMs <= 0) {
    daysResult.days = 0;
    daysResult.isExpired = true;
    daysResult.label = 'Periode berakhir';
    return daysResult;
  }

  const daysLeft = Math.ceil(diffMs / dayMs);
  daysResult.label = `${daysLeft} hari lagi`;

  return daysResult;
}

/**
 * Formats campaign start and end dates into an Indonesian localized date range string.
 *
 * @param startDate - The campaign launch date string.
 * @param endDate - The campaign deadline date string.
 * @returns Formatted date range, e.g. "15 Okt 2026 - 15 Nov 2026".
 */
export function FormatDateRangeDisplay(startDate?: string | null, endDate?: string | null): string {
  if (!startDate && !endDate) {
    return 'Fleksibel / Belum ditentukan';
  }

  const dateOptions: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  };

  const formatter = new Intl.DateTimeFormat('id-ID', dateOptions);

  const formattedStart = startDate ? formatter.format(new Date(startDate)) : 'Mulai segera';
  const formattedEnd = endDate ? formatter.format(new Date(endDate)) : 'Selesai otomatis';

  const range = `${formattedStart} – ${formattedEnd}`;
  return range;
}

/**
 * Calculates maximum possible earning for one creator given CPM and the pooled max view cap,
 * matching backend whole-Rupiah BigInt truncation semantics.
 *
 * @param cpm - Campaign CPM (cost per 1,000 views).
 * @param maxViews - Maximum total views paid per creator across all their videos.
 * @returns Calculated maximum IDR earnings per creator.
 */
export function CalculateMaxEarningsPerCreator(cpm?: number | string | null, maxViews?: number | null): number {
  const numericCpm = typeof cpm === 'string' ? parseFloat(cpm) : (cpm ?? 0);
  const numericMaxViews = maxViews ?? 0;

  if (!Number.isFinite(numericCpm) || !Number.isFinite(numericMaxViews)) {
    return 0;
  }

  const maxEarnings = CalculateExactRewardRupiah(numericMaxViews, numericCpm);
  return maxEarnings;
}

/**
 * Copies a given text string to the user's system clipboard using navigator.clipboard
 * with fallback support for older browser contexts.
 *
 * @param text - The text string to copy.
 * @returns Promise resolving to true if copy succeeded, false otherwise.
 */
export async function CopyTextToClipboard(text: string): Promise<boolean> {
  if (!text) {
    return false;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }

    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    const success = document.execCommand('copy');
    textArea.remove();

    return success;
  } catch {
    return false;
  }
}
