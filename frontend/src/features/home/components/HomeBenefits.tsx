import { motion } from 'framer-motion';
import {
  HOME_BENEFITS_CONTENT,
  LANDING_SECTION_BODY_CLASS,
  LANDING_SECTION_TITLE_CLASS,
} from '../constants/home.constants';
import type { HomeBenefitsProps } from '../types';
import { BenefitCalculatorCard } from './BenefitCalculatorCard';
import { BenefitPayoutCard } from './BenefitPayoutCard';
import { BenefitReachCard } from './BenefitReachCard';

/**
 * Benefit section: an asymmetric grid led by the calculator, with reach and payout cards stacked
 * beside it. The calculator is keyed by audience so switching resets it to that audience's default.
 *
 * @param props - Active audience that decides the copy and cards.
 * @returns The rendered benefit section.
 */
export function HomeBenefits({ activeAudience, className = '' }: HomeBenefitsProps) {
  const content = HOME_BENEFITS_CONTENT[activeAudience];
  const sectionClasses = `w-full scroll-mt-16 ${className}`.trim();

  return (
    <section id="benefit" className={sectionClasses} aria-labelledby="benefit-title">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
        <motion.div
          className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 id="benefit-title" className={`lg:col-span-7 ${LANDING_SECTION_TITLE_CLASS}`}>
            {content.title}
          </h2>
          <p className={`max-w-md lg:col-span-5 lg:justify-self-end ${LANDING_SECTION_BODY_CLASS}`}>
            {content.subtitle}
          </p>
        </motion.div>

        <motion.div
          className="mt-14 grid grid-cols-1 gap-4 lg:mt-16 lg:grid-cols-12"
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        >
          <BenefitCalculatorCard
            key={activeAudience}
            activeAudience={activeAudience}
            className="lg:col-span-7 lg:row-span-2"
          />
          <BenefitReachCard activeAudience={activeAudience} className="lg:col-span-5" />
          <BenefitPayoutCard activeAudience={activeAudience} className="lg:col-span-5" />
        </motion.div>
      </div>
    </section>
  );
}
