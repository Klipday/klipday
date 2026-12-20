import { useController } from 'react-hook-form';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import {
  CONTENT_FORMAT_DESCRIPTIONS,
  CONTENT_FORMAT_LABELS,
  CONTENT_FORMAT_OPTIONS,
  type ContentFormatOption,
  REWARD_MODEL_DESCRIPTIONS,
  REWARD_MODEL_LABELS,
  REWARD_MODEL_OPTIONS,
} from '../schemas';
import type { CampaignFormatFieldsProps } from '../types';
import { CampaignOptionCard } from './CampaignOptionCard';

/**
 * Step 1 fields that decide what creators make (clipping or UGC) and, for UGC, how they are paid
 * (per views or per video). Picking clipping switches the reward model back to CPM because clipping
 * campaigns are always paid per view. Both choices lock once the campaign payment is sent.
 *
 * @param props - The Step 1 form control, the pending flag, and whether payment has locked the choice.
 * @returns The rendered content format and reward model fields.
 */
export function CampaignFormatFields({ control, disabled, isLocked }: CampaignFormatFieldsProps) {
  const { field: formatField, fieldState: formatState } = useController({ control, name: 'contentFormat' });
  const { field: rewardField, fieldState: rewardState } = useController({ control, name: 'rewardModel' });

  const isDisabled = Boolean(disabled) || isLocked;
  const isUgc = formatField.value === 'UGC';

  /**
   * Selects a content format and keeps clipping campaigns on CPM.
   *
   * @param format - The chosen content format.
   */
  function HandleSelectFormat(format: ContentFormatOption) {
    formatField.onChange(format);
    if (format === 'CLIPPING') {
      rewardField.onChange('CPM');
    }
  }

  return (
    <div className="space-y-6">
      <Field data-invalid={formatState.invalid}>
        <FieldLabel>
          Format Kampanye <span className="text-destructive font-medium">*</span>
        </FieldLabel>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CONTENT_FORMAT_OPTIONS.map((formatOption) => (
            <CampaignOptionCard
              key={formatOption}
              title={CONTENT_FORMAT_LABELS[formatOption]}
              description={CONTENT_FORMAT_DESCRIPTIONS[formatOption]}
              isSelected={formatField.value === formatOption}
              disabled={isDisabled}
              onSelect={() => HandleSelectFormat(formatOption)}
            />
          ))}
        </div>
        <FieldDescription className="text-xs text-muted-foreground/80 leading-relaxed">
          {isLocked
            ? 'Format dan sistem pembayaran tidak bisa diubah karena pembayaran kampanye sudah dikirim.'
            : 'Kampanye clipping butuh materi video dari Anda. Untuk UGC, materi bersifat opsional.'}
        </FieldDescription>
        {formatState.invalid && <FieldError errors={[formatState.error]} />}
      </Field>

      {isUgc && (
        <Field data-invalid={rewardState.invalid}>
          <FieldLabel>
            Sistem Pembayaran Kreator <span className="text-destructive font-medium">*</span>
          </FieldLabel>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {REWARD_MODEL_OPTIONS.map((modelOption) => (
              <CampaignOptionCard
                key={modelOption}
                title={REWARD_MODEL_LABELS[modelOption]}
                description={REWARD_MODEL_DESCRIPTIONS[modelOption]}
                isSelected={rewardField.value === modelOption}
                disabled={isDisabled}
                onSelect={() => rewardField.onChange(modelOption)}
              />
            ))}
          </div>
          <FieldDescription className="text-xs text-muted-foreground/80 leading-relaxed">
            Tarif dan anggaran diatur di langkah Hadiah & Anggaran. Mengganti pilihan ini akan mengosongkan tarif yang sudah diisi di sana.
          </FieldDescription>
          {rewardState.invalid && <FieldError errors={[rewardState.error]} />}
        </Field>
      )}
    </div>
  );
}
