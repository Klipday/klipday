import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
  HOW_IT_WORKS_CHART_DRAW_SECONDS,
  LANDING_EXAMPLE_CAMPAIGN,
  LANDING_STAGE_CARD_CLASS,
} from '../constants/home.constants';
import type { HowItWorksVisualProps } from '../types';
import { ComputeCpmReward, FormatFullViews, FormatRupiah } from '../utils';
import { HowItWorksViewsChart } from './HowItWorksViewsChart';

/**
 * Stage panel for "Views dicek tiap tengah malam": the example clip's verified views climbing over
 * seven daily syncs, then the reward worked out in the open (thousands of views times the rate)
 * and when it reaches the balance. Every figure comes from the example campaign.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered reward panel.
 */
export function HowItWorksRewardVisual({ className = '' }: HowItWorksVisualProps) {
  const isReducedMotion = useReducedMotion();
  const campaign = LANDING_EXAMPLE_CAMPAIGN;
  const reward = ComputeCpmReward(campaign.creatorVerifiedViews, campaign.cpm);
  const paidThousands = Math.floor(campaign.creatorVerifiedViews / 1000);
  const formattedReward = FormatRupiah(reward);
  const formattedRate = FormatRupiah(campaign.cpm);
  const formattedViews = FormatFullViews(campaign.creatorVerifiedViews);
  const formulaLabel = `${paidThousands} × ${formattedRate}`;
  const cardClasses = cn(LANDING_STAGE_CARD_CLASS, 'max-w-[380px]', className);

  return (
    <div className={cardClasses}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] text-zinc-500">Views terverifikasi</p>
          <p className="mt-1 truncate text-2xl font-medium tracking-tight text-white tabular-nums">{formattedViews}</p>
        </div>
        <p className="shrink-0 text-right text-[11px] text-zinc-500">Contoh klip</p>
      </div>

      <HowItWorksViewsChart className="mt-5" />
      <div className="mt-2 flex justify-between text-[10px] text-zinc-500">
        <span>Hari 1</span>
        <span>Update tiap 00.00 WIB</span>
        <span>Hari 7</span>
      </div>

      <motion.div
        className="mt-5 flex items-end justify-between gap-4 border-t border-white/[0.06] pt-4"
        initial={isReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: HOW_IT_WORKS_CHART_DRAW_SECONDS, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="min-w-0">
          <p className="text-[11px] text-zinc-500">Reward kamu</p>
          <p className="mt-1 text-[11px] text-zinc-400 tabular-nums">{formulaLabel}</p>
        </div>
        <p className="shrink-0 text-2xl font-medium tracking-tight text-white tabular-nums">{formattedReward}</p>
      </motion.div>
      <p className="mt-3 text-[11px] text-zinc-500">Masuk ke saldo setelah campaign selesai dicek admin.</p>
    </div>
  );
}
