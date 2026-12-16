import { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import {
  HOME_HOW_IT_WORKS_CONTENT,
  HOW_IT_WORKS_EYEBROW,
  LANDING_SECTION_TITLE_CLASS,
} from '../constants/home.constants';
import type { HomeHowItWorksProps, HowItWorksStepSelection } from '../types';
import { HowItWorksStage } from './HowItWorksStage';
import { HowItWorksStepButton } from './HowItWorksStepButton';

/**
 * Cara Kerja: three steps on the left and a lit product stage on the right. Steps advance on
 * their own while the section is on screen, and any step can be picked directly. The selection
 * resets to the first step when the audience changes, derived during render instead of synced.
 *
 * @param props - Active audience that decides the steps.
 * @returns The rendered how it works section.
 */
export function HomeHowItWorks({ activeAudience, className = '' }: HomeHowItWorksProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [selection, setSelection] = useState<HowItWorksStepSelection>({
    audience: activeAudience,
    index: 0,
  });
  const isInView = useInView(sectionRef, { amount: 0.4 });
  const prefersReducedMotion = useReducedMotion();
  const isReducedMotion = prefersReducedMotion === true;
  const content = HOME_HOW_IT_WORKS_CONTENT[activeAudience];
  const activeIndex = selection.audience === activeAudience ? selection.index : 0;
  const activeStep = content.steps[activeIndex];
  const isAutoPlaying = isInView && !isReducedMotion;

  /**
   * Activates the chosen step for the current audience.
   *
   * @param index - Zero-based step index.
   * @returns void
   */
  function HandleSelect(index: number) {
    setSelection({ audience: activeAudience, index });
  }

  /**
   * Moves to the next step once the active step's time runs out, looping back to the first.
   *
   * @returns void
   */
  function HandleProgressComplete() {
    const nextIndex = (activeIndex + 1) % content.steps.length;
    setSelection({ audience: activeAudience, index: nextIndex });
  }

  const sectionClasses = `w-full scroll-mt-16 ${className}`.trim();

  return (
    <section ref={sectionRef} id="cara-kerja" className={sectionClasses} aria-labelledby="how-it-works-title">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
        <motion.div
          className="max-w-2xl"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-sm text-zinc-500">{HOW_IT_WORKS_EYEBROW}</p>
          <h2 id="how-it-works-title" className={`mt-4 ${LANDING_SECTION_TITLE_CLASS}`}>
            {content.title}
          </h2>
        </motion.div>

        <div className="mt-14 grid grid-cols-1 items-center gap-12 lg:mt-20 lg:grid-cols-12 lg:gap-16">
          <ol className="border-t border-white/[0.08] lg:col-span-5">
            {content.steps.map((step, index) => (
              <HowItWorksStepButton
                key={step.id}
                step={step}
                stepNumber={index + 1}
                isActive={index === activeIndex}
                isAutoPlaying={isAutoPlaying}
                isReducedMotion={isReducedMotion}
                onSelect={HandleSelect}
                onProgressComplete={HandleProgressComplete}
              />
            ))}
          </ol>

          <HowItWorksStage visual={activeStep.visual} className="lg:col-span-7" />
        </div>
      </div>
    </section>
  );
}
