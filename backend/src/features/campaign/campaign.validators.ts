import { CampaignStatus, ContentFormat, RewardModel } from '../../generated/prisma/enums.js';
import { CalculateMinimumRequiredBudget } from '../admin/admin.helper.js';
import { CAMPAIGN_FIELD_LIMITS, CAMPAIGN_MESSAGES } from './campaign.constants.js';
import { ResolvePerVideoSlotCount } from './campaign.helper.js';
import {
  adminVerifyPaymentSchema,
  bankTransferPaymentSchema,
  campaignEditSchema,
  campaignQuerySchema,
  walletPaymentSchema,
} from './campaign.schemas.js';
import type {
  AdminVerifyPaymentInput,
  BankTransferPaymentInput,
  CampaignEditInput,
  CampaignExistingFields,
  CampaignQueryInput,
  CampaignSubmitCheckRecord,
  WalletPaymentInput,
} from './campaign.types.js';

/**
 * Converts a timestamp to its UTC-midnight epoch milliseconds on the `Asia/Jakarta` (UTC+7) calendar date.
 * Ensures consistent WIB date comparisons regardless of server OS timezone.
 *
 * @param date - Date instance to project into Asia/Jakarta calendar day.
 * @returns Epoch milliseconds representing midnight UTC of that Jakarta calendar date.
 */
function ToJakartaCalendarDayMs(date: Date): number {
  const shiftedMs = date.getTime() + CAMPAIGN_FIELD_LIMITS.JAKARTA_UTC_OFFSET_MS;
  const shiftedDate = new Date(shiftedMs);
  const calendarDayMs = Date.UTC(
    shiftedDate.getUTCFullYear(),
    shiftedDate.getUTCMonth(),
    shiftedDate.getUTCDate(),
  );
  return calendarDayMs;
}

/**
 * Adds whole calendar months to a UTC-midnight calendar day, clamping to the last day of the
 * target month (e.g. 30 November + 3 months lands on 28 or 29 February instead of rolling into March).
 *
 * @param dayMs - UTC-midnight epoch milliseconds of a calendar day.
 * @param months - Number of calendar months to add.
 * @returns UTC-midnight epoch milliseconds of the resulting calendar day.
 */
function AddCalendarMonthsToDayMs(dayMs: number, months: number): number {
  const baseDate = new Date(dayMs);
  const targetMonthIndex = baseDate.getUTCMonth() + months;
  const lastDayOfTargetMonth = new Date(
    Date.UTC(baseDate.getUTCFullYear(), targetMonthIndex + 1, 0),
  ).getUTCDate();
  const targetDay = Math.min(baseDate.getUTCDate(), lastDayOfTargetMonth);
  const resultDayMs = Date.UTC(baseDate.getUTCFullYear(), targetMonthIndex, targetDay);
  return resultDayMs;
}

/**
 * Checks whether a campaign period meets the minimum duration for its reward model on Asia/Jakarta calendar days.
 * CPM campaigns need whole calendar months so views have time to build up; per-video campaigns
 * only need a short window because creators are paid per approved video.
 *
 * @param startDate - Campaign start date.
 * @param endDate - Campaign end date.
 * @param rewardModel - The campaign's reward model.
 * @returns True when the end date is at least the minimum duration after the start date.
 */
function IsCampaignDurationLongEnough(startDate: Date, endDate: Date, rewardModel: RewardModel): boolean {
  const startDayMs = ToJakartaCalendarDayMs(startDate);
  const endDayMs = ToJakartaCalendarDayMs(endDate);
  const minimumEndDayMs =
    rewardModel === RewardModel.PER_VIDEO
      ? startDayMs +
        CAMPAIGN_FIELD_LIMITS.MIN_PER_VIDEO_CAMPAIGN_DURATION_DAYS * CAMPAIGN_FIELD_LIMITS.MS_PER_DAY
      : AddCalendarMonthsToDayMs(startDayMs, CAMPAIGN_FIELD_LIMITS.MIN_CAMPAIGN_DURATION_MONTHS);
  const isLongEnough = endDayMs >= minimumEndDayMs;
  return isLongEnough;
}

/**
 * Picks the "period too short" message that matches the campaign's reward model.
 *
 * @param rewardModel - The campaign's reward model.
 * @returns The localized validation message.
 */
function ResolveDurationTooShortMessage(rewardModel: RewardModel): string {
  const message =
    rewardModel === RewardModel.PER_VIDEO
      ? CAMPAIGN_MESSAGES.DATE_DURATION_TOO_SHORT_PER_VIDEO
      : CAMPAIGN_MESSAGES.DATE_DURATION_TOO_SHORT;
  return message;
}

/**
 * Validates the campaign edit request body against the edit schema.
 * Every field is optional: a PATCH carries only the fields of the current
 * wizard step, but at least one known field must be present.
 *
 * @param body - Raw request body (`req.body`).
 * @returns The first validation error message when invalid, otherwise the parsed input.
 */
export function ValidateCampaignEditBody(body: unknown): CampaignEditInput | string {
  const result = campaignEditSchema.safeParse(body);

  if (!result.success) {
    return result.error.issues[0]?.message ?? CAMPAIGN_MESSAGES.INVALID_REQUEST_BODY;
  }

  return result.data;
}

/**
 * Validates the content format and reward model rules for campaign edit input:
 * clipping campaigns are always paid per view, each reward model only accepts its own Step 4 fields,
 * and clipping campaigns keep at least one material because creators cut their clips from it.
 *
 * @param input - The parsed campaign edit input.
 * @param existing - Existing campaign fields from the database.
 * @returns An error message string if a rule is violated, otherwise null.
 */
export function ValidateCampaignFormatLogic(input: CampaignEditInput, existing?: CampaignExistingFields): string | null {
  const effectiveContentFormat = input.contentFormat ?? existing?.contentFormat ?? ContentFormat.CLIPPING;
  const effectiveRewardModel = input.rewardModel ?? existing?.rewardModel ?? RewardModel.CPM;

  if (effectiveContentFormat === ContentFormat.CLIPPING && effectiveRewardModel !== RewardModel.CPM) {
    return CAMPAIGN_MESSAGES.CLIPPING_REQUIRES_CPM;
  }

  const hasCpmFields = input.cpm !== undefined || input.minViews !== undefined || input.maxViews !== undefined;
  if (effectiveRewardModel === RewardModel.PER_VIDEO && hasCpmFields) {
    return CAMPAIGN_MESSAGES.REWARD_FIELDS_MISMATCH;
  }

  if (effectiveRewardModel === RewardModel.CPM && input.ratePerVideo !== undefined) {
    return CAMPAIGN_MESSAGES.REWARD_FIELDS_MISMATCH;
  }

  const isClearingClippingMaterials =
    effectiveContentFormat === ContentFormat.CLIPPING && input.materials !== undefined && input.materials.length === 0;
  if (isClearingClippingMaterials) {
    return CAMPAIGN_MESSAGES.MATERIALS_REQUIRED;
  }

  return null;
}

/**
 * Validates per-video pricing rules for campaign edit input: the budget must be an exact multiple
 * of the price per video, the slot count stays within the platform limit, and one creator cannot be
 * allowed more videos than the campaign has slots.
 *
 * @param input - The parsed campaign edit input.
 * @param existing - Optional existing campaign fields from the database.
 * @returns An error message string if a rule is violated, otherwise null.
 */
function ValidatePerVideoRewardLogic(input: CampaignEditInput, existing?: CampaignExistingFields): string | null {
  const effectiveRate = Number(input.ratePerVideo ?? existing?.ratePerVideo ?? 0);
  const effectiveBudget = Number(input.budget ?? existing?.budget ?? 0);

  // Nothing to compare until Step 4 has set both amounts; final submit enforces completeness
  if (effectiveRate <= 0 || effectiveBudget <= 0) {
    return null;
  }

  const slotCount = ResolvePerVideoSlotCount(effectiveBudget, effectiveRate);
  if (slotCount === null) {
    return CAMPAIGN_MESSAGES.REWARD_BUDGET_NOT_MULTIPLE_OF_RATE;
  }

  if (slotCount > CAMPAIGN_FIELD_LIMITS.MAX_VIDEO_SLOTS) {
    return CAMPAIGN_MESSAGES.REWARD_VIDEO_SLOTS_EXCEEDED;
  }

  const effectiveMaxSubmissions =
    input.maxSubmissions !== undefined ? input.maxSubmissions : existing?.maxSubmissions;
  if (typeof effectiveMaxSubmissions === 'number' && effectiveMaxSubmissions > slotCount) {
    return CAMPAIGN_MESSAGES.REWARD_MAX_SUBMISSIONS_EXCEEDS_SLOTS;
  }

  return null;
}

/**
 * Validates reward and pricing rules for campaign edit input.
 * Per-video campaigns are checked by `ValidatePerVideoRewardLogic`. CPM campaigns must keep maxViews
 * at or above minViews, a budget of at least one CPM, and enough budget to fund one creator reaching minimum views.
 *
 * @param input - The parsed campaign edit input.
 * @param existing - Optional existing campaign fields from the database.
 * @returns An error message string if a rule is violated, otherwise null.
 */
export function ValidateCampaignRewardLogic(input: CampaignEditInput, existing?: CampaignExistingFields): string | null {
  const effectiveRewardModel = input.rewardModel ?? existing?.rewardModel ?? RewardModel.CPM;
  if (effectiveRewardModel === RewardModel.PER_VIDEO) {
    const perVideoError = ValidatePerVideoRewardLogic(input, existing);
    return perVideoError;
  }

  const effectiveMinViews = Number(input.minViews ?? existing?.minViews ?? 0);
  const effectiveMaxViews = Number(input.maxViews ?? existing?.maxViews ?? 0);

  if (effectiveMaxViews < effectiveMinViews) {
    return CAMPAIGN_MESSAGES.REWARD_MAX_LESS_THAN_MIN;
  }

  const effectiveBudget = Number(input.budget ?? existing?.budget ?? 0);
  const effectiveCpm = Number(input.cpm ?? existing?.cpm ?? 0);

  if (effectiveBudget < effectiveCpm) {
    return CAMPAIGN_MESSAGES.REWARD_BUDGET_LESS_THAN_CPM;
  }

  const minRequiredPayout = CalculateMinimumRequiredBudget(effectiveMinViews, effectiveCpm);

  if (effectiveBudget < minRequiredPayout) {
    return CAMPAIGN_MESSAGES.REWARD_BUDGET_BELOW_MIN_PAYOUT;
  }

  return null;
}

/**
 * Validates campaign schedule and date rules for edit input using Asia/Jakarta calendar days.
 * Merges incoming partial dates with existing campaign dates, allows unchanged past startDate
 * for approved paid REVISION campaigns, and ensures endDate is both in the future and after startDate.
 *
 * @param input - The parsed campaign edit input.
 * @param existing - Optional existing campaign fields from the database.
 * @returns An error message string if a rule is violated, otherwise null.
 */
export function ValidateCampaignDateLogic(input: CampaignEditInput, existing?: CampaignExistingFields): string | null {
  const hasDateUpdate = input.startDate !== undefined || input.endDate !== undefined;
  if (!hasDateUpdate) {
    return null;
  }

  const rawStartDate = input.startDate ?? existing?.startDate;
  const rawEndDate = input.endDate ?? existing?.endDate;
  const effectiveRewardModel = input.rewardModel ?? existing?.rewardModel ?? RewardModel.CPM;
  const todayDayMs = ToJakartaCalendarDayMs(new Date());

  if (rawStartDate) {
    const effectiveStartDate = new Date(rawStartDate);
    if (Number.isNaN(effectiveStartDate.getTime())) {
      return CAMPAIGN_MESSAGES.START_DATE_REQUIRED;
    }

    const startDayMs = ToJakartaCalendarDayMs(effectiveStartDate);
    const existingStartDayMs = existing?.startDate
      ? ToJakartaCalendarDayMs(new Date(existing.startDate))
      : null;

    const isPaidRevisionUnchangedStart =
      existing?.campaignStatus === CampaignStatus.REVISION &&
      Boolean(existing?.isPaymentApproved) &&
      existingStartDayMs !== null &&
      startDayMs === existingStartDayMs;

    if (!isPaidRevisionUnchangedStart && startDayMs < todayDayMs) {
      return CAMPAIGN_MESSAGES.DATE_START_PAST;
    }
  }

  if (rawEndDate) {
    const effectiveEndDate = new Date(rawEndDate);
    if (Number.isNaN(effectiveEndDate.getTime())) {
      return CAMPAIGN_MESSAGES.END_DATE_REQUIRED;
    }

    if (rawStartDate) {
      const effectiveStartDate = new Date(rawStartDate);
      if (effectiveEndDate.getTime() <= effectiveStartDate.getTime()) {
        return CAMPAIGN_MESSAGES.DATE_END_BEFORE_START;
      }

      if (!IsCampaignDurationLongEnough(effectiveStartDate, effectiveEndDate, effectiveRewardModel)) {
        const durationMessage = ResolveDurationTooShortMessage(effectiveRewardModel);
        return durationMessage;
      }
    }

    const endDayMs = ToJakartaCalendarDayMs(effectiveEndDate);
    if (endDayMs <= todayDayMs) {
      return CAMPAIGN_MESSAGES.DATE_END_PAST;
    }
  }

  return null;
}

/**
 * Validates campaign completeness across all 4 creation wizard steps
 * before allowing final submission for review.
 *
 * @param campaign - The campaign entity with active materials and brief relations.
 * @returns Error string message if incomplete, or null if complete and valid.
 */
export function ValidateCampaignSubmitCompleteness(campaign: CampaignSubmitCheckRecord): string | null {
  // Step 1: Basic Info
  const hasTitle = Boolean(campaign.title && campaign.title.trim() !== '');
  const hasDesc = Boolean(campaign.description && campaign.description.trim() !== '');
  const hasThumb = Boolean(campaign.thumbnailUrl && campaign.thumbnailUrl.trim() !== '');
  const hasMedia = Boolean(campaign.mainMediaUrl && campaign.mainMediaUrl.trim() !== '');
  const hasType = Boolean(campaign.campaignType);
  const hasCat = Boolean(campaign.campaignCategory);
  const hasPlat = Array.isArray(campaign.platforms) && campaign.platforms.length > 0;

  if (!hasTitle || !hasDesc || !hasThumb || !hasMedia || !hasType || !hasCat || !hasPlat) {
    return CAMPAIGN_MESSAGES.STEP_1_INCOMPLETE;
  }

  const contentFormat = campaign.contentFormat ?? ContentFormat.CLIPPING;
  const rewardModel = campaign.rewardModel ?? RewardModel.CPM;

  if (contentFormat === ContentFormat.CLIPPING && rewardModel !== RewardModel.CPM) {
    return CAMPAIGN_MESSAGES.CLIPPING_REQUIRES_CPM;
  }

  // Step 2: Materials & Assets (required for clipping, optional for UGC)
  const activeMaterials = campaign.materials?.filter((item) => item.status === 'ACTIVE') ?? [];

  if (contentFormat === ContentFormat.CLIPPING && activeMaterials.length === 0) {
    return CAMPAIGN_MESSAGES.STEP_2_NO_MATERIALS;
  }

  const allMaterialsValid = activeMaterials.every((item) => {
    const hasName = Boolean(item.name && item.name.trim() !== '');
    const hasItemType = Boolean(item.type);
    const hasUrl = Boolean(item.url && item.url.trim() !== '');
    return hasName && hasItemType && hasUrl;
  });

  if (!allMaterialsValid) {
    return CAMPAIGN_MESSAGES.STEP_2_INVALID_MATERIALS;
  }

  // Step 3: Brief & Guidelines
  const brief = campaign.brief;
  if (!brief) {
    return CAMPAIGN_MESSAGES.STEP_3_NO_BRIEF;
  }

  const hasPurpose = Boolean(brief.purpose && brief.purpose.trim() !== '');
  const hasKeyMsg = Boolean(brief.keyMessage && brief.keyMessage.trim() !== '');
  const hasCta = Boolean(brief.callToAction && brief.callToAction.trim() !== '');

  if (!hasPurpose || !hasKeyMsg || !hasCta) {
    return CAMPAIGN_MESSAGES.STEP_3_INCOMPLETE_BRIEF;
  }

  // Step 4: Reward & Budget
  const rewardError =
    rewardModel === RewardModel.PER_VIDEO
      ? ValidatePerVideoSubmitReward(campaign)
      : ValidateCpmSubmitReward(campaign);

  if (rewardError) {
    return rewardError;
  }

  if (!campaign.startDate || !campaign.endDate) {
    return CAMPAIGN_MESSAGES.STEP_4_NO_DATES;
  }

  const startDate = new Date(campaign.startDate).getTime();
  const endDate = new Date(campaign.endDate).getTime();

  if (Number.isNaN(startDate) || Number.isNaN(endDate) || endDate <= startDate) {
    return CAMPAIGN_MESSAGES.STEP_4_INVALID_DATES;
  }

  if (endDate <= Date.now()) {
    return CAMPAIGN_MESSAGES.DATE_END_PAST;
  }

  if (!IsCampaignDurationLongEnough(new Date(startDate), new Date(endDate), rewardModel)) {
    const durationMessage = ResolveDurationTooShortMessage(rewardModel);
    return durationMessage;
  }

  return null;
}

/**
 * Validates the Step 4 CPM fields of a campaign before final submission:
 * CPM of at least the platform minimum, a budget of at least one CPM, a valid view range,
 * and enough budget to pay one creator who reaches the minimum views.
 *
 * @param campaign - The campaign entity being submitted.
 * @returns Error string message if invalid, or null if valid.
 */
function ValidateCpmSubmitReward(campaign: CampaignSubmitCheckRecord): string | null {
  const cpm = campaign.cpm != null ? Number(campaign.cpm) : 0;
  const budget = campaign.budget != null ? Number(campaign.budget) : 0;
  const minViews = campaign.minViews != null ? Number(campaign.minViews) : 0;
  const maxViews = campaign.maxViews != null ? Number(campaign.maxViews) : 0;

  if (cpm < CAMPAIGN_FIELD_LIMITS.MIN_CPM_VALUE) {
    return CAMPAIGN_MESSAGES.STEP_4_INVALID_CPM;
  }

  if (budget <= 0 || budget < cpm) {
    return CAMPAIGN_MESSAGES.STEP_4_INVALID_BUDGET;
  }

  if (minViews <= 0 || maxViews < minViews) {
    return CAMPAIGN_MESSAGES.STEP_4_INVALID_VIEWS;
  }

  const minRequiredPayout = Math.ceil(
    (minViews * cpm) / CAMPAIGN_FIELD_LIMITS.CPM_VIEW_DIVISOR,
  );

  if (budget < minRequiredPayout) {
    return CAMPAIGN_MESSAGES.REWARD_BUDGET_BELOW_MIN_PAYOUT;
  }

  return null;
}

/**
 * Validates the Step 4 per-video fields of a campaign before final submission:
 * a price per video of at least the platform minimum, a budget that splits into whole slots,
 * a slot count within the platform limit, and a per-creator limit no larger than the slot count.
 *
 * @param campaign - The campaign entity being submitted.
 * @returns Error string message if invalid, or null if valid.
 */
function ValidatePerVideoSubmitReward(campaign: CampaignSubmitCheckRecord): string | null {
  const ratePerVideo = campaign.ratePerVideo != null ? Number(campaign.ratePerVideo) : 0;
  const budget = campaign.budget != null ? Number(campaign.budget) : 0;

  if (ratePerVideo < CAMPAIGN_FIELD_LIMITS.MIN_RATE_PER_VIDEO_VALUE) {
    return CAMPAIGN_MESSAGES.STEP_4_INVALID_RATE_PER_VIDEO;
  }

  const slotCount = ResolvePerVideoSlotCount(budget, ratePerVideo);
  if (slotCount === null) {
    return CAMPAIGN_MESSAGES.STEP_4_INVALID_PER_VIDEO_BUDGET;
  }

  if (slotCount > CAMPAIGN_FIELD_LIMITS.MAX_VIDEO_SLOTS) {
    return CAMPAIGN_MESSAGES.REWARD_VIDEO_SLOTS_EXCEEDED;
  }

  if (typeof campaign.maxSubmissions === 'number' && campaign.maxSubmissions > slotCount) {
    return CAMPAIGN_MESSAGES.REWARD_MAX_SUBMISSIONS_EXCEEDS_SLOTS;
  }

  return null;
}

/**
 * Validates the query parameters for retrieving the campaigns list.
 * Validates page, limit, keyword search, filters (category, type, platform, status),
 * and sorting strategy.
 *
 * @param query - Raw query object from `req.query`.
 * @returns The parsed and typed `CampaignQueryInput` or an error message string when validation fails.
 */
export function ValidateCampaignQuery(query: unknown): CampaignQueryInput | string {
  const parseResult = campaignQuerySchema.safeParse(query);

  if (!parseResult.success) {
    const firstIssue = parseResult.error.issues[0];
    const errorMessage = firstIssue?.message ?? CAMPAIGN_MESSAGES.INVALID_QUERY_PARAMS;
    return errorMessage;
  }

  return parseResult.data;
}

/**
 * Validates the optional wallet payment confirmation payload (`expectedBudget`).
 *
 * @param body - Raw request body from `req.body`.
 * @returns Parsed `WalletPaymentInput` or a validation error string when invalid.
 */
export function ValidateWalletPaymentBody(body: unknown): WalletPaymentInput | string {
  const parseResult = walletPaymentSchema.safeParse(body);

  if (!parseResult.success) {
    const firstIssue = parseResult.error.issues[0];
    const errorMessage = firstIssue?.message ?? CAMPAIGN_MESSAGES.INVALID_REQUEST_BODY;
    return errorMessage;
  }

  return parseResult.data;
}

/**
 * Validates the manual bank transfer payment confirmation payload.
 *
 * @param body - Raw request body from `req.body`.
 * @returns The parsed `BankTransferPaymentInput` or an error message string when invalid.
 */
export function ValidateBankTransferPaymentBody(body: unknown): BankTransferPaymentInput | string {
  const parseResult = bankTransferPaymentSchema.safeParse(body);

  if (!parseResult.success) {
    const firstIssue = parseResult.error.issues[0];
    const errorMessage = firstIssue?.message ?? CAMPAIGN_MESSAGES.INVALID_REQUEST_BODY;
    return errorMessage;
  }

  return parseResult.data;
}

/**
 * Validates the admin payment verification action payload.
 * Requires rejectionReason if action is 'REJECT'.
 *
 * @param body - Raw request body from `req.body`.
 * @returns The parsed `AdminVerifyPaymentInput` or an error message string when invalid.
 */
export function ValidateAdminVerifyPaymentBody(body: unknown): AdminVerifyPaymentInput | string {
  const parseResult = adminVerifyPaymentSchema.safeParse(body);

  if (!parseResult.success) {
    const firstIssue = parseResult.error.issues[0];
    const errorMessage = firstIssue?.message ?? CAMPAIGN_MESSAGES.INVALID_REQUEST_BODY;
    return errorMessage;
  }

  if (parseResult.data.action === 'REJECT' && (!parseResult.data.rejectionReason || parseResult.data.rejectionReason.trim() === '')) {
    return CAMPAIGN_MESSAGES.REJECTION_REASON_REQUIRED;
  }

  return parseResult.data;
}

