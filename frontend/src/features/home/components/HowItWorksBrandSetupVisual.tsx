import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircleIcon } from '@solar-icons/react/linear';
import { cn } from '@/lib/utils';
import {
  CUT_STORY_FOOTAGE_DURATION_SECONDS,
  HOW_IT_WORKS_BRAND_SETUP_DETAILS,
  HOW_IT_WORKS_SETUP_PLACEHOLDER_FADE_SECONDS,
  HOW_IT_WORKS_SETUP_RATE_POSITION,
  HOW_IT_WORKS_SETUP_STAGE_TIMES_MS,
  HOW_IT_WORKS_SETUP_STAGES,
  HOW_IT_WORKS_SETUP_UPLOAD_SECONDS,
  LANDING_EXAMPLE_CAMPAIGN,
  LANDING_IMAGES,
  LANDING_STAGE_CARD_CLASS,
} from '../constants/home.constants';
import { UseStagedSequence } from '../hooks/use-staged-sequence';
import type { HowItWorksVisualProps } from '../types';
import {
  BuildCaptionWords,
  ComputeViewsForBudget,
  FormatCompactViews,
  FormatRupiah,
  FormatTimecode,
} from '../utils';
import { HowItWorksSetupValue } from './HowItWorksSetupValue';

/**
 * Stage panel for "Upload video, tulis brief", modelled on the real campaign wizard: the footage
 * uploads, the brief writes itself, the rate and budget get set, and the campaign is sent to the
 * admins for a check before it goes live. With reduced motion the finished form is shown at once.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered campaign setup panel.
 */
export function HowItWorksBrandSetupVisual({ className = '' }: HowItWorksVisualProps) {
  const { targetRef: panelRef, stage } = UseStagedSequence(HOW_IT_WORKS_SETUP_STAGE_TIMES_MS);
  const stages = HOW_IT_WORKS_SETUP_STAGES;
  const details = HOW_IT_WORKS_BRAND_SETUP_DETAILS;
  const campaign = LANDING_EXAMPLE_CAMPAIGN;
  const isUploading = stage >= stages.uploading;
  const isUploaded = stage >= stages.uploaded;
  const isBriefWritten = stage >= stages.brief;
  const isRateSet = stage >= stages.rate;
  const isBudgetSet = stage >= stages.budget;
  const isPressing = stage === stages.pressing;
  const isSubmitted = stage >= stages.submitted;
  const footageDuration = FormatTimecode(CUT_STORY_FOOTAGE_DURATION_SECONDS);
  const briefWords = BuildCaptionWords(details.brief);
  const formattedRate = FormatRupiah(campaign.cpm);
  const formattedBudget = FormatRupiah(campaign.budget);
  const coveredViews = ComputeViewsForBudget(campaign.budget, campaign.cpm);
  const formattedCoveredViews = FormatCompactViews(coveredViews);
  const ratePercent = `${HOW_IT_WORKS_SETUP_RATE_POSITION * 100}%`;
  const rateTarget = isRateSet ? ratePercent : '0%';
  const footageStyle = { '--clip-offset': '-2s' } as CSSProperties;
  const submitScale = isPressing ? 0.95 : 1;
  const cardClasses = cn(LANDING_STAGE_CARD_CLASS, 'max-w-[380px]', className);

  return (
    <div ref={panelRef} className={cardClasses}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-white">Buat Campaign</p>
        <p className="truncate text-[11px] text-zinc-500">{campaign.brandName}</p>
      </div>

      <div className="relative mt-4 h-20 overflow-hidden rounded-xl bg-zinc-950" style={footageStyle}>
        <img
          src={LANDING_IMAGES.podcastWide}
          alt="Materi podcast yang diupload brand"
          loading="lazy"
          decoding="async"
          className="animate-footage h-full w-full object-cover object-[50%_42%]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" aria-hidden="true" />
        <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-3 text-[11px]">
          <span className="flex min-w-0 items-center gap-1.5 font-medium text-white">
            <span className="truncate">{details.footageLabel}</span>
            <AnimatePresence>
              {isUploaded ? (
                <motion.span
                  className="shrink-0"
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                >
                  <CheckCircleIcon className="size-3.5" aria-label="Materi terupload" />
                </motion.span>
              ) : null}
            </AnimatePresence>
          </span>
          <span className="shrink-0 text-white/75 tabular-nums">{footageDuration}</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10" aria-hidden="true">
          <motion.div
            className="h-full origin-left bg-[#E11D48]"
            initial={false}
            animate={{ scaleX: isUploading ? 1 : 0, opacity: isUploaded ? 0 : 1 }}
            transition={{
              scaleX: { duration: HOW_IT_WORKS_SETUP_UPLOAD_SECONDS, ease: [0.65, 0, 0.35, 1] },
              opacity: { duration: 0.4, delay: 0.2 },
            }}
          />
        </div>
      </div>

      <dl className="mt-2 divide-y divide-white/[0.06]">
        <div className="py-3">
          <dt className="text-[11px] text-zinc-500">Brief</dt>
          <dd className="relative mt-1 min-h-[2.1rem] text-[12px] leading-snug text-white">
            <motion.span
              className="absolute inset-0 text-zinc-600"
              initial={false}
              animate={{ opacity: isBriefWritten ? 0 : 1 }}
              transition={{ duration: HOW_IT_WORKS_SETUP_PLACEHOLDER_FADE_SECONDS }}
            >
              Tulis brief singkat buat clipper
            </motion.span>
            {briefWords.map((briefWord, index) => {
              const wordKey = `${briefWord.word}-${index}`;
              const wordDelay = isBriefWritten
                ? HOW_IT_WORKS_SETUP_PLACEHOLDER_FADE_SECONDS + briefWord.delaySeconds * 0.7
                : 0;
              return (
                <motion.span
                  key={wordKey}
                  className="inline-block pr-[0.28em]"
                  initial={false}
                  animate={{ opacity: isBriefWritten ? 1 : 0 }}
                  transition={{ duration: 0.18, delay: wordDelay }}
                >
                  {briefWord.word}
                </motion.span>
              );
            })}
          </dd>
        </div>

        <div className="py-3">
          <div className="flex items-baseline justify-between gap-3 text-[12px]">
            <dt className="text-[11px] text-zinc-500">Bayaran per 1.000 views</dt>
            <dd>
              <HowItWorksSetupValue value={formattedRate} placeholder="Mulai dari Rp1.000" isFilled={isRateSet} />
            </dd>
          </div>
          <div className="relative mt-3 h-4" aria-hidden="true">
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full rounded-full bg-white/70"
                initial={false}
                animate={{ width: rateTarget }}
                transition={{ type: 'spring', stiffness: 90, damping: 18 }}
              />
            </div>
            <motion.div
              className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-zinc-900 bg-white shadow-[0_2px_10px_rgba(0,0,0,0.6)]"
              initial={false}
              animate={{ left: rateTarget }}
              transition={{ type: 'spring', stiffness: 90, damping: 18 }}
            />
          </div>
        </div>

        <div className="flex items-start justify-between gap-3 py-3 text-[12px]">
          <dt className="min-w-0">
            <span className="block text-[11px] text-zinc-500">Budget</span>
            <motion.span
              className="mt-0.5 block truncate text-[10px] text-zinc-500"
              initial={false}
              animate={{ opacity: isBudgetSet ? 1 : 0 }}
              transition={{ duration: 0.35, delay: isBudgetSet ? 0.15 : 0 }}
            >
              Cukup buat sekitar {formattedCoveredViews}
            </motion.span>
          </dt>
          <dd>
            <HowItWorksSetupValue value={formattedBudget} placeholder="Isi budget" isFilled={isBudgetSet} />
          </dd>
        </div>
      </dl>

      <div className="relative mt-1 h-9">
        <AnimatePresence initial={false} mode="popLayout">
          {isSubmitted ? (
            <motion.div
              key="submitted"
              className="absolute inset-0 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3 text-[11px]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="text-zinc-400">Campaign diajukan</span>
              <span className="truncate font-medium text-amber-500">{details.reviewNote}</span>
            </motion.div>
          ) : (
            <motion.span
              key="submit"
              className={cn(
                'absolute inset-0 grid place-items-center rounded-xl text-xs font-medium transition-colors duration-300',
                isBudgetSet ? 'bg-white text-zinc-950' : 'bg-white/[0.06] text-zinc-500'
              )}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, scale: submitScale }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              Ajukan Campaign
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
