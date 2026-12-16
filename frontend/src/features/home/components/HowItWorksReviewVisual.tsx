import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
  CUT_STORY_PLAYBACK_STEP_SECONDS,
  HOW_IT_WORKS_REVIEW_QUEUE,
  HOW_IT_WORKS_REVIEW_STAGE_TIMES_MS,
  LANDING_EXAMPLE_CAMPAIGN,
  LANDING_STAGE_CARD_CLASS,
} from '../constants/home.constants';
import { UseStagedSequence } from '../hooks/use-staged-sequence';
import type { HowItWorksVisualProps } from '../types';
import { ResolveReviewQueueState } from '../utils';
import { ClipFrame } from './ClipFrame';
import { HowItWorksReviewDecisionPanel } from './HowItWorksReviewDecisionPanel';
import { HowItWorksReviewQueueRow } from './HowItWorksReviewQueueRow';

/**
 * Stage panel for "Pilih klip yang tayang", modelled on the brand's review queue: the clip in
 * focus plays next to the three decisions, the brand approves one, sends one back with a note and
 * approves the next, and the queue underneath keeps score. With reduced motion every decision is
 * shown made.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered review queue panel.
 */
export function HowItWorksReviewVisual({ className = '' }: HowItWorksVisualProps) {
  const { targetRef: panelRef, stage } = UseStagedSequence(HOW_IT_WORKS_REVIEW_STAGE_TIMES_MS);
  const queue = HOW_IT_WORKS_REVIEW_QUEUE;
  const { focusIndex, pressingIndex, decidedCount } = ResolveReviewQueueState(stage, queue.length);
  const focusItem = queue[focusIndex];
  const isFocusPressing = pressingIndex === focusIndex;
  const isFocusDecided = focusIndex < decidedCount;
  const pendingCount = LANDING_EXAMPLE_CAMPAIGN.pendingReviewCount - decidedCount;
  const pendingLabel = `${pendingCount} menunggu`;
  const playbackOffset = focusIndex * CUT_STORY_PLAYBACK_STEP_SECONDS;
  const cardClasses = cn(LANDING_STAGE_CARD_CLASS, 'max-w-[400px]', className);

  return (
    <div ref={panelRef} className={cardClasses}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-white">Review Klip</p>
        <span className="grid justify-items-end text-[11px] font-medium text-amber-500 tabular-nums">
          <AnimatePresence initial={false}>
            <motion.span
              key={pendingLabel}
              className="[grid-area:1/1]"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
            >
              {pendingLabel}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <div className="mt-3 flex gap-4">
        <div className="relative aspect-[9/16] w-[100px] shrink-0">
          <AnimatePresence initial={false}>
            <motion.div
              key={focusItem.id}
              className="absolute inset-0"
              initial={{ opacity: 0, x: 26, rotate: 4, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, x: -26, rotate: -4, scale: 0.94 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <ClipFrame
                clip={focusItem.clip}
                isPlaying
                playbackOffsetSeconds={playbackOffset}
                className="w-full rounded-[22px] p-1 [&>div]:rounded-[18px]"
              />
            </motion.div>
          </AnimatePresence>
        </div>
        <HowItWorksReviewDecisionPanel item={focusItem} isPressing={isFocusPressing} isDecided={isFocusDecided} />
      </div>

      <div className="mt-3 border-t border-white/[0.06] pt-2.5">
        <p className="text-[11px] text-zinc-500">Antrean klip</p>
        <ul className="-mx-2 mt-1 space-y-0.5">
          {queue.map((item, index) => (
            <HowItWorksReviewQueueRow
              key={item.id}
              item={item}
              isFocused={index === focusIndex}
              isDecided={index < decidedCount}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
