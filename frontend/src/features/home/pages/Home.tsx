import { useEffect, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionConfig } from 'framer-motion';
import { SyncRoutePageSeo } from '@/lib/seo';
import {
  HomeBenefits,
  HomeClipCutStory,
  HomeClosingCta,
  HomeFaq,
  HomeFooter,
  HomeHero,
  HomeHowItWorks,
  HomeNavbar,
  HomeStatement,
  HomeTrustStrip,
} from '../components';
import type { AudienceType } from '../types';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Landing page orchestrator. Holds the Creator or Brand audience chosen in the navbar and passes
 * it down, and lays the sections out in story order: hero, the cut story, how it works, benefits,
 * the statement, FAQ and the closing call to action. A fixed grain layer sits over everything so
 * flat dark areas read as film rather than plain fills.
 *
 * @returns The rendered landing page.
 */
function HomePage() {
  const [activeAudience, setActiveAudience] = useState<AudienceType>('creator');

  useEffect(() => {
    SyncRoutePageSeo('/');
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col overflow-x-clip bg-[#09090b] font-display text-[#fafafa] antialiased selection:bg-rose-500/25 selection:text-white">
        <div className="landing-grain pointer-events-none fixed inset-0 z-[60]" aria-hidden="true" />

        <HomeNavbar activeAudience={activeAudience} onAudienceChange={setActiveAudience} />

        <main className="w-full flex-1">
          <HomeHero activeAudience={activeAudience} />
          <HomeTrustStrip activeAudience={activeAudience} />
          <HomeClipCutStory activeAudience={activeAudience} />
          <HomeHowItWorks activeAudience={activeAudience} />
          <HomeBenefits activeAudience={activeAudience} />
          <HomeStatement activeAudience={activeAudience} />
          <HomeFaq activeAudience={activeAudience} />
          <HomeClosingCta activeAudience={activeAudience} />
        </main>

        <HomeFooter />
      </div>
    </MotionConfig>
  );
}

export default HomePage;
