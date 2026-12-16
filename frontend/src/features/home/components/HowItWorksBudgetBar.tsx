import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { HOW_IT_WORKS_BUDGET_SEGMENT_STAGGER_SECONDS } from '../constants/home.constants';
import type { HowItWorksBudgetBarProps } from '../types';

/**
 * The campaign budget as one bar: a crimson slice per clip, drawn in one after another with a
 * thin gap between them, and the unspent rest. Once the campaign is finished the rest lights up,
 * because that part goes back to the brand.
 *
 * @param props - The spent slices, the draw and finish states, and the rounded shares for the labels.
 * @returns The rendered budget bar with its labels.
 */
export function HowItWorksBudgetBar({
  segments,
  isDrawn,
  isFinished,
  spentPercent,
  remainingPercent,
  className = '',
}: HowItWorksBudgetBarProps) {
  const remainingLabelClasses = cn(
    'transition-colors duration-500',
    isFinished ? 'text-zinc-200' : 'text-zinc-500'
  );

  return (
    <div className={className} aria-hidden="true">
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        {segments.map((segment, index) => {
          const segmentStyle: CSSProperties = { width: `${segment.budgetShare}%` };
          const segmentDelay = isDrawn ? index * HOW_IT_WORKS_BUDGET_SEGMENT_STAGGER_SECONDS : 0;
          return (
            <motion.div
              key={segment.id}
              className="h-full shrink-0 origin-left bg-[#E11D48]"
              style={segmentStyle}
              initial={false}
              animate={{ scaleX: isDrawn ? 1 : 0 }}
              transition={{ duration: 0.55, delay: segmentDelay, ease: [0.22, 1, 0.36, 1] }}
            />
          );
        })}
        <div
          className={cn(
            'h-full flex-1 transition-colors duration-700',
            isFinished ? 'bg-white/45' : 'bg-white/[0.08]'
          )}
        />
      </div>
      <div className="mt-2 flex justify-between text-[10px] tabular-nums">
        <span className="text-zinc-500">Terpakai {spentPercent}%</span>
        <span className={remainingLabelClasses}>Sisa {remainingPercent}%</span>
      </div>
    </div>
  );
}
