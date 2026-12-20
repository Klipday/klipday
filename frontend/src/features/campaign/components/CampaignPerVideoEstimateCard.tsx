import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { CampaignPerVideoEstimateCardProps } from '../types';
import { FormatNumber, FormatRupiah } from '../utils';

/**
 * Live summary under the per-video Step 4 form: the budget the brand pays, how many videos it buys,
 * the fewest creators needed to fill every slot, and the campaign duration.
 *
 * @param props - Calculated per-video projections and optional className.
 * @returns The rendered per-video summary card.
 */
export function CampaignPerVideoEstimateCard({ projections, className }: CampaignPerVideoEstimateCardProps) {
  const budgetLabel = FormatRupiah(projections.totalBudget);
  const slotsLabel = projections.videoSlots > 0 ? `${FormatNumber(projections.videoSlots)} video` : '-';
  const creatorsLabel = projections.minCreators !== null ? `${FormatNumber(projections.minCreators)} kreator` : 'Tanpa batas';
  const durationLabel = projections.durationDays > 0 ? `${projections.durationDays} hari` : '-';

  const stats = [
    { label: 'Total Anggaran', value: budgetLabel, subtext: 'harga per video dikali jumlah video' },
    { label: 'Video Dibayar', value: slotsLabel, subtext: 'slot untuk video yang disetujui' },
    { label: 'Kreator Minimal', value: creatorsLabel, subtext: 'agar semua slot terisi' },
    { label: 'Durasi Kampanye', value: durationLabel, subtext: 'periode aktif promosi' },
  ];

  return (
    <Card className={cn('border-border/60 bg-muted/20 shadow-xs', className)}>
      <CardContent className="p-4 sm:p-5 space-y-3.5">
        <h4 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Ringkasan Anggaran</h4>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="min-w-0 overflow-hidden space-y-1 rounded-lg border border-border/40 bg-background/80 p-3">
              <span className="text-xs text-muted-foreground block truncate">{stat.label}</span>
              <p className="text-lg font-semibold text-foreground tracking-tight tabular-nums truncate" title={stat.value}>
                {stat.value}
              </p>
              <span className="text-[11px] text-muted-foreground/80 block truncate">{stat.subtext}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
