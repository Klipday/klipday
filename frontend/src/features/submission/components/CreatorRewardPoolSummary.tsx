import { cn } from '@/lib/utils';
import type { CreatorRewardPoolSummaryProps } from '../types';
import { FormatCompactCount } from '../utils/submission-utils';

/**
 * Shows a creator's combined views across all approved videos of a campaign.
 * Rewards are paid on this pooled total, so the minimum and maximum views apply to it, not to single videos.
 *
 * @param props - Pooled views with the campaign minimum and maximum view thresholds.
 * @returns A single muted line describing the creator's pooled view progress.
 */
export function CreatorRewardPoolSummary({ rewardPool, className }: CreatorRewardPoolSummaryProps) {
  const pooledViewsLabel = FormatCompactCount(rewardPool.pooledViews);
  const isBelowMinimum = rewardPool.minViews > 0 && rewardPool.pooledViews < rewardPool.minViews;

  if (isBelowMinimum) {
    const minViewsLabel = FormatCompactCount(rewardPool.minViews);
    return (
      <p className={cn('text-xs text-muted-foreground tabular-nums', className)}>
        Total views kamu {pooledViewsLabel}, butuh {minViewsLabel} views dari semua video untuk mulai dibayar
      </p>
    );
  }

  if (rewardPool.maxViews !== null) {
    const maxViewsLabel = FormatCompactCount(rewardPool.maxViews);
    return (
      <p className={cn('text-xs text-muted-foreground tabular-nums', className)}>
        Total views kamu {pooledViewsLabel} dari maksimal {maxViewsLabel} views yang dibayar
      </p>
    );
  }

  return (
    <p className={cn('text-xs text-muted-foreground tabular-nums', className)}>
      Total views kamu {pooledViewsLabel} dari semua video yang disetujui
    </p>
  );
}
