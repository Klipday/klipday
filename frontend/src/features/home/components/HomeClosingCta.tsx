import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { ArrowRightIcon, ArrowRightUpIcon } from '@solar-icons/react/linear';
import {
  HERO_CLIPS,
  HOME_CLOSING_CTA_CONTENT,
  LANDING_PRIMARY_BUTTON_CLASS,
  LANDING_SECONDARY_BUTTON_CLASS,
  LANDING_SECTION_BODY_CLASS,
  LANDING_SECTION_TITLE_CLASS,
} from '../constants/home.constants';
import { UseMagneticHover } from '../hooks/use-magnetic-hover';
import type { HomeClosingCtaProps } from '../types';
import { ClipFrame } from './ClipFrame';
import { LightLeak } from './LightLeak';

/**
 * Closing call to action: a lit band with the last push for the active audience, the main action,
 * a community or support link, and two clips leaning in from the right edge on wide screens.
 *
 * @param props - Active audience that decides the copy and actions.
 * @returns The rendered closing call to action.
 */
export function HomeClosingCta({ activeAudience, className = '' }: HomeClosingCtaProps) {
  const content = HOME_CLOSING_CTA_CONTENT[activeAudience];
  const primaryCtaRef = UseMagneticHover<HTMLAnchorElement>();
  const [, backClip, frontClip] = HERO_CLIPS;
  const sectionClasses = `w-full px-5 pb-24 sm:px-8 lg:pb-32 ${className}`.trim();

  return (
    <section className={sectionClasses} aria-labelledby="closing-cta-title">
      <motion.div
        className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-950 px-6 py-16 sm:px-12 sm:py-20 lg:px-16 lg:py-24"
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <LightLeak className="-bottom-[60%] -right-[20%] -z-10 h-[160%] w-[90%] rotate-[160deg] opacity-80" />

        <div className="pointer-events-none absolute -bottom-[38%] right-[6%] hidden w-[26%] lg:block" aria-hidden="true">
          <div className="relative">
            <ClipFrame clip={backClip} className="absolute -left-[58%] top-[14%] w-[82%] -rotate-[8deg] opacity-55" />
            <ClipFrame clip={frontClip} isPlaying className="relative w-[88%] rotate-[5deg]" />
          </div>
        </div>

        <div className="relative max-w-xl">
          <h2 id="closing-cta-title" className={LANDING_SECTION_TITLE_CLASS}>
            {content.title}
          </h2>
          <p className={`mt-5 ${LANDING_SECTION_BODY_CLASS}`}>{content.description}</p>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link ref={primaryCtaRef} to={content.primaryHref} className={LANDING_PRIMARY_BUTTON_CLASS}>
              {content.primaryLabel}
              <ArrowRightIcon className="size-4" aria-hidden="true" />
            </Link>
            <a
              href={content.secondaryHref}
              target="_blank"
              rel="noopener noreferrer"
              className={LANDING_SECONDARY_BUTTON_CLASS}
            >
              {content.secondaryLabel}
              <ArrowRightUpIcon className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
