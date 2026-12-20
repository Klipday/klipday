import { useState } from 'react';
import { DangerTriangleIcon, RestartIcon } from '@solar-icons/react/linear';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  UseAdminCampaignSettlementSummaryQuery,
  UseDisqualifySettlementSubmissionMutation,
  UseFinalizeCampaignSettlementMutation,
  UseTriggerCampaignMetricsSyncMutation,
} from '../hooks';
import type {
  AdminCampaignSettlementViewProps,
  AdminFifoSubmissionItemDto,
} from '../types';
import {
  FormatRupiah,
  FormatSubmissionTimestamp,
  GetFreezeReasonLabel,
} from '../utils/formatters';
import { AdminDisqualifySubmissionDialog } from './AdminDisqualifySubmissionDialog';
import { AdminFifoSubmissionRow } from './AdminFifoSubmissionRow';
import { AdminFinalizeSettlementDialog } from './AdminFinalizeSettlementDialog';

/**
 * Admin Settlement & Disqualification panel rendered on Campaign Detail
 * (`/campaigns/:id?tab=admin-submissions`).
 * Presents a minimalist 4-cell hairline-divided settlement strip and the submission queue.
 *
 * @param props - Component props containing campaignId and optional className.
 * @returns The rendered admin campaign settlement panel.
 */
export function AdminCampaignSettlementView({
  campaignId,
  className,
}: AdminCampaignSettlementViewProps) {
  const {
    data: summary,
    isLoading,
    isError,
    error,
    refetch,
  } = UseAdminCampaignSettlementSummaryQuery(campaignId);

  const disqualifyMutation = UseDisqualifySettlementSubmissionMutation();
  const finalizeMutation = UseFinalizeCampaignSettlementMutation();
  const syncMutation = UseTriggerCampaignMetricsSyncMutation();

  const [targetDisqualifySub, setTargetDisqualifySub] =
    useState<AdminFifoSubmissionItemDto | null>(null);
  const [isFinalizeDialogOpen, setIsFinalizeDialogOpen] = useState(false);

  const HandleRequestDisqualify = (submission: AdminFifoSubmissionItemDto) => {
    setTargetDisqualifySub(submission);
  };

  const HandleConfirmDisqualify = (reviewNote: string) => {
    if (!targetDisqualifySub || !campaignId) {
      return;
    }

    disqualifyMutation.mutate(
      {
        submissionId: targetDisqualifySub.id,
        campaignId,
        reviewNote,
      },
      {
        onSuccess: () => {
          setTargetDisqualifySub(null);
        },
      },
    );
  };

  const HandleConfirmFinalize = () => {
    if (!campaignId) {
      return;
    }
    finalizeMutation.mutate(campaignId, {
      onSuccess: () => {
        setIsFinalizeDialogOpen(false);
      },
    });
  };

  if (isLoading) {
    return (
      <div className={cn('space-y-6', className)}>
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border/60 bg-border/50 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="bg-card px-5 py-4.5 space-y-2.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-7 w-32" />
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-border/60 bg-card divide-y divide-border/40">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="p-5 flex items-center justify-between">
              <div className="space-y-2">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-60" />
              </div>
              <Skeleton className="h-8 w-28" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError || !summary) {
    const errorMsg =
      error instanceof Error ? error.message : 'Gagal memuat data settlement kampanye.';
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center">
        <p className="text-sm font-medium text-foreground">{errorMsg}</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="mt-3 h-8 text-xs"
        >
          Muat Ulang
        </Button>
      </div>
    );
  }

  const isSettled = summary.campaignStatus === 'FINISHED';
  const isPerVideo = summary.rewardModel === 'PER_VIDEO';
  const disqualifyOutcomeText = isPerVideo
    ? 'Video lain tetap dibayar sesuai harga per video, slot yang kosong terbuka lagi untuk kreator lain, dan sisa'
    : 'Alokasi reward otomatis dialihkan ke urutan kreator berikutnya dan sisa';
  const flaggedActionText = isPerVideo
    ? 'agar bayarannya tidak ikut dicairkan dan slotnya terbuka lagi.'
    : 'agar alokasi anggaran otomatis dialihkan ke kreator berikutnya.';

  return (
    <div className={cn('space-y-6', className)}>
      {/* Minimalist Hairline-Divided 4-Cell Settlement Strip */}
      <div className="rounded-xl border border-border/60 bg-border/50 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden">
        <div className="bg-card px-5 py-4.5 min-w-0">
          <p className="text-xs font-medium text-muted-foreground truncate">
            Total Anggaran
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums leading-tight truncate">
            {FormatRupiah(summary.budget)}
          </p>
        </div>

        <div className="bg-card px-5 py-4.5 min-w-0">
          <p className="text-xs font-medium text-muted-foreground truncate">
            Reward Kreator
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums leading-tight truncate">
            {FormatRupiah(summary.allocatedCreatorRewards)}
          </p>
        </div>

        <div className="bg-card px-5 py-4.5 min-w-0">
          <p className="text-xs font-medium text-muted-foreground truncate">
            Kembali ke Brand
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground tabular-nums leading-tight truncate">
            {FormatRupiah(summary.brandRefundAmount)}
          </p>
        </div>

        <div className="bg-card px-5 py-4.5 flex flex-col justify-center gap-2 min-w-0">
          {isSettled ? (
            <Button
              type="button"
              disabled
              variant="outline"
              className="h-9 w-full border-border/70 text-xs font-medium text-muted-foreground opacity-100"
            >
              Settlement Selesai
            </Button>
          ) : (
            <Button
              type="button"
              disabled={!summary.canFinalize || finalizeMutation.isPending}
              onClick={() => setIsFinalizeDialogOpen(true)}
              className="h-9 w-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium"
            >
              Setujui &amp; Selesaikan Settlement
            </Button>
          )}
          {!isSettled && !summary.canFinalize && (
            <p className="text-center text-xs text-muted-foreground">
              {GetFreezeReasonLabel(summary.freezeReason, isPerVideo)}
            </p>
          )}
        </div>
      </div>

      {/* Audit Adjustment Info Banner */}
      {summary.disqualifiedCount > 0 && !isSettled && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
          <span>
            <strong className="font-medium text-foreground">
              Penyesuaian Anggaran Otomatis:
            </strong>{' '}
            Terdapat {summary.disqualifiedCount} video yang didiskualifikasi. {disqualifyOutcomeText}{' '}
            <span className="font-medium text-foreground tabular-nums">
              {FormatRupiah(summary.brandRefundAmount)}
            </span>{' '}
            akan dikembalikan ke saldo Brand.
          </span>
        </div>
      )}

      {/* Flagged Deleted/Private Videos Warning Banner */}
      {Boolean(summary.flaggedSubmissionsCount && summary.flaggedSubmissionsCount > 0 && !isSettled) && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
          <DangerTriangleIcon className="size-4 shrink-0 mt-0.5 text-amber-500" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-400">
              Perhatian: Terdapat {summary.flaggedSubmissionsCount} Video Terindikasi Dihapus atau Privat
            </p>
            <p className="text-amber-200/90 leading-relaxed">
              Tayangan video tersebut dibekukan pada nilai terakhir. Silakan tinjau dan lakukan diskualifikasi pada baris video yang bersangkutan jika memang telah dihapus {flaggedActionText}
            </p>
          </div>
        </div>
      )}

      {/* Submissions Queue Section */}
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
        <div className="flex flex-col gap-2 border-b border-border/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <h2 className="text-sm font-medium text-foreground">
              Daftar Pengajuan Video
            </h2>
            {summary.lastMetricsSyncedAt && (
              <p className="text-xs text-muted-foreground tabular-nums">
                Sinkronisasi terakhir: {FormatSubmissionTimestamp(summary.lastMetricsSyncedAt)}
              </p>
            )}
          </div>

          {!isSettled && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={syncMutation.isPending}
              onClick={() => syncMutation.mutate(campaignId)}
              className="h-8 shrink-0 gap-1.5 rounded-lg border-border/70 bg-card text-xs font-medium text-foreground hover:bg-muted/50 cursor-pointer"
            >
              <RestartIcon className={cn('size-3.5', syncMutation.isPending && 'animate-spin')} />
              <span>{syncMutation.isPending ? 'Menyinkronkan...' : 'Sinkronkan Views'}</span>
            </Button>
          )}
        </div>

        {summary.submissions.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground">
              Belum ada pengajuan video pada kampanye ini
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Seluruh anggaran kampanye ({FormatRupiah(summary.budget)}) akan dikembalikan ke
              saldo Brand saat settlement diselesaikan.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/40">
            {summary.submissions.map((sub) => (
              <AdminFifoSubmissionRow
                key={sub.id}
                submission={sub}
                isSettled={isSettled}
                isDisqualifying={disqualifyMutation.isPending}
                onRequestDisqualify={HandleRequestDisqualify}
              />
            ))}
          </div>
        )}
      </div>

      {/* Confirmation Dialogs */}
      <AdminDisqualifySubmissionDialog
        submission={targetDisqualifySub}
        isPerVideo={isPerVideo}
        open={Boolean(targetDisqualifySub)}
        isPending={disqualifyMutation.isPending}
        onOpenChange={(open) => {
          if (!open) {
            setTargetDisqualifySub(null);
          }
        }}
        onConfirm={HandleConfirmDisqualify}
      />

      <AdminFinalizeSettlementDialog
        summary={summary}
        open={isFinalizeDialogOpen}
        isPending={finalizeMutation.isPending}
        onOpenChange={setIsFinalizeDialogOpen}
        onConfirm={HandleConfirmFinalize}
      />
    </div>
  );
}
