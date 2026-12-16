import { useRef } from 'react';
import type { MouseEvent } from 'react';
import { Link } from 'react-router';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ArrowRightIcon } from '@solar-icons/react/linear';
import {
  HOME_HERO_CONTENT,
  LANDING_PRIMARY_BUTTON_CLASS,
  LANDING_SECONDARY_BUTTON_CLASS,
} from '../constants/home.constants';
import { UseMagneticHover } from '../hooks/use-magnetic-hover';
import type { HomeHeroProps } from '../types';
import { ScrollToSection } from '../utils';
import { HeroClipStack } from './HeroClipStack';
import { LightLeak } from './LightLeak';

/**
 * Landing hero: the audience slogan on the left, real clips with live product cards on the right,
 * lit by one light leak from the top right. The slogan rises line by line on load and again,
 * shorter, whenever the visitor switches between Creator and Brand.
 *
 * @param props - Active audience that decides slogan, subcopy and actions.
 * @returns The rendered hero section.
 */
export function HomeHero({ activeAudience, className = '' }: HomeHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const previousAudience = useRef(activeAudience);
  const primaryCtaRef = UseMagneticHover<HTMLAnchorElement>();
  const content = HOME_HERO_CONTENT[activeAudience];

  useGSAP(
    () => {
      const matchMedia = gsap.matchMedia();
      // Comparing audiences instead of using a "played" flag keeps the entrance intact under StrictMode's double effect run.
      const isEntrance = previousAudience.current === activeAudience;
      previousAudience.current = activeAudience;

      matchMedia.add('(prefers-reduced-motion: no-preference)', () => {
        if (isEntrance) {
          const entrance = gsap.timeline({ defaults: { ease: 'expo.out' } });
          entrance
            .from('.hero-line', { yPercent: 110, duration: 1.15, stagger: 0.09 })
            .from('.hero-fade', { y: 16, autoAlpha: 0, duration: 0.9, stagger: 0.08 }, '-=0.8');
          return;
        }

        gsap.from('.hero-line', { yPercent: 100, duration: 0.7, stagger: 0.06, ease: 'expo.out' });
        gsap.from('.hero-subcopy', { autoAlpha: 0, y: 8, duration: 0.5, ease: 'power2.out' });
      });

      matchMedia.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        gsap.to('.hero-stack', {
          yPercent: -8,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      });

      return () => {
        matchMedia.revert();
      };
    },
    { scope: sectionRef, dependencies: [activeAudience], revertOnUpdate: true }
  );

  /**
   * Scrolls to the section the secondary action points at instead of jumping.
   *
   * @param event - Click event of the secondary action.
   * @returns void
   */
  function HandleSecondaryClick(event: MouseEvent<HTMLAnchorElement>) {
    ScrollToSection(event, content.secondaryCtaHref);
  }

  const sectionClasses = `relative isolate w-full overflow-hidden ${className}`.trim();

  return (
    <section ref={sectionRef} className={sectionClasses} aria-labelledby="hero-title">
      <LightLeak className="-right-[18%] -top-[22%] -z-10 h-[115%] w-[95%] opacity-90 lg:-right-[8%] lg:w-[75%]" />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-[#09090b]"
        aria-hidden="true"
      />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-16 px-5 pb-20 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-12 lg:gap-8 lg:pb-28 lg:pt-20">
        <div className="lg:col-span-7">
          <h1
            id="hero-title"
            className="font-display text-[clamp(2.75rem,7.2vw,5.75rem)] font-medium leading-[0.98] tracking-[-0.045em] text-white"
          >
            {content.headlineLines.map((line) => (
              <span key={line} className="-mb-[0.12em] block overflow-hidden pb-[0.12em]">
                <span className="hero-line block">
                  {line}
                  <span className="text-[#E11D48]">.</span>{' '}
                </span>
              </span>
            ))}
          </h1>

          <p className="hero-fade hero-subcopy mt-7 max-w-[31rem] text-[17px] leading-relaxed text-zinc-400 sm:text-lg">
            {content.subcopy}
          </p>

          <div className="hero-fade mt-10 flex flex-wrap items-center gap-3">
            <Link ref={primaryCtaRef} to={content.primaryCtaHref} className={LANDING_PRIMARY_BUTTON_CLASS}>
              {content.primaryCtaLabel}
              <ArrowRightIcon className="size-4" aria-hidden="true" />
            </Link>
            <a
              href={content.secondaryCtaHref}
              onClick={HandleSecondaryClick}
              className={LANDING_SECONDARY_BUTTON_CLASS}
            >
              {content.secondaryCtaLabel}
            </a>
          </div>
          <p className="hero-fade mt-4 text-sm text-zinc-500">{content.ctaNote}</p>
        </div>

        <div className="hero-stack px-6 sm:px-10 lg:col-span-5 lg:px-0">
          <HeroClipStack activeAudience={activeAudience} />
        </div>
      </div>
    </section>
  );
}
