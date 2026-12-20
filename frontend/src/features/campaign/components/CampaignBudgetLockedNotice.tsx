import { LockIcon } from '@solar-icons/react/linear';
import type { CampaignBudgetLockedNoticeProps } from '../types';
import { FormatRupiah } from '../utils';

/**
 * Neutral callout shown on Step 4 once the campaign payment is sent or verified, explaining that the
 * creator price and budget can no longer change while other settings stay editable.
 *
 * @param props - The paid budget and the campaign's reward model.
 * @returns The rendered locked budget notice.
 */
export function CampaignBudgetLockedNotice({ budget, rewardModel }: CampaignBudgetLockedNoticeProps) {
  const isPerVideo = rewardModel === 'PER_VIDEO';
  const title = isPerVideo ? 'Harga per Video & Jumlah Video Terkunci' : 'Tarif CPM & Total Anggaran Terkunci';
  const lockedFields = isPerVideo ? 'Harga per video dan jumlah video' : 'Tarif CPM dan total anggaran';
  const editableFields = isPerVideo ? 'batas video per kreator dan jadwal kampanye' : 'batas penayangan dan jadwal kampanye';
  const formattedBudget = FormatRupiah(budget);

  return (
    <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 text-xs text-muted-foreground">
      <LockIcon className="size-4 shrink-0 text-muted-foreground mt-0.5" />
      <div className="space-y-1">
        <h4 className="font-semibold text-foreground">{title}</h4>
        <p className="leading-relaxed">
          Pembayaran anggaran sebesar <strong className="text-foreground font-medium">{formattedBudget}</strong> telah
          dikirim. {lockedFields} tidak dapat diubah selama tahap revisi. Anda tetap dapat menyesuaikan {editableFields}.
        </p>
      </div>
    </div>
  );
}
