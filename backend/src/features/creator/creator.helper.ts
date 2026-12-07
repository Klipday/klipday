import { SubmissionStatus } from '../../generated/prisma/enums.js';
import { CalculateTargetReward } from '../admin/admin.helper.js';

const POOLED_REWARD_STATUSES: ReadonlySet<SubmissionStatus> = new Set([
  SubmissionStatus.APPROVED,
  SubmissionStatus.POSTED,
  SubmissionStatus.VERIFIED,
]);

/**
 * Resolves the reward estimate shown to a creator for one submission.
 * Approved videos share their creator's view pool, so their stored earnings already hold the pooled
 * share (which can rightly be 0 while the pool is under the minimum or after the cap is filled).
 * Videos still awaiting review are not in the pool yet, so they show what their own views would earn,
 * capped by the campaign maximum but without the minimum, because the minimum applies to the pool total.
 *
 * @param submissionStatus - Lifecycle status of the submission.
 * @param earnings - Stored allocated earnings in whole Rupiah.
 * @param verifiedViews - Verified view count of the video.
 * @param maxViews - Campaign maximum total views per creator (0 means uncapped).
 * @param cpm - Campaign cost per 1,000 views in Rupiah.
 * @returns Estimated earnings in whole Rupiah.
 */
export function ResolveCreatorEstimatedEarnings(
  submissionStatus: SubmissionStatus,
  earnings: number,
  verifiedViews: number,
  maxViews: number,
  cpm: number,
): number {
  if (submissionStatus === SubmissionStatus.REJECTED) {
    return 0;
  }

  if (POOLED_REWARD_STATUSES.has(submissionStatus)) {
    return earnings;
  }

  if (earnings > 0) {
    return earnings;
  }

  const standaloneEstimate = CalculateTargetReward(verifiedViews, 0, maxViews, cpm);
  return standaloneEstimate;
}
