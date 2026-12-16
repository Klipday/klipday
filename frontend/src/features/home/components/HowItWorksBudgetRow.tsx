import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { HOW_IT_WORKS_BUDGET_SEGMENT_STAGGER_SECONDS } from '../constants/home.constants';
import type { HowItWorksBudgetRowProps } from '../types';
import { FormatCompactViews, FormatRupiah } from '../utils';
import { ClipThumbnail } from './ClipThumbnail';

/**
 * One line under the budget bar: what a clip cost from its verified views, or the sum of every
 * other clip. It appears together with its slice of the bar.
 *
 * @param props - The budget slice, its position, and whether the bar has been drawn.
 * @returns The rendered budget row.
 */
export function HowItWorksBudgetRow({ segment, index, isDrawn }: HowItWorksBudgetRowProps) {
  const formattedCost = FormatRupiah(segment.cost);
  const rowDelay = isDrawn ? index * HOW_IT_WORKS_BUDGET_SEGMENT_STAGGER_SECONDS : 0;
  const clip = segment.clip;
  const detailLabel = clip ? FormatCompactViews(clip.views) : 'Dari clipper lain';

  return (
    <motion.li
      className="flex items-center gap-3 py-1.5"
      initial={false}
      animate={{ opacity: isDrawn ? 1 : 0, y: isDrawn ? 0 : 6 }}
      transition={{ duration: 0.4, delay: rowDelay, ease: [0.22, 1, 0.36, 1] }}
    >
      {clip ? <ClipThumbnail clip={clip} className="h-8 w-6" /> : null}
      <div className={cn('min-w-0 flex-1', !clip && 'pl-9')}>
        <p className="truncate text-[12px] text-white">{segment.label}</p>
        <p className="truncate text-[10px] text-zinc-500 tabular-nums">{detailLabel}</p>
      </div>
      <span className="shrink-0 text-[12px] text-zinc-300 tabular-nums">{formattedCost}</span>
    </motion.li>
  );
}
