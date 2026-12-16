import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import {
  CUT_STORY_ARC_DEGREES,
  CUT_STORY_CLIPS,
  CUT_STORY_CONTENT,
  CUT_STORY_FOOTAGE_DURATION_SECONDS,
  CUT_STORY_PLAYBACK_STEP_SECONDS,
  CUT_STORY_RESTING_PROGRESS,
  CUT_STORY_REVEAL_DURATION,
  CUT_STORY_SEGMENTS,
  LANDING_SECTION_BODY_CLASS,
  LANDING_SECTION_TITLE_CLASS,
} from '../constants/home.constants';
import type { HomeClipCutStoryProps } from '../types';
import { FormatTimecode } from '../utils';
import { ClipFrame } from './ClipFrame';
import { CutStoryTimeline } from './CutStoryTimeline';
import { LightLeak } from './LightLeak';

/**
 * The page's core story in one scroll: a playhead runs across the brand's long footage, and every
 * cut it passes rises out of the timeline as a vertical clip posted by a different clipper, lit in
 * the cut's colour for a moment and then playing on its own. On desktop the section pins
 * while the playhead runs; on smaller screens it scrubs in place; with reduced motion the finished
 * state is shown.
 *
 * @param props - Active audience that decides the headline and description.
 * @returns The rendered cut story section.
 */
export function HomeClipCutStory({ activeAudience, className = '' }: HomeClipCutStoryProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const content = CUT_STORY_CONTENT[activeAudience];

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) {
        return;
      }

      const timecodeNode = section.querySelector<HTMLElement>('.cut-timecode');
      const segmentNodes = gsap.utils.toArray<HTMLElement>('.cut-segment', section);
      const labelNodes = gsap.utils.toArray<HTMLElement>('.cut-label', section);
      const clipNodes = gsap.utils.toArray<HTMLElement>('.cut-clip', section);
      const glowNodes = gsap.utils.toArray<HTMLElement>('.cut-clip-glow', section);
      const matchMedia = gsap.matchMedia();

      /**
       * Writes the playhead position as an editor timecode without a React render per frame.
       *
       * @param progress - Playhead progress from 0 to 1.
       * @returns void
       */
      function UpdateTimecode(progress: number) {
        if (!timecodeNode) {
          return;
        }
        const seconds = progress * CUT_STORY_FOOTAGE_DURATION_SECONDS;
        const timecode = FormatTimecode(seconds);
        timecodeNode.textContent = timecode;
      }

      /**
       * Builds the scrubbed timeline: the playhead crosses the footage, each cut is selected
       * as the playhead passes it, and once the cut is complete its clip rises out of the
       * timeline, sharpens from a blur, flashes in the cut's colour and settles.
       *
       * @param scrollTrigger - Scroll trigger settings for this screen size.
       * @param settleDegrees - Final turn of each clip, or none to settle flat.
       * @returns void
       */
      function BuildCutTimeline(scrollTrigger: ScrollTrigger.Vars, settleDegrees: readonly number[]) {
        const timeline = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger });

        /**
         * Keeps the timecode on the scrubbed playhead rather than the raw scroll position,
         * so the numbers never run ahead of the line while the scrub catches up.
         *
         * @returns void
         */
        function HandleTimelineUpdate() {
          const playheadProgress = Math.min(timeline.time(), 1);
          UpdateTimecode(playheadProgress);
        }

        timeline.eventCallback('onUpdate', HandleTimelineUpdate);

        timeline.fromTo('.cut-playhead', { xPercent: 0 }, { xPercent: 100, duration: 1 }, 0);

        CUT_STORY_SEGMENTS.forEach((segment, index) => {
          const cutStart = segment.startPercent / 100;
          const cutLength = segment.widthPercent / 100;
          const cutEnd = cutStart + cutLength;

          timeline.fromTo(
            [segmentNodes[index], labelNodes[index]],
            { scaleX: 0, autoAlpha: 0 },
            { scaleX: 1, autoAlpha: 1, duration: cutLength },
            cutStart
          );
          const settleRotation = settleDegrees[index] ?? 0;
          const revealStart = cutEnd - 0.02;
          timeline.fromTo(
            clipNodes[index],
            {
              autoAlpha: 0,
              yPercent: 24,
              rotationX: -34,
              rotationY: 0,
              scale: 0.84,
              filter: 'blur(14px)',
              transformPerspective: 900,
              transformOrigin: '50% 100%',
            },
            {
              autoAlpha: 1,
              yPercent: 0,
              rotationX: 0,
              rotationY: settleRotation,
              scale: 1,
              filter: 'blur(0px)',
              duration: CUT_STORY_REVEAL_DURATION,
              ease: 'power2.out',
            },
            revealStart
          );
          timeline.fromTo(glowNodes[index], { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03 }, cutEnd);
          // A later fromTo on the same element must not render early, or the glow would start lit.
          timeline.fromTo(
            glowNodes[index],
            { autoAlpha: 1 },
            { autoAlpha: 0, duration: 0.1, immediateRender: false },
            cutEnd + 0.05
          );
        });

        HandleTimelineUpdate();
      }

      matchMedia.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
        const desktopTrigger: ScrollTrigger.Vars = {
          trigger: section,
          start: 'top top',
          end: '+=180%',
          pin: true,
          // GSAP turns pin spacing off by default inside flex parents; the next section must wait for the pin.
          pinSpacing: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        };
        BuildCutTimeline(desktopTrigger, CUT_STORY_ARC_DEGREES);
      });

      matchMedia.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
        const mobileTrigger: ScrollTrigger.Vars = {
          trigger: section,
          start: 'top 60%',
          end: 'bottom 75%',
          scrub: 1,
        };
        // The 2 by 2 grid on small screens reads better flat than curved.
        BuildCutTimeline(mobileTrigger, []);
      });

      matchMedia.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('.cut-playhead', { xPercent: CUT_STORY_RESTING_PROGRESS * 100 });
      });

      return () => {
        matchMedia.revert();
      };
    },
    { scope: sectionRef }
  );

  const sectionClasses = `relative isolate w-full overflow-hidden ${className}`.trim();

  return (
    <section ref={sectionRef} className={sectionClasses} aria-labelledby="cut-story-title">
      <LightLeak className="bottom-[2%] -left-[12%] -z-10 h-[75%] w-[70%] rotate-180 opacity-50" />

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 py-24 sm:px-8 lg:min-h-[100svh] lg:grid-cols-12 lg:content-center lg:gap-x-8 lg:gap-y-12 lg:pb-16 lg:pt-28">
        <div className="lg:col-span-5 lg:self-end">
          <h2 id="cut-story-title" className={LANDING_SECTION_TITLE_CLASS}>
            {content.title}
          </h2>
          <p className={`mt-5 max-w-md ${LANDING_SECTION_BODY_CLASS}`}>{content.description}</p>
        </div>

        <ul className="order-3 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:order-none lg:col-span-7">
          {CUT_STORY_CLIPS.map((clip, index) => {
            const playbackOffset = index * CUT_STORY_PLAYBACK_STEP_SECONDS;
            return (
              <li key={clip.id} className="cut-clip relative">
                <ClipFrame clip={clip} isPlaying playbackOffsetSeconds={playbackOffset} />
                <div
                  className="cut-clip-glow pointer-events-none absolute inset-0 rounded-[28px] opacity-0 ring-2 ring-[#F43F5E] shadow-[0_0_48px_-8px_rgba(244,63,94,0.75)]"
                  aria-hidden="true"
                />
              </li>
            );
          })}
        </ul>

        <div className="order-2 lg:order-none lg:col-span-12">
          <CutStoryTimeline />
          <p className="mt-3 text-xs text-zinc-600">{content.footnote}</p>
        </div>
      </div>
    </section>
  );
}
