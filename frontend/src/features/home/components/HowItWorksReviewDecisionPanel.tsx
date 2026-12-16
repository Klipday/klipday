import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircleIcon } from '@solar-icons/react/linear';
import { cn } from '@/lib/utils';
import { HOW_IT_WORKS_REVIEW_STATUS_LABELS } from '../constants/home.constants';
import type { HowItWorksReviewDecisionPanelProps } from '../types';

/**
 * The decision side of the review demo, modelled on the real review dialog: who sent the clip
 * and when, then the three decisions. The demo presses one, and the buttons give way to the
 * result: approved, or a revision with the note that goes back to the clipper.
 *
 * @param props - The clip in focus, and whether its decision is being pressed or already made.
 * @returns The rendered decision panel.
 */
export function HowItWorksReviewDecisionPanel({ item, isPressing, isDecided }: HowItWorksReviewDecisionPanelProps) {
  const isRevision = item.decision === 'revision';
  const isApprovePressed = isPressing && !isRevision;
  const isRevisionPressed = isPressing && isRevision;
  const statusLabel = HOW_IT_WORKS_REVIEW_STATUS_LABELS[item.decision];
  const statusClasses = cn(
    'flex items-center gap-1.5 text-xs font-medium',
    isRevision ? 'text-amber-500' : 'text-white'
  );
  const approveClasses = cn(
    'grid h-8 place-items-center rounded-lg bg-white text-xs font-medium text-zinc-950 transition-shadow duration-200',
    isApprovePressed && 'shadow-[0_0_0_4px_rgba(255,255,255,0.12)]'
  );
  const revisionClasses = cn(
    'grid h-8 place-items-center rounded-lg border text-xs font-medium transition-colors duration-200',
    isRevisionPressed ? 'border-white/40 bg-white/10 text-white' : 'border-white/[0.12] text-zinc-300'
  );

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={item.id}
          className="min-w-0"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="truncate text-[13px] text-white">{item.clip.handle}</p>
          <p className="mt-0.5 truncate text-[11px] text-zinc-500">{item.submittedLabel}</p>
        </motion.div>
      </AnimatePresence>

      <div className="relative mt-auto h-[112px]">
        <AnimatePresence initial={false} mode="wait">
          {isDecided ? (
            <motion.div
              key={`${item.id}-result`}
              className="absolute inset-x-0 bottom-0"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className={statusClasses}>
                {isRevision ? null : <CheckCircleIcon className="size-4 shrink-0" aria-hidden="true" />}
                {statusLabel}
              </p>
              {item.note ? (
                <>
                  <p className="mt-2 text-[10px] text-zinc-500">Catatan buat clipper</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-zinc-300">{item.note}</p>
                </>
              ) : (
                <p className="mt-1 text-[11px] leading-snug text-zinc-500">Views mulai dihitung tiap hari.</p>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`${item.id}-actions`}
              className="absolute inset-x-0 bottom-0 space-y-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden="true"
            >
              <motion.span
                className={approveClasses}
                animate={{ scale: isApprovePressed ? 0.94 : 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 26 }}
              >
                Setujui
              </motion.span>
              <motion.span
                className={revisionClasses}
                animate={{ scale: isRevisionPressed ? 0.94 : 1 }}
                transition={{ type: 'spring', stiffness: 520, damping: 26 }}
              >
                Minta Revisi
              </motion.span>
              <span className="grid h-7 place-items-center text-xs font-medium text-zinc-500">Tolak</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
