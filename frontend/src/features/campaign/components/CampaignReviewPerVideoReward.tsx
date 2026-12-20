import { CalendarIcon, PenIcon } from '@solar-icons/react/linear';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { CampaignReviewPerVideoRewardProps } from '../types';
import { FormatDateRange, FormatNumber, FormatRupiah } from '../utils';

/**
 * Section 4 review card for per-video campaigns: price per video, number of paid videos,
 * total budget, per-creator limit, and the campaign schedule.
 *
 * @param props - Campaign data, calculated per-video projections, and edit handler.
 * @returns The rendered per-video reward review card element.
 */
export function CampaignReviewPerVideoReward({ campaign, projections, onEdit }: CampaignReviewPerVideoRewardProps) {
  const rateValue = campaign.ratePerVideo != null ? Number(campaign.ratePerVideo) : null;
  const submissionLimitDisplay =
    campaign.maxSubmissions === null ? 'Tanpa batas' : `${campaign.maxSubmissions ?? 1} video`;
  const creatorsDisplay = projections.minCreators !== null ? `${FormatNumber(projections.minCreators)} kreator` : '-';

  const metrics = [
    { label: 'Harga per Video', value: FormatRupiah(rateValue), subtext: 'per video disetujui' },
    { label: 'Video Dibayar', value: `${FormatNumber(projections.videoSlots)} video`, subtext: 'slot tersedia' },
    { label: 'Total Anggaran', value: FormatRupiah(projections.totalBudget), subtext: 'sistem dana aman' },
    { label: 'Batas per Kreator', value: submissionLimitDisplay, subtext: `minimal ${creatorsDisplay}` },
  ];

  const dateRangeDisplay = FormatDateRange(campaign.startDate, campaign.endDate);

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-sm sm:text-base font-semibold tracking-tight">4. Hadiah & Anggaran</CardTitle>
          <CardDescription className="text-xs text-muted-foreground">Harga per video, jumlah slot, serta jadwal tayang</CardDescription>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onEdit}
          className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <PenIcon className="size-3.5" />
          Ubah
        </Button>
      </CardHeader>

      <CardContent className="space-y-5 pt-1">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {metrics.map((metric) => (
            <div key={metric.label} className="min-w-0 overflow-hidden rounded-lg border border-border/40 bg-background/80 p-3 space-y-0.5">
              <span className="text-xs text-muted-foreground block truncate">{metric.label}</span>
              <p className="text-lg font-semibold text-foreground tracking-tight tabular-nums truncate" title={metric.value}>
                {metric.value}
              </p>
              <span className="text-[11px] text-muted-foreground/80 block truncate">{metric.subtext}</span>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-border/40 bg-muted/20 p-3.5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CalendarIcon className="size-3.5" />
            <span>Periode & Jadwal Kampanye</span>
          </div>
          <p className="text-sm sm:text-base font-medium text-foreground">{dateRangeDisplay}</p>
          <p className="text-xs text-muted-foreground">
            Durasi aktif: <span className="font-semibold text-foreground">{projections.durationDays} hari</span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
