import { randomBytes } from 'node:crypto';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.js';
import { CampaignStatus, RewardModel, Role, Status, SubmissionStatus } from '../../generated/prisma/enums.js';
import { prisma } from '../../utils/prisma.js';
import { ResolvePerVideoCapacity } from '../campaign/campaign.helper.js';
import {
  ADMIN_KYC_SELECT,
  ADMIN_TOPUP_SELECT,
  ADMIN_WITHDRAWAL_SELECT,
  CPM_SEN_DIVISOR,
  FIFO_SUBMISSION_ORDER_BY,
  FREEZE_REASON,
  SEN_PER_RUPIAH,
  type FreezeReasonType,
} from './admin.constants.js';
import type {
  AdminCampaignSettlementSummaryDto,
  AdminFifoSubmissionItemDto,
  AdminKycItemDto,
  AdminTopUpItemDto,
  AdminWithdrawalItemDto,
  FifoCampaignAllocationSummary,
  FifoSubmissionAllocationInput,
  FifoSubmissionAllocationResult,
  PooledRewardSubmissionInput,
  RewardAllocationCampaign,
  SettlementRewardFields,
} from './admin.types.js';

/**
 * Calculates the maximum eligible Rupiah reward for a single video submission
 * based on verified views, campaign minimum/maximum view thresholds, and CPM rate.
 * Uses exact BigInt Sen-scaled integer division to prevent IEEE-754 off-by-1-Rupiah rounding drift.
 *
 * @param verifiedViews - Current verified view count on the video.
 * @param minViews - Minimum views required before a clip becomes eligible for reward.
 * @param maxViews - Maximum views cap per clip (0 means uncapped).
 * @param cpm - Campaign cost per 1,000 views in Rupiah.
 * @returns Eligible target reward in whole Rupiah.
 */
export function CalculateTargetReward(
  verifiedViews: number,
  minViews: number,
  maxViews: number,
  cpm: number,
): number {
  if (!Number.isFinite(verifiedViews) || !Number.isFinite(cpm)) {
    return 0;
  }

  const safeViews = Math.max(0, Math.floor(verifiedViews));
  const safeMinViews = Number.isFinite(minViews) ? Math.max(0, Math.floor(minViews)) : 0;
  const safeMaxViews = Number.isFinite(maxViews) ? Math.max(0, Math.floor(maxViews)) : 0;
  const cpmInSen = Math.round(Math.max(0, cpm) * SEN_PER_RUPIAH);

  if (safeViews < safeMinViews || cpmInSen <= 0) {
    return 0;
  }

  const eligibleViews = safeMaxViews > 0 ? Math.min(safeViews, safeMaxViews) : safeViews;
  const targetRewardBigInt = (BigInt(eligibleViews) * BigInt(cpmInSen)) / CPM_SEN_DIVISOR;
  const roundedReward = Number(targetRewardBigInt);

  return Math.max(0, roundedReward);
}

/**
 * Calculates the minimum campaign budget in whole Rupiah required to fund at least one submission
 * reaching `minViews`, using exact BigInt Sen-scaled ceiling division to eliminate float rounding drift.
 *
 * @param minViews - Minimum views threshold configured for the campaign.
 * @param cpm - Campaign cost per 1,000 views in Rupiah.
 * @returns Minimum required Rupiah budget (rounded up to the nearest integer Rupiah).
 */
export function CalculateMinimumRequiredBudget(minViews: number, cpm: number): number {
  if (!Number.isFinite(minViews) || !Number.isFinite(cpm)) {
    return 0;
  }

  const safeMinViews = Math.max(0, Math.floor(minViews));
  const cpmInSen = Math.round(Math.max(0, cpm) * SEN_PER_RUPIAH);

  if (safeMinViews <= 0 || cpmInSen <= 0) {
    return 0;
  }

  const totalSenBigInt = BigInt(safeMinViews) * BigInt(cpmInSen);
  const roundedUpBigInt = (totalSenBigInt + CPM_SEN_DIVISOR - 1n) / CPM_SEN_DIVISOR;
  const minBudget = Number(roundedUpBigInt);

  return Math.max(0, minBudget);
}

/**
 * Splits each creator's pooled campaign reward into per-video targets.
 * All of a creator's eligible videos on a campaign share one view pool: the minimum views threshold
 * and the maximum views cap apply to the creator's total, not to each video. For example, with a
 * 10.000 view minimum, videos of 5.000, 3.000 and 2.000 views together earn the reward for 10.000 views.
 * Each video receives the reward for its slice of the capped cumulative pool in FIFO order, and because
 * the slices telescope, the per-video targets always add up exactly to the pooled reward.
 *
 * @param minViews - Minimum total views a creator needs before any of their videos earn.
 * @param maxViews - Maximum total views paid per creator (0 means uncapped).
 * @param cpm - Campaign cost per 1,000 views in Rupiah.
 * @param submissions - Eligible submissions ordered by `submittedAt ASC, createdAt ASC, id ASC`.
 * @returns Map of submission id to its pooled target reward in whole Rupiah.
 */
export function ComputeCreatorPooledTargets(
  minViews: number,
  maxViews: number,
  cpm: number,
  submissions: PooledRewardSubmissionInput[],
): Map<string, number> {
  const safeMinViews = Number.isFinite(minViews) ? Math.max(0, Math.floor(minViews)) : 0;
  const safeMaxViews = Number.isFinite(maxViews) ? Math.max(0, Math.floor(maxViews)) : 0;

  const totalViewsByCreator = new Map<string, number>();
  for (const sub of submissions) {
    const safeViews = Number.isFinite(sub.verifiedViews) ? Math.max(0, Math.floor(sub.verifiedViews)) : 0;
    const runningTotal = totalViewsByCreator.get(sub.creatorId) ?? 0;
    totalViewsByCreator.set(sub.creatorId, runningTotal + safeViews);
  }

  const cumulativeViewsByCreator = new Map<string, number>();
  const targetsById = new Map<string, number>();

  for (const sub of submissions) {
    const creatorTotalViews = totalViewsByCreator.get(sub.creatorId) ?? 0;
    if (creatorTotalViews < safeMinViews) {
      targetsById.set(sub.id, 0);
      continue;
    }

    const safeViews = Number.isFinite(sub.verifiedViews) ? Math.max(0, Math.floor(sub.verifiedViews)) : 0;
    const previousCumulative = cumulativeViewsByCreator.get(sub.creatorId) ?? 0;
    const nextCumulative = previousCumulative + safeViews;
    cumulativeViewsByCreator.set(sub.creatorId, nextCumulative);

    const cappedPrevious = safeMaxViews > 0 ? Math.min(previousCumulative, safeMaxViews) : previousCumulative;
    const cappedNext = safeMaxViews > 0 ? Math.min(nextCumulative, safeMaxViews) : nextCumulative;

    // Differencing rewards of the cumulative pool keeps Rupiah rounding exact across videos
    const rewardBefore = CalculateTargetReward(cappedPrevious, 0, 0, cpm);
    const rewardAfter = CalculateTargetReward(cappedNext, 0, 0, cpm);
    const videoTarget = Math.max(0, rewardAfter - rewardBefore);
    targetsById.set(sub.id, videoTarget);
  }

  return targetsById;
}

/**
 * Converts a stored Rupiah amount (Decimal, number or null) into a safe whole Rupiah number.
 *
 * @param value - Stored amount from Prisma.
 * @returns Non-negative whole Rupiah, 0 when missing or invalid.
 */
function ToWholeRupiah(value: Prisma.Decimal | number | null | undefined): number {
  const rawValue = value !== null && value !== undefined ? Number(value) : 0;
  const wholeRupiah = Number.isFinite(rawValue) ? Math.max(0, Math.floor(rawValue)) : 0;
  return wholeRupiah;
}

/**
 * Runs the two-pass budget FIFO over precomputed per-video targets.
 * Pass 1 keeps already-allocated earnings that still fit their target and the budget; pass 2 hands any
 * remaining or freed-up budget (e.g. after a disqualification) down the queue (#1 -> #N) to unpaid targets.
 *
 * @param budget - Total campaign budget locked in escrow.
 * @param submissions - Approved submissions ordered by `submittedAt ASC, createdAt ASC, id ASC`.
 * @param targetsById - Target reward per submission id in whole Rupiah.
 * @returns Detailed per-submission allocations, total allocated creator rewards, and unspent brand refund.
 */
function AllocateTargetsFifo(
  budget: number,
  submissions: FifoSubmissionAllocationInput[],
  targetsById: ReadonlyMap<string, number>,
): FifoCampaignAllocationSummary {
  const safeBudget = Number.isFinite(budget) ? Math.max(0, Math.floor(budget)) : 0;
  let remainingBudget = safeBudget;

  // Pass 1: Take each clip's target and preserve valid already-allocated earnings within budget
  const firstPassItems = submissions.map((sub) => {
    const targetEarnings = targetsById.get(sub.id) ?? 0;
    const sanitizedCurrent = Number.isFinite(sub.currentEarnings)
      ? Math.max(0, Math.floor(sub.currentEarnings))
      : 0;
    const preservedEarnings = Math.min(sanitizedCurrent, targetEarnings, remainingBudget);
    remainingBudget = Math.max(0, remainingBudget - preservedEarnings);

    const item = {
      id: sub.id,
      verifiedViews: sub.verifiedViews,
      targetEarnings,
      baseEarnings: preservedEarnings,
    };
    return item;
  });

  // Pass 2: Distribute any remaining or reshuffled budget pool strictly in FIFO order (#1 -> #N)
  const allocations: FifoSubmissionAllocationResult[] = firstPassItems.map((item) => {
    const unpaidGap = Math.max(0, item.targetEarnings - item.baseEarnings);
    const additionalAllocation = Math.min(unpaidGap, remainingBudget);
    const allocatedEarnings = item.baseEarnings + additionalAllocation;
    remainingBudget = Math.max(0, remainingBudget - additionalAllocation);

    const unpaidShortfall = Math.max(0, item.targetEarnings - allocatedEarnings);
    const isCappedByBudget = unpaidShortfall > 0;

    const result: FifoSubmissionAllocationResult = {
      id: item.id,
      verifiedViews: item.verifiedViews,
      targetEarnings: item.targetEarnings,
      allocatedEarnings,
      unpaidShortfall,
      isCappedByBudget,
    };
    return result;
  });

  const totalAllocated = Math.max(0, safeBudget - remainingBudget);
  const remainingRefund = remainingBudget;

  const summary: FifoCampaignAllocationSummary = {
    allocations,
    totalAllocated,
    remainingRefund,
  };

  return summary;
}

/**
 * Computes FIFO reward allocations across approved submissions of a CPM campaign.
 * Each video's target comes from its creator's pooled reward (see `ComputeCreatorPooledTargets`).
 * Preserves previously locked incremental earnings first, then distributes any available
 * or freed-up campaign budget (e.g. after a disqualification reshuffle) strictly in FIFO order (#1 -> #N)
 * to submissions that have unpaid eligible views.
 *
 * @param budget - Total campaign budget locked in escrow.
 * @param minViews - Minimum total views per creator for the campaign.
 * @param maxViews - Maximum total views paid per creator for the campaign.
 * @param cpm - Campaign CPM rate in Rupiah.
 * @param submissions - Approved submissions ordered by `submittedAt ASC, createdAt ASC, id ASC`.
 * @returns Detailed per-submission allocations, total allocated creator rewards, and unspent brand refund.
 */
export function ComputeCampaignFifoAllocations(
  budget: number,
  minViews: number,
  maxViews: number,
  cpm: number,
  submissions: FifoSubmissionAllocationInput[],
): FifoCampaignAllocationSummary {
  const pooledTargets = ComputeCreatorPooledTargets(minViews, maxViews, cpm, submissions);
  const summary = AllocateTargetsFifo(budget, submissions, pooledTargets);
  return summary;
}

/**
 * Computes the target reward of each eligible submission for either reward model.
 * Per-video campaigns pay the fixed price for every approved video, whatever its views; CPM campaigns
 * split each creator's pooled view reward across their videos.
 *
 * @param campaign - Reward model, rates and view thresholds of the campaign.
 * @param submissions - Eligible submissions ordered by `submittedAt ASC, createdAt ASC, id ASC`.
 * @returns Map of submission id to its target reward in whole Rupiah.
 */
export function ComputeCampaignRewardTargets(
  campaign: RewardAllocationCampaign,
  submissions: PooledRewardSubmissionInput[],
): Map<string, number> {
  if (campaign.rewardModel === RewardModel.PER_VIDEO) {
    const ratePerVideo = ToWholeRupiah(campaign.ratePerVideo);
    const fixedTargets = new Map(submissions.map((sub) => [sub.id, ratePerVideo]));
    return fixedTargets;
  }

  const cpm = ToWholeRupiah(campaign.cpm);
  const minViews = campaign.minViews ?? 0;
  const maxViews = campaign.maxViews ?? 0;
  const pooledTargets = ComputeCreatorPooledTargets(minViews, maxViews, cpm, submissions);
  return pooledTargets;
}

/**
 * Computes reward allocations for any campaign, branching on its reward model. This is the only entry
 * point settlement, disqualification, the admin dashboard and the daily cron may use, so a per-video
 * campaign is never run through the CPM view formula (which would value its videos at Rp0).
 *
 * @param campaign - Budget, reward model, rates and view thresholds of the campaign.
 * @param submissions - Approved submissions ordered by `submittedAt ASC, createdAt ASC, id ASC`.
 * @returns Detailed per-submission allocations, total allocated creator rewards, and unspent brand refund.
 */
export function ComputeCampaignRewardAllocations(
  campaign: RewardAllocationCampaign,
  submissions: FifoSubmissionAllocationInput[],
): FifoCampaignAllocationSummary {
  const budget = ToWholeRupiah(campaign.budget);
  const targetsById = ComputeCampaignRewardTargets(campaign, submissions);
  const summary = AllocateTargetsFifo(budget, submissions, targetsById);
  return summary;
}

/**
 * Resolves the reward display fields shared by settlement cards and summaries.
 *
 * @param campaign - Budget, reward model and per-video price of the campaign.
 * @returns Reward model (CPM when unset), per-video price and total slots (null on CPM campaigns).
 */
export function ResolveSettlementRewardFields(campaign: RewardAllocationCampaign): SettlementRewardFields {
  const rewardModel = campaign.rewardModel ?? RewardModel.CPM;
  const capacity = ResolvePerVideoCapacity(campaign);
  const ratePerVideo = rewardModel === RewardModel.PER_VIDEO ? ToWholeRupiah(campaign.ratePerVideo) : null;
  const fields: SettlementRewardFields = {
    rewardModel,
    ratePerVideo,
    videoSlots: capacity ? capacity.videoSlots : null,
  };
  return fields;
}

/**
 * Determines the settlement freeze classification for a campaign based on its lifecycle status,
 * budget consumption, and end date.
 *
 * @param campaignStatus - Current lifecycle status of the campaign.
 * @param budget - Total campaign budget in Rupiah.
 * @param allocatedEarnings - Total allocated/estimated earnings across approved submissions.
 * @param endDate - Campaign expiration timestamp.
 * @param now - Reference current timestamp.
 * @returns Freeze reason enum value.
 */
export function DetermineCampaignFreezeReason(
  campaignStatus: CampaignStatus,
  budget: number,
  allocatedEarnings: number,
  endDate: Date | null,
  now: Date,
): FreezeReasonType {
  if (campaignStatus === CampaignStatus.FINISHED) {
    return FREEZE_REASON.FINISHED;
  }

  if (budget > 0 && allocatedEarnings >= budget) {
    return FREEZE_REASON.BUDGET_FULL;
  }

  if (endDate && endDate.getTime() <= now.getTime()) {
    return FREEZE_REASON.EXPIRED;
  }

  return FREEZE_REASON.ACTIVE_RUNNING;
}

/**
 * Generates a unique transaction reference code for settlement ledger entries (e.g. TXN-XXXXXX-XXXX).
 *
 * @param sequenceIndex - Optional index to disambiguate multiple transactions generated in the same millisecond.
 * @returns Formatted reference code string.
 */
export function GenerateSettlementTransactionRefCode(sequenceIndex = 0): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const randomSuffix = randomBytes(3).toString('hex').toUpperCase();
  const indexSuffix = sequenceIndex > 0 ? `-${sequenceIndex}` : '';
  const refCode = `TXN-${timestamp}-${randomSuffix}${indexSuffix}`;
  return refCode;
}

export type AdminTopUpRecordFromDb = Prisma.TopUpRequestGetPayload<{
  select: typeof ADMIN_TOPUP_SELECT;
}>;

/**
 * Maps a Prisma top-up database record selected with ADMIN_TOPUP_SELECT into a strictly-typed AdminTopUpItemDto.
 * Ensures numerical amounts are cast from Prisma.Decimal to numbers.
 *
 * @param record - Top-up record from database.
 * @returns Serialized AdminTopUpItemDto contract.
 */
export function MapAdminTopUpToDto(record: AdminTopUpRecordFromDb): AdminTopUpItemDto {
  const item: AdminTopUpItemDto = {
    id: record.id,
    referenceCode: record.referenceCode,
    walletId: record.wallet.id,
    amount: Number(record.amount),
    uniqueCode: record.uniqueCode,
    totalPayable: Number(record.totalPayable),
    destinationBank: record.destinationBank,
    destinationAccount: record.destinationAccount,
    destinationHolderName: record.destinationHolderName,
    senderBank: record.senderBank,
    senderAccountName: record.senderAccountName,
    transferProofUrl: record.transferProofUrl,
    status: record.status,
    rejectionReason: record.rejectionReason,
    verifiedAt: record.verifiedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    brand: {
      id: record.wallet.account.brand?.id ?? '',
      companyName: record.wallet.account.brand?.companyName ?? 'Brand',
      logoUrl: record.wallet.account.brand?.logoUrl ?? null,
      email: record.wallet.account.email,
    },
  };

  return item;
}

export type AdminWithdrawalRecordFromDb = Prisma.PayoutRequestGetPayload<{
  select: typeof ADMIN_WITHDRAWAL_SELECT;
}>;

/**
 * Maps a Prisma payout request record selected with ADMIN_WITHDRAWAL_SELECT into a strictly-typed AdminWithdrawalItemDto.
 * Converts numerical amounts from Prisma.Decimal to numbers, normalizes requester profile (Brand vs Creator),
 * and structures the payout destination account snapshot.
 *
 * @param record - Payout request database record.
 * @returns Serialized AdminWithdrawalItemDto contract.
 */
export function MapAdminWithdrawalToDto(
  record: AdminWithdrawalRecordFromDb,
): AdminWithdrawalItemDto {
  const account = record.wallet.account;
  const isBrand = account.role === Role.BRAND;
  const displayName = isBrand
    ? (account.brand?.companyName || 'Brand')
    : (account.creator?.fullName || 'Kreator');
  const avatarUrl = isBrand
    ? (account.brand?.logoUrl ?? null)
    : (account.creator?.avatarUrl ?? null);

  const item: AdminWithdrawalItemDto = {
    id: record.id,
    referenceCode: record.referenceCode,
    walletId: record.walletId,
    amount: Number(record.amount),
    accountProvider: record.accountProvider,
    accountNumber: record.accountNumber,
    accountHolderName: record.accountHolderName,
    payoutStatus: record.payoutStatus,
    rejectionReason: record.rejectionReason,
    transferProofUrl: record.transferProofUrl,
    adminNote: record.adminNote,
    cancellationRequestedAt: record.cancellationRequestedAt,
    cancellationReason: record.cancellationReason,
    processedAt: record.processedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    user: {
      id: account.id,
      email: account.email,
      role: account.role,
      displayName,
      avatarUrl,
    },
    payoutAccount: record.payoutAccount
      ? {
          id: record.payoutAccount.id,
          accountType: record.payoutAccount.accountType,
          provider: record.payoutAccount.provider,
          accountNumber: record.payoutAccount.accountNumber,
          accountHolderName: record.payoutAccount.accountHolderName,
          proofUrl: record.payoutAccount.proofUrl,
          verificationStatus: record.payoutAccount.verificationStatus,
        }
      : null,
  };

  return item;
}

export type AdminKycRecordFromDb = Prisma.BrandPayoutAccountGetPayload<{
  select: typeof ADMIN_KYC_SELECT;
}>;

/**
 * Maps a Prisma payout account record selected with ADMIN_KYC_SELECT into a strictly-typed AdminKycItemDto.
 * Normalizes requester profile attributes (displayName, phoneNumber, avatarUrl) across Brand and Creator roles.
 *
 * @param record - Payout account database record with nested wallet and account profile.
 * @returns Serialized AdminKycItemDto contract.
 */
export function MapAdminKycToDto(record: AdminKycRecordFromDb): AdminKycItemDto {
  const account = record.wallet.account;
  const isBrand = account.role === Role.BRAND;
  const displayName = isBrand
    ? (account.brand?.companyName || 'Brand')
    : (account.creator?.fullName || 'Kreator');
  const phoneNumber = isBrand
    ? (account.brand?.phoneNumber ?? null)
    : (account.creator?.phoneNumber ?? null);
  const avatarUrl = isBrand
    ? (account.brand?.logoUrl ?? null)
    : (account.creator?.avatarUrl ?? null);

  const item: AdminKycItemDto = {
    id: record.id,
    walletId: record.walletId,
    accountType: record.accountType,
    provider: record.provider,
    accountNumber: record.accountNumber,
    accountHolderName: record.accountHolderName,
    proofUrl: record.proofUrl,
    isPrimary: record.isPrimary,
    verificationStatus: record.verificationStatus,
    rejectionReason: record.rejectionReason,
    verifiedAt: record.verifiedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    user: {
      id: account.id,
      email: account.email,
      role: account.role,
      displayName,
      phoneNumber,
      avatarUrl,
    },
  };

  return item;
}

/**
 * Computes alternative Indonesian phone/e-wallet number representations (`08...` <-> `628...`)
 * when an admin searches by phone or e-wallet number, bridging normalized `628...` profile phones
 * with `08...` or `628...` e-wallet account numbers.
 *
 * @param rawSearch - Trimmed search query entered by the admin.
 * @returns Array of distinct normalized phone variants (excluding `rawSearch` itself).
 */
export function BuildKycPhoneSearchVariants(rawSearch: string): string[] {
  const sanitized = rawSearch.replace(/[\s+-]/g, '');
  const variants = new Set<string>();

  if (/^08\d+$/.test(sanitized)) {
    variants.add(sanitized);
    variants.add(`62${sanitized.slice(1)}`);
  } else if (/^628\d+$/.test(sanitized)) {
    variants.add(sanitized);
    variants.add(`0${sanitized.slice(2)}`);
  }

  variants.delete(rawSearch);
  const result = Array.from(variants);
  return result;
}

/**
 * Determines whether a payout account holder name differs significantly from the profile's registered name.
 * Normalizes strings by lowercasing, trimming, and stripping punctuation and company prefixes.
 *
 * @param holderName - Account holder name on passbook or e-wallet profile.
 * @param profileName - Registered brand company name or creator full name.
 * @returns True if there is a likely mismatch between holder and profile name.
 */
export function CheckHolderNameMismatch(holderName: string, profileName: string): boolean {
  const cleanHolder = holderName.toLowerCase().replace(/^(pt|cv)\.?\s+/i, '').replace(/[^a-z0-9]/g, '');
  const cleanProfile = profileName.toLowerCase().replace(/^(pt|cv)\.?\s+/i, '').replace(/[^a-z0-9]/g, '');

  if (!cleanHolder || !cleanProfile) {
    return false;
  }

  if (
    cleanHolder === cleanProfile ||
    cleanHolder.includes(cleanProfile) ||
    cleanProfile.includes(cleanHolder)
  ) {
    return false;
  }

  // Token-based matching: handles reordered words (e.g. "Santoso Budi" vs "Budi Santoso")
  const holderTokens = holderName
    .toLowerCase()
    .replace(/^(pt|cv)\.?\s+/i, '')
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3);
  const profileTokens = profileName
    .toLowerCase()
    .replace(/^(pt|cv)\.?\s+/i, '')
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3);

  const hasSharedSignificantToken = holderTokens.some((ht) =>
    profileTokens.some((pt) => ht === pt || ht.includes(pt) || pt.includes(ht)),
  );

  if (hasSharedSignificantToken) {
    return false;
  }

  return true;
}

/**
 * Builds the complete FIFO settlement summary and ledger breakdown for a specific campaign.
 *
 * @param campaignId - Target campaign UUID.
 * @param db - Prisma client or active transaction client.
 * @returns Populated AdminCampaignSettlementSummaryDto, or null if campaign does not exist.
 */
export async function BuildCampaignSettlementSummaryById(
  campaignId: string,
  db: PrismaClient | Prisma.TransactionClient = prisma,
): Promise<AdminCampaignSettlementSummaryDto | null> {
  const campaignLookupQuery = {
    where: {
      id: campaignId,
      status: Status.ACTIVE,
      brand: { status: Status.ACTIVE },
    },
    select: {
      id: true,
      title: true,
      campaignStatus: true,
      rewardModel: true,
      ratePerVideo: true,
      cpm: true,
      minViews: true,
      maxViews: true,
      budget: true,
      endDate: true,
      lastMetricsSyncedAt: true,
      finalSnapshotSyncedAt: true,
      brand: {
        select: {
          id: true,
          companyName: true,
          logoUrl: true,
        },
      },
      submissions: {
        where: {
          status: Status.ACTIVE,
          submissionStatus: { not: SubmissionStatus.JOINED },
        },
        orderBy: FIFO_SUBMISSION_ORDER_BY,
        select: {
          id: true,
          creatorId: true,
          liveVideoUrl: true,
          thumbnailUrl: true,
          videoCaption: true,
          submissionStatus: true,
          reviewNote: true,
          verifiedViews: true,
          earnings: true,
          lastMetricsSyncedAt: true,
          syncFailureStreak: true,
          lastSyncError: true,
          submittedAt: true,
          createdAt: true,
          creator: {
            select: {
              id: true,
              fullName: true,
              avatarUrl: true,
            },
          },
          socialAccount: {
            select: {
              username: true,
            },
          },
        },
      },
    },
  };

  const campaign = await db.campaign.findFirst(campaignLookupQuery);

  if (!campaign) {
    return null;
  }

  const budget = Number(campaign.budget ?? 0);
  const cpm = Number(campaign.cpm ?? 0);
  const minViews = campaign.minViews ?? 0;
  const maxViews = campaign.maxViews ?? 0;

  // Separate active approved/verified submissions for FIFO allocation from rejected/pending ones
  const approvedSubmissions = campaign.submissions.filter(
    (sub) => sub.submissionStatus === SubmissionStatus.APPROVED,
  );
  const verifiedSubmissions = campaign.submissions.filter(
    (sub) => sub.submissionStatus === SubmissionStatus.VERIFIED,
  );
  const pendingSubmissions = campaign.submissions.filter(
    (sub) =>
      sub.submissionStatus === SubmissionStatus.PENDING_REVIEW ||
      sub.submissionStatus === SubmissionStatus.REVISION_REQUESTED,
  );
  const disqualifiedSubmissions = campaign.submissions.filter(
    (sub) => sub.submissionStatus === SubmissionStatus.REJECTED,
  );

  const fifoInputs: FifoSubmissionAllocationInput[] = approvedSubmissions.map((sub) => ({
    id: sub.id,
    creatorId: sub.creatorId,
    verifiedViews: sub.verifiedViews,
    currentEarnings: Number(sub.earnings ?? 0),
  }));

  const fifoSummary = ComputeCampaignRewardAllocations(campaign, fifoInputs);
  const rewardFields = ResolveSettlementRewardFields(campaign);

  const allocationById = new Map(
    fifoSummary.allocations.map((alloc) => [alloc.id, alloc]),
  );

  const verifiedCreatorRewards = verifiedSubmissions.reduce(
    (sum, sub) => sum + Math.floor(Number(sub.earnings ?? 0)),
    0,
  );

  const isFinished = campaign.campaignStatus === CampaignStatus.FINISHED;
  const allocatedCreatorRewards = isFinished
    ? verifiedCreatorRewards
    : fifoSummary.totalAllocated;
  const brandRefundAmount = Math.max(0, Math.floor(budget) - allocatedCreatorRewards);

  const now = new Date();
  const freezeReason = DetermineCampaignFreezeReason(
    campaign.campaignStatus,
    budget,
    allocatedCreatorRewards,
    campaign.endDate,
    now,
  );

  const pooledEligibleSubmissions = campaign.submissions.filter(
    (sub) =>
      sub.submissionStatus === SubmissionStatus.APPROVED ||
      sub.submissionStatus === SubmissionStatus.VERIFIED,
  );
  const pooledTargetsById = ComputeCampaignRewardTargets(campaign, pooledEligibleSubmissions);

  let activeFifoSequence = 0;
  let flaggedSubmissionsCount = 0;

  const submissionItems: AdminFifoSubmissionItemDto[] = campaign.submissions.map((sub) => {
    const isEligibleFifoQueueMember =
      sub.submissionStatus === SubmissionStatus.APPROVED ||
      sub.submissionStatus === SubmissionStatus.VERIFIED;

    if (isEligibleFifoQueueMember) {
      activeFifoSequence += 1;
    }

    const fifoOrder = isEligibleFifoQueueMember ? activeFifoSequence : null;
    const rawTarget = pooledTargetsById.get(sub.id) ?? 0;
    const allocation = allocationById.get(sub.id);

    const subAllocated =
      sub.submissionStatus === SubmissionStatus.VERIFIED
        ? Math.floor(Number(sub.earnings ?? 0))
        : allocation
          ? allocation.allocatedEarnings
          : 0;

    const unpaidShortfall = isEligibleFifoQueueMember
      ? Math.max(0, rawTarget - subAllocated)
      : 0;
    const isCappedByBudget = isEligibleFifoQueueMember && unpaidShortfall > 0;

    const syncFailureStreak = sub.syncFailureStreak ?? 0;
    const lastSyncError = sub.lastSyncError ?? null;
    const isFlaggedUnavailable =
      sub.submissionStatus === SubmissionStatus.APPROVED &&
      syncFailureStreak > 0 &&
      Boolean(lastSyncError);

    if (isFlaggedUnavailable) {
      flaggedSubmissionsCount += 1;
    }

    const item: AdminFifoSubmissionItemDto = {
      id: sub.id,
      fifoOrder,
      creatorId: sub.creatorId,
      creatorName: sub.creator.fullName,
      creatorAvatarUrl: sub.creator.avatarUrl,
      socialUsername: sub.socialAccount?.username ?? null,
      liveVideoUrl: sub.liveVideoUrl,
      thumbnailUrl: sub.thumbnailUrl,
      videoCaption: sub.videoCaption,
      submissionStatus: sub.submissionStatus,
      reviewNote: sub.reviewNote,
      verifiedViews: sub.verifiedViews,
      allocatedEarnings: subAllocated,
      targetEarnings: rawTarget,
      unpaidShortfall,
      isCappedByBudget,
      lastMetricsSyncedAt: sub.lastMetricsSyncedAt ?? null,
      syncFailureStreak,
      lastSyncError,
      isFlaggedUnavailable,
      submittedAt: sub.submittedAt,
      createdAt: sub.createdAt,
    };

    return item;
  });

  const canFinalize =
    campaign.campaignStatus === CampaignStatus.ACTIVE &&
    (freezeReason === FREEZE_REASON.BUDGET_FULL ||
      freezeReason === FREEZE_REASON.EXPIRED);

  const summaryDto: AdminCampaignSettlementSummaryDto = {
    campaignId: campaign.id,
    title: campaign.title ?? 'Kampanye Tanpa Judul',
    campaignStatus: campaign.campaignStatus,
    freezeReason,
    rewardModel: rewardFields.rewardModel,
    cpm,
    minViews,
    maxViews,
    ratePerVideo: rewardFields.ratePerVideo,
    videoSlots: rewardFields.videoSlots,
    budget,
    allocatedCreatorRewards,
    verifiedCreatorRewards,
    brandRefundAmount,
    canFinalize,
    pendingReviewCount: pendingSubmissions.length,
    approvedCount: approvedSubmissions.length,
    verifiedCount: verifiedSubmissions.length,
    disqualifiedCount: disqualifiedSubmissions.length,
    flaggedSubmissionsCount,
    lastMetricsSyncedAt: campaign.lastMetricsSyncedAt ?? null,
    finalSnapshotSyncedAt: campaign.finalSnapshotSyncedAt ?? null,
    endDate: campaign.endDate,
    brand: {
      id: campaign.brand.id,
      companyName: campaign.brand.companyName,
      logoUrl: campaign.brand.logoUrl,
    },
    submissions: submissionItems,
  };

  return summaryDto;
}


