import { cn } from '@/lib/utils';
import { FormatRupiah } from '@/features/campaign/utils';
import type { CreatorRewardPoolSummaryProps } from '../types';
import { FormatCompactCount } from '../utils/submission-utils';

/**
 * Shows a creator's reward progress on a campaign. On CPM campaigns that is the combined views across all
 * approved videos, because the minimum and maximum views apply to that pooled total, not to single videos.
 * On per-video campaigns each approved video earns the fixed price, so it shows the approved count instead.
 *
 * @param props - The creator's reward pool for this campaign.
 * @returns A single muted line describing the creator's reward progress.
 */
export function CreatorRewardPoolSummary({ rewardPool, className }: CreatorRewardPoolSummaryProps) {
  if (rewardPool.rewardModel === 'PER_VIDEO') {
    const approvedVideos = rewardPool.approvedVideos ?? 0;
    const rateLabel = FormatRupiah(Number(rewardPool.ratePerVideo ?? 0));
    const earningsLabel = FormatRupiah(Number(rewardPool.earnings));
    return (
      <p className={cn('text-xs text-muted-foreground tabular-nums', className)}>
        {approvedVideos > 0
          ? `${approvedVideos} video disetujui, total ${earningsLabel}`
          : `Setiap video yang disetujui dibayar ${rateLabel}`}
      </p>
    );
  }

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
