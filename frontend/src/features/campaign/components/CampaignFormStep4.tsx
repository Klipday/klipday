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
import { CreateRewardSchema, type RewardFormValues } from '../schemas';
import {
  CalculateCampaignProjections,
  FormatDateForInput,
  FormatNumberForInput,
  GetInitialReward,
  GetMinimumCampaignEndDate,
  HandleFormattedNumberChange,
  IsCampaignBudgetLocked,
  MIN_CAMPAIGN_DURATION_MONTHS,
} from '../utils';
import { CampaignBudgetLockedNotice } from './CampaignBudgetLockedNotice';
import { CampaignDanaAmanNotice } from './CampaignDanaAmanNotice';
import { CampaignEstimateRoiCard } from './CampaignEstimateRoiCard';
import { CampaignMaxSubmissionsInput } from './CampaignMaxSubmissionsInput';
import { CampaignUnsavedChangesDialog } from './CampaignUnsavedChangesDialog';
import { WizardFormActions } from './WizardFormActions';

/**
 * Reward and budget form component for Step 4 of the campaign creation wizard.
 * Enables brands to configure CPM pricing, views thresholds, escrow budget, and active dates,
 * with real-time projections and calculation summaries.
 * Connects directly to the campaign edit mutation and manages its own submission lifecycle.
 *
 * @returns The rendered reward and budget form element.
 */
export function CampaignFormStep4() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { campaign } = UseCampaignWizardContext();

  const isPaymentApproved = campaign?.payments?.[0]?.paymentStatus === 'APPROVED';
  const isBudgetLocked = IsCampaignBudgetLocked(campaign);

  const editMutation = UseEditCampaignMutation(id, {
    successMessage: 'Hadiah & anggaran berhasil disimpan.',
    nextStepSlug: 'step-5',
  });

  const initialValues = useMemo(() => GetInitialReward(campaign), [campaign]);

  const activeRewardSchema = useMemo(
    () =>
      CreateRewardSchema({
        allowUnchangedPastStartDate:
          campaign?.campaignStatus === 'REVISION' && isPaymentApproved,
        existingStartDate: initialValues.startDate,
      }),
    [campaign?.campaignStatus, isPaymentApproved, initialValues.startDate]
  );

  const form = useForm<RewardFormValues>({
    resolver: zodResolver(activeRewardSchema),
    defaultValues: initialValues,
    values: initialValues,
    resetOptions: {
      keepDirtyValues: true,
    },
    mode: 'onTouched',
  });

  const watchedValues = useWatch({ control: form.control });
  const projections = CalculateCampaignProjections(watchedValues);

  /**
   * Navigates back to Step 3 (Brief & Panduan).
   */
  function HandleBack() {
    const targetPath = GetWizardStepPath('step-3', id);
    navigate(targetPath);
  }

  /**
   * Handles valid form submission and dispatches to the edit campaign mutation.
   *
   * @param values - Validated form field values.
   */
  function HandleFormSubmit(values: RewardFormValues) {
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

    editMutation.mutate(
      {
        ...values,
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
  const minimumEndDateString = GetMinimumCampaignEndDate(watchedValues.startDate) || todayDateString;

  const { isBlocked, ConfirmNavigation, CancelNavigation } = UseUnsavedChangesGuard({
    isDirty: form.formState.isDirty,
    isSaving,
  });

  return (
    <form noValidate onSubmit={form.handleSubmit(HandleFormSubmit)} className="space-y-8">
      {/* LOCKED BUDGET CALLOUT NOTICE */}
      {isBudgetLocked && <CampaignBudgetLockedNotice budget={Number(campaign?.budget ?? 0)} rewardModel="CPM" />}

      {/* SECTION 1: Hadiah & Ambang Tayangan (Reward System) */}
      <div className="space-y-4">
        <div className="border-b border-border/40 pb-2">
          <h3 className="text-sm font-semibold text-foreground tracking-tight">Sistem Hadiah Kreator</h3>
          <p className="text-xs text-muted-foreground">Tentukan imbalan yang didapatkan kreator setiap 1.000 penayangan terverifikasi.</p>
        </div>

        <FieldGroup>
          {/* CPM Field */}
          <Controller
            name="cpm"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>
                  Tarif CPM (per 1.000 Tayangan) <span className="text-destructive font-medium">*</span>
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
                    placeholder="Contoh: 10.000"
                    className="pl-10 text-base"
                    disabled={isPending || isBudgetLocked}
                    value={FormatNumberForInput(field.value)}
                    onChange={(e) => HandleFormattedNumberChange(field.onChange, e)}
                  />
                </div>

                <FieldDescription>
                  Nominal rupiah yang diberikan untuk setiap 1.000 tayangan video yang lolos verifikasi sistem. Minimal Rp 1.000.
                </FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />

          {/* Min Views & Max Views Grid */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Min Views */}
            <Controller
              name="minViews"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>
                    Penayangan Minimum (Min Views) <span className="text-destructive font-medium">*</span>
                  </FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    type="text"
                    inputMode="numeric"
                    placeholder="Contoh: 1.000"
                    disabled={isPending}
                    value={FormatNumberForInput(field.value)}
                    onChange={(e) => HandleFormattedNumberChange(field.onChange, e)}
                  />
                  <FieldDescription>
                    Total tayangan yang perlu dicapai satu kreator sebelum mulai dibayar, dijumlah dari semua video yang disetujui. Misalnya minimum 10.000 views, lalu video kreator dapat 5.000, 3.000 dan 2.000 views, maka kreator itu dibayar untuk 10.000 views.
                  </FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            {/* Max Views */}
            <Controller
              name="maxViews"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={field.name}>
                    Batas Tayangan Maksimum (Max Views) <span className="text-destructive font-medium">*</span>
                  </FieldLabel>
                  <Input
                    {...field}
                    id={field.name}
                    type="text"
                    inputMode="numeric"
                    placeholder="Contoh: 50.000"
                    disabled={isPending}
                    value={FormatNumberForInput(field.value)}
                    onChange={(e) => HandleFormattedNumberChange(field.onChange, e)}
                  />
                  <FieldDescription>
                    Batas total tayangan yang dibayar untuk satu kreator, dijumlah dari semua videonya. Tayangan setelah batas ini tidak menambah bayaran.
                  </FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </div>

          {/* Max Submissions per Creator across all platforms */}
          <Controller
            name="maxSubmissions"
            control={form.control}
            render={({ field, fieldState }) => {
              return (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="maxSubmissions">
                    Batas Video per Kreator
                  </FieldLabel>
                  <CampaignMaxSubmissionsInput
                    id="maxSubmissions"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={isPending}
                  />
                  <FieldDescription>
                    Total video yang bisa diajukan satu kreator di campaign ini, dihitung dari semua platform yang diizinkan. Misalnya batas 3 video dengan TikTok, Instagram dan YouTube berarti 3 video total, bukan 3 video di tiap platform. Isi 1 sampai 50 video atau pilih tanpa batas.
                  </FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              );
            }}
          />
        </FieldGroup>
      </div>

      {/* SECTION 2: Total Anggaran Kampanye */}
      <div className="space-y-4">
        <div className="border-b border-border/40 pb-2">
          <h3 className="text-sm font-semibold text-foreground tracking-tight">Total Anggaran Kampanye</h3>
          <p className="text-xs text-muted-foreground">
            Tentukan batas dana yang dialokasikan untuk mendanai tayangan kreator melalui sistem dana aman.
          </p>
        </div>

        <FieldGroup>
          {/* Total Budget */}
          <Controller
            name="budget"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>
                  Total Anggaran Kampanye <span className="text-destructive font-medium">*</span>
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
                    placeholder="Contoh: 5.000.000"
                    className="pl-10 text-base"
                    disabled={isPending || isBudgetLocked}
                    value={FormatNumberForInput(field.value)}
                    onChange={(e) => HandleFormattedNumberChange(field.onChange, e)}
                  />
                </div>

                <FieldDescription>
                  Total dana yang disiapkan untuk kampanye ini. Kampanye otomatis selesai jika anggaran habis terdistribusi.
                </FieldDescription>
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </FieldGroup>

        {/* Sistem Dana Aman Info Callout */}
        <CampaignDanaAmanNotice variant="budget" />
      </div>

      {/* SECTION 3: Jadwal & Periode Kampanye */}
      <div className="space-y-4">
        <div className="border-b border-border/40 pb-2">
          <h3 className="text-sm font-semibold text-foreground tracking-tight">Jadwal & Periode Kampanye</h3>
          <p className="text-xs text-muted-foreground">Tentukan rentang tanggal mulai dan batas akhir penayangan video oleh kreator.</p>
        </div>

        <FieldGroup>
          {/* Dates Grid */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* Start Date */}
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
                  <FieldDescription>Kreator dapat mulai mengunggah draft sejak tanggal ini.</FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />

            {/* End Date */}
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
                    Paling cepat {MIN_CAMPAIGN_DURATION_MONTHS} bulan setelah tanggal mulai. Penayangan video berhenti dihitung setelah tanggal ini tercapai.
                  </FieldDescription>
                  {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                </Field>
              )}
            />
          </div>
        </FieldGroup>
      </div>

      {/* SECTION 4: Live Projections & Estimation Card */}
      <CampaignEstimateRoiCard projections={projections} />

      {/* ACTION BUTTONS */}
      <WizardFormActions onBack={HandleBack} isPending={isPending} />

      {/* Unsaved Changes Guard Dialog */}
      <CampaignUnsavedChangesDialog
        isOpen={isBlocked}
        onConfirm={ConfirmNavigation}
        onCancel={CancelNavigation}
      />
    </form>
  );
}
