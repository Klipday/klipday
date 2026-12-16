import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircleIcon } from '@solar-icons/react/linear';
import { cn } from '@/lib/utils';
import {
  CUT_STORY_CLIPS,
  HOW_IT_WORKS_BUDGET_CLIP_COUNT,
  HOW_IT_WORKS_BUDGET_STAGE_TIMES_MS,
  LANDING_EXAMPLE_CAMPAIGN,
  LANDING_STAGE_CARD_CLASS,
} from '../constants/home.constants';
import { UseStagedSequence } from '../hooks/use-staged-sequence';
import type { HowItWorksVisualProps } from '../types';
import { BuildBudgetSegments, ComputeCpmReward, ComputePercent, FormatRupiah } from '../utils';
import { HowItWorksBudgetBar } from './HowItWorksBudgetBar';
import { HowItWorksBudgetRow } from './HowItWorksBudgetRow';

/**
 * Stage panel for "Bayar per 1.000 views": the spent budget drawn clip by clip, each slice costed
 * from that clip's verified views, then the campaign finishes and the unspent rest goes back to
 * the brand's Klipday wallet. Every figure comes from the example campaign. With reduced motion
 * the finished campaign is shown at once.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered budget panel.
 */
export function HowItWorksBudgetVisual({ className = '' }: HowItWorksVisualProps) {
  const { targetRef: panelRef, stage } = UseStagedSequence(HOW_IT_WORKS_BUDGET_STAGE_TIMES_MS);
  const isDrawn = stage >= 1;
  const isFinished = stage >= 2;
  const campaign = LANDING_EXAMPLE_CAMPAIGN;
  const namedClips = CUT_STORY_CLIPS.slice(0, HOW_IT_WORKS_BUDGET_CLIP_COUNT);
  const segments = BuildBudgetSegments(campaign, namedClips, 'Klip lainnya');
  const spentBudget = ComputeCpmReward(campaign.campaignVerifiedViews, campaign.cpm);
  const remainingBudget = campaign.budget - spentBudget;
  const spentPercent = ComputePercent(spentBudget, campaign.budget);
  const remainingPercent = 100 - spentPercent;
  const formattedSpent = FormatRupiah(spentBudget);
  const formattedBudget = FormatRupiah(campaign.budget);
  const formattedRemaining = FormatRupiah(remainingBudget);
  const campaignStatusLabel = isFinished ? 'Campaign selesai' : 'Campaign berjalan';
  const cardClasses = cn(LANDING_STAGE_CARD_CLASS, 'max-w-[380px]', className);

  return (
    <div ref={panelRef} className={cardClasses}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[11px] text-zinc-500">Anggaran Terpakai</p>
        <span className="grid justify-items-end text-[11px]">
          <AnimatePresence initial={false}>
            <motion.span
              key={campaignStatusLabel}
              className={cn('[grid-area:1/1]', isFinished ? 'text-white' : 'text-zinc-400')}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
            >
              {campaignStatusLabel}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
      <p className="mt-1 text-2xl font-medium tracking-[-0.03em] text-white tabular-nums">{formattedSpent}</p>
      <p className="text-[11px] text-zinc-500 tabular-nums">dari {formattedBudget}</p>

      <HowItWorksBudgetBar
        className="mt-4"
        segments={segments}
        isDrawn={isDrawn}
        isFinished={isFinished}
        spentPercent={spentPercent}
        remainingPercent={remainingPercent}
      />

      <ul className="mt-3 divide-y divide-white/[0.06] border-t border-white/[0.06]">
        {segments.map((segment, index) => (
          <HowItWorksBudgetRow key={segment.id} segment={segment} index={index} isDrawn={isDrawn} />
        ))}
      </ul>

      <div className="relative h-[52px] border-t border-white/[0.06]">
        <AnimatePresence initial={false}>
          {isFinished ? (
            <motion.div
              key="refunded"
              className="absolute inset-0 flex items-center justify-between gap-3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[12px] text-white">
                  <CheckCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  Balik ke dompet Klipday
                </p>
                <p className="mt-0.5 truncate text-[10px] text-zinc-500">Setelah campaign selesai dicek admin</p>
              </div>
              <span className="shrink-0 text-[15px] font-medium text-white tabular-nums">+{formattedRemaining}</span>
            </motion.div>
          ) : (
            <motion.div
              key="remaining"
              className="absolute inset-0 flex items-center justify-between gap-3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="min-w-0">
                <p className="text-[12px] text-zinc-300">Budget Tersisa</p>
                <p className="mt-0.5 truncate text-[10px] text-zinc-500">Disimpan buat views berikutnya</p>
              </div>
              <span className="shrink-0 text-[15px] font-medium text-zinc-300 tabular-nums">{formattedRemaining}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
