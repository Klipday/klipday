import { useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { DatePicker } from '@/components/DatePicker';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { GetWizardStepPath } from '../config/wizard-steps';
import { UseCampaignWizardContext, UseEditCampaignMutation, UseUnsavedChangesGuard } from '../hooks';
import { CreatePerVideoRewardSchema, type PerVideoRewardFormValues } from '../schemas';
import {
  BuildPerVideoRewardPayload,
  CalculatePerVideoProjections,
  FormatDateForInput,
  FormatNumberForInput,
  GetInitialPerVideoReward,
  GetMinimumCampaignEndDate,
  HandleFormattedNumberChange,
  IsCampaignBudgetLocked,
  MIN_PER_VIDEO_CAMPAIGN_DURATION_DAYS,
} from '../utils';
import { CampaignBudgetLockedNotice } from './CampaignBudgetLockedNotice';
import { CampaignDanaAmanNotice } from './CampaignDanaAmanNotice';
import { CampaignMaxSubmissionsInput } from './CampaignMaxSubmissionsInput';
import { CampaignPerVideoEstimateCard } from './CampaignPerVideoEstimateCard';
import { CampaignUnsavedChangesDialog } from './CampaignUnsavedChangesDialog';
import { WizardFormActions } from './WizardFormActions';

/**
 * Reward and budget form for Step 4 on UGC campaigns that pay a fixed price per approved video.
 * The brand sets the price per video and how many videos it needs; the budget is their product,
 * so it always splits into whole paid slots. Connects directly to the campaign edit mutation and
 * manages its own submission lifecycle.
 *
 * @returns The rendered per-video reward and budget form element.
 */
export function CampaignFormStep4PerVideo() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { campaign } = UseCampaignWizardContext();

  const isPaymentApproved = campaign?.payments?.[0]?.paymentStatus === 'APPROVED';
  const isBudgetLocked = IsCampaignBudgetLocked(campaign);

  const editMutation = UseEditCampaignMutation(id, {
    successMessage: 'Hadiah & anggaran berhasil disimpan.',
    nextStepSlug: 'step-5',
  });

  const initialValues = useMemo(() => GetInitialPerVideoReward(campaign), [campaign]);

  const activeSchema = useMemo(
    () =>
      CreatePerVideoRewardSchema({
        allowUnchangedPastStartDate: campaign?.campaignStatus === 'REVISION' && isPaymentApproved,
        existingStartDate: initialValues.startDate,
      }),
    [campaign?.campaignStatus, isPaymentApproved, initialValues.startDate]
  );

  const form = useForm<PerVideoRewardFormValues>({
    resolver: zodResolver(activeSchema),
    defaultValues: initialValues,
    values: initialValues,
    resetOptions: {
      keepDirtyValues: true,
    },
    mode: 'onTouched',
  });

  const watchedValues = useWatch({ control: form.control });
  const projections = CalculatePerVideoProjections(watchedValues);

  /**
   * Navigates back to Step 3 (Brief & Panduan).
   */
  function HandleBack() {
    const targetPath = GetWizardStepPath('step-3', id);
    navigate(targetPath);
  }

  /**
   * Handles valid form submission and dispatches the per-video payload to the edit campaign mutation.
   *
   * @param values - Validated form field values.
   */
  function HandleFormSubmit(values: PerVideoRewardFormValues) {
    if (!id) {
      toast.error('ID Kampanye tidak valid. Mengarahkan ke daftar kampanye...', {
        id: 'missing-campaign-id',
      });
      navigate('/brand-dashboard/brand-campaigns');
      return;
    }

    if (editMutation.isPending) {
      return;
    }

    const payload = BuildPerVideoRewardPayload(values);

    editMutation.mutate(
      {
        ...payload,
        expectedUpdatedAt: campaign?.updatedAt,
      },
      {
        onSuccess: () => {
          form.reset(values);
        },
      }
    );
  }

  const isPending = editMutation.isPending || form.formState.isSubmitting;
  const isSaving = editMutation.isPending || editMutation.isSuccess;
  const todayDateString = FormatDateForInput(new Date());
  const minimumEndDateString = GetMinimumCampaignEndDate(watchedValues.startDate, 'PER_VIDEO') || todayDateString;

  const { isBlocked, ConfirmNavigation, CancelNavigation } = UseUnsavedChangesGuard({
    isDirty: form.formState.isDirty,
    isSaving,
  });

  return (
    <form noValidate onSubmit={form.handleSubmit(HandleFormSubmit)} className="space-y-8">
      {isBudgetLocked && <CampaignBudgetLockedNotice budget={Number(campaign?.budget ?? 0)} rewardModel="PER_VIDEO" />}

      {/* SECTION 1: Harga & Jumlah Video */}
      <div className="space-y-4">
        <div className="border-b border-border/40 pb-2">
          <h3 className="text-sm font-semibold text-foreground tracking-tight">Harga & Jumlah Video</h3>
          <p className="text-xs text-muted-foreground">Tentukan harga untuk setiap video yang Anda setujui dan berapa video yang Anda butuhkan.</p>
        </div>

        <FieldGroup>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Controller
              name="ratePerVideo"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>
                    Harga per Video <span className="text-destructive font-medium">*</span>
                  </FieldLabel>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm font-semibold text-muted-foreground">
                      Rp
                    </span>
                    <Input
                      {...field}
                      id={field.name}
                      type="text"
                      inputMode="numeric"
                      placeholder="Contoh: 150.000"
                      className="pl-10 text-base"
                      disabled={isPending || isBudgetLocked}
                      value={FormatNumberForInput(field.value)}
                      onChange={(e) => HandleFormattedNumberChange(field.onChange, e)}
                    />
                  </div>
                  <FieldDescription>
                    Dibayar penuh untuk setiap video yang Anda setujui, berapa pun views-nya. Minimal Rp 50.000.
                  </FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            <Controller
              name="videoSlots"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>
                    Jumlah Video Dibutuhkan <span className="text-destructive font-medium">*</span>
                  </FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    type="text"
                    inputMode="numeric"
                    placeholder="Contoh: 20"
                    disabled={isPending || isBudgetLocked}
                    value={FormatNumberForInput(field.value)}
                    onChange={(e) => HandleFormattedNumberChange(field.onChange, e)}
                  />
                  <FieldDescription>
                    Total video yang akan dibayar. Kampanye berhenti menerima video baru begitu semua slot terisi.
                  </FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </div>

          <Controller
            name="maxSubmissions"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="maxSubmissions">Batas Video per Kreator</FieldLabel>
                <CampaignMaxSubmissionsInput
                  id="maxSubmissions"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={isPending}
                />
                <FieldDescription>
                  Total video yang bisa diajukan satu kreator, dihitung dari semua platform. Batasi agar slot terbagi ke lebih banyak kreator.
                </FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </FieldGroup>

        <CampaignDanaAmanNotice
          variant="budget"
          description="Anggaran disimpan secara aman oleh sistem. Anda hanya membayar video yang Anda setujui. Slot yang tidak terisi saat kampanye selesai akan dikembalikan ke saldo dompet brand Anda."
        />
      </div>

      {/* SECTION 2: Jadwal & Periode Kampanye */}
      <div className="space-y-4">
        <div className="border-b border-border/40 pb-2">
          <h3 className="text-sm font-semibold text-foreground tracking-tight">Jadwal & Periode Kampanye</h3>
          <p className="text-xs text-muted-foreground">Tentukan kapan kreator mulai bisa mengajukan video dan batas akhirnya.</p>
        </div>

        <FieldGroup>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Controller
              name="startDate"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>
                    Tanggal Mulai <span className="text-destructive font-medium">*</span>
                  </FieldLabel>
                  <DatePicker
                    id={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    minDate={todayDateString}
                    disabled={isPending}
                    invalid={fieldState.invalid}
                  />
                  <FieldDescription>Kreator dapat mulai mengajukan video sejak tanggal ini.</FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            <Controller
              name="endDate"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>
                    Tanggal Selesai (Batas Akhir) <span className="text-destructive font-medium">*</span>
                  </FieldLabel>
                  <DatePicker
                    id={field.name}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    minDate={minimumEndDateString}
                    disabled={isPending}
                    invalid={fieldState.invalid}
                  />
                  <FieldDescription>
                    Paling cepat {MIN_PER_VIDEO_CAMPAIGN_DURATION_DAYS} hari setelah tanggal mulai. Video baru tidak diterima setelah tanggal ini.
                  </FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </div>
        </FieldGroup>
      </div>

      <CampaignPerVideoEstimateCard projections={projections} />

      <WizardFormActions onBack={HandleBack} isPending={isPending} />

      <CampaignUnsavedChangesDialog isOpen={isBlocked} onConfirm={ConfirmNavigation} onCancel={CancelNavigation} />
    </form>
  );
}
