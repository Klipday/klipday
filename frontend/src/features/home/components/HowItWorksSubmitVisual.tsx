import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircleIcon } from '@solar-icons/react/linear';
import { cn } from '@/lib/utils';
import { RenderPlatformLogo } from '@/features/submission/components/SocialPlatformIcons';
import {
  HERO_CLIPS,
  HOW_IT_WORKS_RECENT_VIDEOS,
  HOW_IT_WORKS_SUBMIT_DETAILS,
  HOW_IT_WORKS_SUBMIT_PICK_STEP_INDEX,
  HOW_IT_WORKS_SUBMIT_SEND_STEP_INDEX,
  HOW_IT_WORKS_SUBMIT_STAGE_TIMES_MS,
  HOW_IT_WORKS_SUBMIT_STEPS,
  LANDING_EXAMPLE_CAMPAIGN,
  LANDING_STAGE_CARD_CLASS,
} from '../constants/home.constants';
import { UseStagedSequence } from '../hooks/use-staged-sequence';
import type { HowItWorksVisualProps } from '../types';

/**
 * Stage panel for "Posting di akunmu, kirim linknya", modelled on the real submission dialog: the
 * stepper, the verified account, and a picker with the latest videos on that account. The
 * campaign clip gets picked, sent, and lands in the brand's review queue.
 * With reduced motion the sent state is shown straight away.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered submission panel.
 */
export function HowItWorksSubmitVisual({ className = '' }: HowItWorksVisualProps) {
  const { targetRef: panelRef, stage } = UseStagedSequence(HOW_IT_WORKS_SUBMIT_STAGE_TIMES_MS);
  const isPicked = stage >= 1;
  const isPressing = stage === 2;
  const isSent = stage >= 3;
  const activeStepIndex =
    isPressing || isSent ? HOW_IT_WORKS_SUBMIT_SEND_STEP_INDEX : HOW_IT_WORKS_SUBMIT_PICK_STEP_INDEX;
  const clip = HERO_CLIPS[0];
  const platformLogo = RenderPlatformLogo('TIKTOK', 'size-3');
  const sendScale = isPressing ? 0.95 : 1;
  const cardClasses = cn(LANDING_STAGE_CARD_CLASS, 'max-w-[380px]', className);

  return (
    <div ref={panelRef} className={cardClasses}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-white">Kirim Video</p>
        <p className="truncate text-[11px] text-zinc-500">{LANDING_EXAMPLE_CAMPAIGN.brandName}</p>
      </div>

      <ol className="mt-4 grid grid-cols-4 gap-1.5">
        {HOW_IT_WORKS_SUBMIT_STEPS.map((stepLabel, index) => {
          const isDone = index < activeStepIndex;
          const isActive = index === activeStepIndex;
          const barClasses = cn(
            'h-[3px] rounded-full bg-white/10 transition-colors duration-500',
            isDone && 'bg-white/60',
            isActive && 'bg-[#E11D48]'
          );
          const labelClasses = cn(
            'mt-1.5 text-[10px] transition-colors duration-500',
            isActive ? 'text-white' : 'text-zinc-500'
          );
          return (
            <li key={stepLabel}>
              <div className={barClasses} />
              <p className={labelClasses}>{stepLabel}</p>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex items-center gap-3 border-t border-white/[0.06] pt-4">
        <img
          src={clip.imageSrc}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-8 shrink-0 rounded-full object-cover object-[50%_32%]"
        />
        <div className="min-w-0">
          <p className="truncate text-[13px] text-white">{clip.handle}</p>
          <p className="flex items-center gap-1 text-[11px] text-zinc-500">
            {platformLogo}
            {HOW_IT_WORKS_SUBMIT_DETAILS.accountLabel}
          </p>
        </div>
      </div>

      <p className="mt-4 text-[11px] text-zinc-500">Pilih video dari akunmu</p>
      <ul className="mt-2 grid grid-cols-3 gap-2">
        {HOW_IT_WORKS_RECENT_VIDEOS.map((video) => {
          const isChosen = video.isCampaignClip && isPicked;
          const isDimmed = !video.isCampaignClip && isPicked;
          const thumbnailStyle: CSSProperties = { objectPosition: video.imagePosition };
          const tileClasses = cn(
            'relative aspect-[3/4] overflow-hidden rounded-xl bg-zinc-950 ring-offset-2 ring-offset-zinc-900 transition-shadow duration-300',
            isChosen ? 'ring-2 ring-white' : 'ring-0'
          );
          return (
            <motion.li
              key={video.id}
              className={tileClasses}
              animate={{ scale: isChosen ? 1.04 : 1, opacity: isDimmed ? 0.4 : 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            >
              <img
                src={video.imageSrc}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
                style={thumbnailStyle}
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent"
                aria-hidden="true"
              />
              <span className="absolute bottom-1.5 left-2 text-[10px] text-white/85">{video.postedLabel}</span>
              <AnimatePresence>
                {isChosen ? (
                  <motion.span
                    className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm"
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                  >
                    <CheckCircleIcon className="size-4" aria-label="Dipilih" />
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </motion.li>
          );
        })}
      </ul>

      <div className="relative mt-4 h-9">
        <AnimatePresence initial={false} mode="popLayout">
          {isSent ? (
            <motion.div
              key="sent"
              className="absolute inset-0 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3 text-[11px]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="text-zinc-400">Video terkirim</span>
              <span className="truncate font-medium text-amber-500">{HOW_IT_WORKS_SUBMIT_DETAILS.statusLabel}</span>
            </motion.div>
          ) : (
            <motion.span
              key="send"
              className={cn(
                'absolute inset-0 grid place-items-center rounded-xl text-xs font-medium transition-colors duration-300',
                isPicked ? 'bg-white text-zinc-950' : 'bg-white/[0.06] text-zinc-500'
              )}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, scale: sendScale }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              Kirim Video
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
