import { CONTENT_FORMAT_LABELS, type ContentFormatOption } from '../schemas/basic-info-schema';
import type {
  CampaignCapacityDisplay,
  CampaignCapacitySource,
  CampaignRewardRateDisplay,
  CampaignRewardRateSource,
  CampaignStatusBadgeConfig,
} from '../types';
import { ResolvePerVideoSlotCount } from './campaign-per-video-reward';
import { FormatNumber, FormatRupiah } from './campaign-reward';

/**
 * Formats a CPM numeric value into a clean Rupiah currency representation without fractional decimals.
 *
 * @param cpm - Raw CPM value from campaign data (number, string, or null).
 * @returns Formatted CPM string, e.g. "Rp 2.000" or "Rp 0".
 */
export function FormatCpmDisplay(cpm?: number | string | null): string {
  if (cpm == null) {
    return 'Rp 0';
  }

  const numericValue = typeof cpm === 'string' ? parseFloat(cpm) : cpm;

  if (isNaN(numericValue) || numericValue <= 0) {
    return 'Rp 0';
  }

  const formatted = FormatRupiah(numericValue);
  return formatted;
}

/**
 * Resolves the headline reward of a campaign: the CPM rate per 1.000 views, or the fixed price per video.
 *
 * @param campaign - Reward fields of the campaign (reward model, CPM, price per video).
 * @returns The formatted amount and the unit it is paid per.
 */
export function ResolveCampaignRewardRate(campaign: CampaignRewardRateSource): CampaignRewardRateDisplay {
  if (campaign.rewardModel === 'PER_VIDEO') {
    const rewardRate: CampaignRewardRateDisplay = {
      amount: FormatCpmDisplay(campaign.ratePerVideo),
      unit: '/ video',
    };
    return rewardRate;
  }

  const rewardRate: CampaignRewardRateDisplay = {
    amount: FormatCpmDisplay(campaign.cpm),
    unit: '/ 1K views',
  };
  return rewardRate;
}

/**
 * Formats the headline reward as one compact label, e.g. "Rp 2.000 / 1K views" or "Rp 150.000 / video".
 *
 * @param campaign - Reward fields of the campaign (reward model, CPM, price per video).
 * @returns The combined reward label.
 */
export function FormatCampaignRewardLabel(campaign: CampaignRewardRateSource): string {
  const rewardRate = ResolveCampaignRewardRate(campaign);
  const label = `${rewardRate.amount} ${rewardRate.unit}`;
  return label;
}

/**
 * Resolves the total paid slots of a per-video campaign. Uses the server count when present and
 * otherwise derives it from the budget, which only the owning brand and admins receive.
 *
 * @param campaign - Campaign budget and slot fields from the campaign payload.
 * @returns Total slots, or null for CPM campaigns or when it cannot be known.
 */
export function ResolveCampaignTotalSlots(campaign: CampaignCapacitySource): number | null {
  if (campaign.rewardModel !== 'PER_VIDEO') {
    return null;
  }

  const derivedSlots = ResolvePerVideoSlotCount(Number(campaign.budget ?? 0), Number(campaign.ratePerVideo ?? 0));
  const totalSlots = campaign.videoSlots ?? derivedSlots;
  return totalSlots;
}

/**
 * Resolves the remaining-capacity bar of a campaign. Per-video campaigns fill up by paid slots, which are
 * taken as soon as a creator submits; CPM campaigns fill up by budget spent on verified views.
 *
 * @param campaign - Campaign budget and slot fields from the campaign payload.
 * @returns Bar label, value label and fill percentage (0-100).
 */
export function ResolveCampaignCapacity(campaign: CampaignCapacitySource): CampaignCapacityDisplay {
  const totalSlots = ResolveCampaignTotalSlots(campaign);

  if (typeof totalSlots === 'number' && totalSlots > 0) {
    const remainingSlots = Math.max(0, Math.min(totalSlots, campaign.remainingSlots ?? totalSlots));
    const slotCapacity: CampaignCapacityDisplay = {
      label: 'Slot Tersisa',
      valueLabel: `${FormatNumber(remainingSlots)} dari ${FormatNumber(totalSlots)}`,
      percent: Math.round((remainingSlots / totalSlots) * 100),
    };
    return slotCapacity;
  }

  const budgetPercent =
    typeof campaign.remainingBudgetPercent === 'number'
      ? Math.max(0, Math.min(100, Math.round(campaign.remainingBudgetPercent)))
      : CalculateBudgetPercentage(campaign.budget, campaign.allocatedBudget);
  const budgetCapacity: CampaignCapacityDisplay = {
    label: 'Budget Tersisa',
    valueLabel: `${budgetPercent}%`,
    percent: budgetPercent,
  };
  return budgetCapacity;
}

/**
 * Maps a campaign's content format to its short label.
 *
 * @param contentFormat - Raw content format key, CLIPPING when missing.
 * @returns "Clipping" or "UGC".
 */
export function GetContentFormatLabel(contentFormat?: ContentFormatOption | null): string {
  const label = CONTENT_FORMAT_LABELS[contentFormat ?? 'CLIPPING'];
  return label;
}

/**
 * Formats joined creators count with thousands separators (e.g. 14.515 or 426).
 *
 * @param count - Total submissions count.
 * @returns Formatted count string.
 */
export function FormatJoinedCount(count?: number | null): string {
  if (count == null || isNaN(count) || count < 0) {
    return '0';
  }

  const formatted = FormatNumber(count);

  return formatted;
}

/**
 * Calculates remaining budget percentage for the campaign card progress bar.
 * Computes exact remaining percentage based on total budget and allocated/burned budget.
 *
 * @param budget - Total allocated campaign budget.
 * @param allocatedBudget - Currently consumed / allocated budget for creator payouts.
 * @returns An integer percentage between 0 and 100.
 */
export function CalculateBudgetPercentage(
  budget?: number | string | null,
  allocatedBudget?: number | string | null,
): number {
  if (budget == null) {
    return 0;
  }

  const numericBudget = typeof budget === 'string' ? parseFloat(budget) : Number(budget);

  if (isNaN(numericBudget) || numericBudget <= 0) {
    return 0;
  }

  if (allocatedBudget == null || allocatedBudget === 0) {
    return 100;
  }

  const numericAllocated =
    typeof allocatedBudget === 'string' ? parseFloat(allocatedBudget) : Number(allocatedBudget);

  if (isNaN(numericAllocated) || numericAllocated <= 0) {
    return 100;
  }

  const remaining = Math.max(0, numericBudget - numericAllocated);
  const percentage = Math.max(0, Math.min(100, Math.round((remaining / numericBudget) * 100)));

  return percentage;
}

/**
 * Maps raw category enum keys to compact, modern badge labels matching the card visual design.
 *
 * @param category - Raw campaign category key (e.g. 'ENTERTAINMENT', 'BEAUTY_SKINCARE').
 * @returns Compact category label for badge display.
 */
export function GetCampaignCategoryBadgeLabel(category?: string | null): string {
  if (!category) {
    return 'Lainnya';
  }

  const categoryMap: Record<string, string> = {
    BEAUTY_SKINCARE: 'Kecantikan & Skincare',
    FASHION_STYLE: 'Fashion & Gaya',
    FOOD_BEVERAGE: 'Kuliner & Minuman',
    HEALTH_FITNESS: 'Kesehatan & Kebugaran',
    TECHNOLOGY_GADGETS: 'Teknologi & Gadget',
    LIFESTYLE: 'Gaya Hidup',
    GAMING: 'Gaming',
    TRAVEL: 'Travel',
    ENTERTAINMENT: 'Hiburan',
    EDUCATION: 'Edukasi',
    OTHER: 'Lainnya',
  };

  const label = categoryMap[category] ?? category.replace(/_/g, ' ');

  return label;
}

/**
 * Maps campaign type enums to human-readable Indonesian labels for campaign cards.
 *
 * @param type - Raw campaign type key.
 * @returns Localized campaign type label.
 */
export function GetCampaignTypeBadgeLabel(type?: string | null): string {
  if (!type) {
    return 'Konten';
  }

  const typeMap: Record<string, string> = {
    PRODUCT: 'Produk Fisik',
    SERVICE: 'Jasa & Aplikasi',
    CONTENT: 'Konten & Media',
    UGC: 'UGC',
  };

  const label = typeMap[type] ?? type;

  return label;
}

/**
 * Resolves lifecycle status configuration (label and refined color styles) for brand campaign cards.
 *
 * @param status - Raw campaign status string (e.g. 'DRAFT', 'ACTIVE', 'IN_REVIEW').
 * @returns Status badge configuration containing label and CSS classes.
 */
export function GetCampaignStatusBadge(status?: string | null): CampaignStatusBadgeConfig {
  switch (status) {
    case 'ACTIVE':
      return {
        label: 'Aktif',
        className: 'text-emerald-500',
      };

    case 'AWAITING_PAYMENT':
      return {
        label: 'Menunggu Pembayaran',
        className: 'text-amber-500',
      };

    case 'IN_REVIEW':
      return {
        label: 'Dalam Review',
        className: 'text-amber-500',
      };

    case 'REVISION':
      return {
        label: 'Perlu Revisi',
        className: 'text-amber-500',
      };

    case 'REJECTED':
      return {
        label: 'Ditolak',
        className: 'text-destructive',
      };

    case 'FINISHED':
      return {
        label: 'Selesai',
        className: 'text-muted-foreground',
      };

    case 'DRAFT':
      return {
        label: 'Draf',
        className: 'text-muted-foreground',
      };

    default:
      return {
        label: 'Lainnya',
        className: 'text-muted-foreground',
      };
  }
}
