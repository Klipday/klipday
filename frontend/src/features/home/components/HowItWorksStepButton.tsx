import { motion } from 'framer-motion';
import { HOW_IT_WORKS_STEP_DURATION_SECONDS } from '../constants/home.constants';
import type { HowItWorksStepButtonProps } from '../types';

/**
 * One Cara Kerja step. The active step opens its description, and the hairline under it fills
 * with crimson for as long as the step stays on screen before the next one takes over.
 *
 * @param props - Step content, its state, and the select and finish callbacks.
 * @returns The rendered step list item.
 */
export function HowItWorksStepButton({
  step,
  stepNumber,
  isActive,
  isAutoPlaying,
  isReducedMotion,
  onSelect,
  onProgressComplete,
}: HowItWorksStepButtonProps) {
  const numberLabel = String(stepNumber).padStart(2, '0');
  const titleColorClass = isActive ? 'text-white' : 'text-zinc-500 group-hover:text-zinc-300';
  const descriptionRowsClass = isActive ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]';
  const isProgressRunning = isActive && isAutoPlaying;
  const isProgressStatic = isActive && isReducedMotion;

  /**
   * Makes this step the active one.
   *
   * @returns void
   */
  function HandleClick() {
    onSelect(stepNumber - 1);
  }

  return (
    <li>
      <button
        type="button"
        onClick={HandleClick}
        aria-current={isActive ? 'step' : undefined}
        className="group w-full py-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-4 focus-visible:ring-offset-[#09090b]"
      >
        <span className="flex items-baseline gap-4">
          <span className="w-6 shrink-0 text-sm text-zinc-600 tabular-nums">{numberLabel}</span>
          <span
            className={`text-xl font-medium tracking-[-0.02em] transition-colors duration-300 sm:text-2xl ${titleColorClass}`}
          >
            {step.title}
          </span>
        </span>
        <span
          className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${descriptionRowsClass}`}
        >
          <span className="overflow-hidden">
            <span className="block max-w-md pl-10 pt-3 text-[15px] leading-relaxed text-zinc-400">
              {step.description}
            </span>
          </span>
        </span>
      </button>

      <div className="relative h-px overflow-hidden bg-white/[0.08]" aria-hidden="true">
        {isProgressRunning ? (
          <motion.div
            className="absolute inset-0 origin-left bg-[#F43F5E]"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: HOW_IT_WORKS_STEP_DURATION_SECONDS, ease: 'linear' }}
            onAnimationComplete={onProgressComplete}
          />
        ) : null}
        {isProgressStatic ? <div className="absolute inset-0 bg-[#F43F5E]" /> : null}
      </div>
    </li>
  );
}
