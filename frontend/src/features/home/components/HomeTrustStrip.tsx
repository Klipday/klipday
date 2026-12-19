import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { HOME_TRUST_STRIP_CONTENT } from '../constants/home.constants';
import type { HomeTrustStripProps } from '../types';
import { HomeTrustStripIllustration } from './HomeTrustStripIllustration';

const COLUMN_STAGGER_SECONDS = 0.09;

/**
 * Editorial four-column highlight strip directly below the hero. Each pillar pairs a bespoke
 * thin-stroke architectural SVG illustration with one crimson focal accent and a single concise
 * statement tailored to Creator or Brand mode.
 *
 * @param props - Active audience that determines which highlights are shown.
 * @returns The rendered trust strip section.
 */
export function HomeTrustStrip({ activeAudience, className = '' }: HomeTrustStripProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, amount: 0.25 });
  const prefersReducedMotion = useReducedMotion();
  const isReducedMotion = prefersReducedMotion === true;
  const items = HOME_TRUST_STRIP_CONTENT[activeAudience];
  const ariaLabel = activeAudience === 'creator' ? 'Keunggulan platform untuk creator' : 'Keunggulan platform untuk brand';
  const sectionClasses = `w-full py-14 sm:py-20 lg:py-24 ${className}`.trim();

  return (
    <section ref={sectionRef} aria-label={ariaLabel} className={sectionClasses}>
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <ul className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-10">
          {items.map((item, index) => {
            const delaySeconds = index * COLUMN_STAGGER_SECONDS;

            return (
              <motion.li
                key={item.id}
                className="group flex flex-col items-center text-center"
                initial={isReducedMotion ? false : { opacity: 0, y: 16 }}
                animate={isInView || isReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
                transition={{ duration: 0.6, delay: delaySeconds, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="flex items-end justify-center">
                  <HomeTrustStripIllustration
                    visual={item.visual}
                    delaySeconds={delaySeconds}
                    isVisible={isInView}
                    isReducedMotion={isReducedMotion}
                  />
                </div>
                <p className="mt-7 max-w-[14rem] font-display text-xl font-medium leading-[1.24] tracking-[-0.025em] text-zinc-100 transition-colors duration-300 group-hover:text-white sm:text-[22px]">
                  {item.title}
                </p>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
