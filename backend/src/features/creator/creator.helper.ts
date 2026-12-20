import type { Prisma } from '../../generated/prisma/client.js';
import { RewardModel, SubmissionStatus } from '../../generated/prisma/enums.js';
import { CalculateTargetReward } from '../admin/admin.helper.js';

const POOLED_REWARD_STATUSES: ReadonlySet<SubmissionStatus> = new Set([
  SubmissionStatus.APPROVED,
  SubmissionStatus.POSTED,
  SubmissionStatus.VERIFIED,
]);

/**
 * Resolves the fixed price per video of a campaign, or null when it pays per views (CPM).
 *
 * @param rewardModel - The campaign's reward model.
 * @param ratePerVideo - Stored price per approved video.
 * @returns Price per video in whole Rupiah, or null for CPM campaigns.
 */
export function ResolveFixedVideoRate(
  rewardModel: RewardModel,
  ratePerVideo: Prisma.Decimal | number | null,
): number | null {
  if (rewardModel !== RewardModel.PER_VIDEO) {
    return null;
  }

  const rawRate = ratePerVideo !== null ? Number(ratePerVideo) : 0;
  const fixedRate = Number.isFinite(rawRate) ? Math.max(0, Math.floor(rawRate)) : 0;
  return fixedRate;
}

/**
 * Resolves the reward estimate shown to a creator for one submission.
 * Approved videos share their creator's view pool, so their stored earnings already hold the pooled
 * share (which can rightly be 0 while the pool is under the minimum or after the cap is filled).
 * Videos still awaiting review are not in the pool yet, so they show what their own views would earn,
 * capped by the campaign maximum but without the minimum, because the minimum applies to the pool total.
 * On per-video campaigns a video in review shows the fixed price it earns once approved.
 *
 * @param submissionStatus - Lifecycle status of the submission.
 * @param earnings - Stored allocated earnings in whole Rupiah.
 * @param verifiedViews - Verified view count of the video.
 * @param maxViews - Campaign maximum total views per creator (0 means uncapped).
 * @param cpm - Campaign cost per 1,000 views in Rupiah.
 * @param fixedVideoRate - Price per approved video on per-video campaigns, null for CPM campaigns.
 * @returns Estimated earnings in whole Rupiah.
 */
export function ResolveCreatorEstimatedEarnings(
  submissionStatus: SubmissionStatus,
  earnings: number,
  verifiedViews: number,
  maxViews: number,
  cpm: number,
  fixedVideoRate: number | null = null,
): number {
  if (submissionStatus === SubmissionStatus.REJECTED) {
    return 0;
  }

  if (POOLED_REWARD_STATUSES.has(submissionStatus)) {
    return earnings;
  }

  if (fixedVideoRate !== null) {
    return fixedVideoRate;
  }

  if (earnings > 0) {
    return earnings;
  }

  const standaloneEstimate = CalculateTargetReward(verifiedViews, 0, maxViews, cpm);
  return standaloneEstimate;
}
