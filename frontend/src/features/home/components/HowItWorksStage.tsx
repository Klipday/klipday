import type { ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { HowItWorksStageProps, HowItWorksVisualKey, HowItWorksVisualProps } from '../types';
import { HowItWorksBrandSetupVisual } from './HowItWorksBrandSetupVisual';
import { HowItWorksBudgetVisual } from './HowItWorksBudgetVisual';
import { HowItWorksCampaignVisual } from './HowItWorksCampaignVisual';
import { HowItWorksRewardVisual } from './HowItWorksRewardVisual';
import { HowItWorksReviewVisual } from './HowItWorksReviewVisual';
import { HowItWorksSubmitVisual } from './HowItWorksSubmitVisual';
import { LightLeak } from './LightLeak';

const STAGE_VISUALS: Record<HowItWorksVisualKey, ComponentType<HowItWorksVisualProps>> = {
  'creator-campaign': HowItWorksCampaignVisual,
  'creator-clips': HowItWorksSubmitVisual,
  'creator-payout': HowItWorksRewardVisual,
  'brand-create': HowItWorksBrandSetupVisual,
  'brand-review': HowItWorksReviewVisual,
  'brand-escrow': HowItWorksBudgetVisual,
};

/**
 * The lit stage next to the Cara Kerja steps. It shows the product panel for the active step
 * and cross-fades to the next one with a slight rise and blur, waiting for the old panel to leave.
 *
 * @param props - The visual of the active step.
 * @returns The rendered stage.
 */
export function HowItWorksStage({ visual, className = '' }: HowItWorksStageProps) {
  const ActiveVisual = STAGE_VISUALS[visual];
  const stageClasses = `relative isolate grid min-h-[500px] place-items-center overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-950 px-5 py-10 sm:px-10 ${className}`.trim();

  return (
    <div className={stageClasses}>
      <LightLeak className="-right-[12%] -top-[25%] -z-10 h-[115%] w-[95%]" />
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(9,9,11,0.7)_100%)]"
        aria-hidden="true"
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={visual}
          className="flex w-full justify-center"
          initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -12, filter: 'blur(6px)' }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <ActiveVisual />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
