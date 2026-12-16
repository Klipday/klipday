import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { HowItWorksReviewQueueRowProps } from '../types';
import { ResolveReviewRowStatus } from '../utils';
import { ClipThumbnail } from './ClipThumbnail';

/**
 * One clip in the review demo's queue: a thumbnail cropped the same way as the clip itself, the
 * clipper's handle, and a status that changes as the brand decides. The clip in focus is lifted
 * with a faint background.
 *
 * @param props - The queued clip, and whether it is in focus and decided.
 * @returns The rendered queue row.
 */
export function HowItWorksReviewQueueRow({ item, isFocused, isDecided }: HowItWorksReviewQueueRowProps) {
  const clip = item.clip;
  const status = ResolveReviewRowStatus(item, isFocused, isDecided);
  const rowClasses = cn(
    'flex items-center gap-3 rounded-lg px-2 py-1 transition-colors duration-300',
    isFocused ? 'bg-white/[0.06]' : 'bg-transparent'
  );

  return (
    <li className={rowClasses}>
      <ClipThumbnail clip={clip} className="h-8 w-6" />
      <p className="min-w-0 flex-1 truncate text-[12px] text-white">{clip.handle}</p>
      <span className="grid shrink-0 justify-items-end text-[11px] font-medium">
        <AnimatePresence initial={false}>
          <motion.span
            key={status.label}
            className={cn('[grid-area:1/1]', status.toneClass)}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            {status.label}
          </motion.span>
        </AnimatePresence>
      </span>
    </li>
  );
}
