import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import {
  HERO_CARD_DEPTH_PX,
  HERO_CLIP_PLAYBACK_OFFSETS,
  HERO_CLIPS,
  HERO_PHONE_DEPTH_PX,
  HERO_TILT_MAX_DEGREES,
} from '../constants/home.constants';
import type { HeroClipStackProps } from '../types';
import { ClipFrame } from './ClipFrame';
import { HeroBrandChips } from './HeroBrandChips';
import { HeroCreatorChips } from './HeroCreatorChips';

/**
 * Hero visual: three real clips fanned like a feed, all playing out of sync, with the
 * audience's product cards floating over them. On load the side clips fan out from
 * behind the front clip; switching audience swaps the cards with a short rise. Phones and
 * cards bob gently, the front screen spills its own light behind it, and on desktop the
 * stack tilts toward the pointer with the cards shifting further than the phones.
 *
 * @param props - Active audience that decides which product cards appear.
 * @returns The rendered clip stack.
 */
export function HeroClipStack({ activeAudience, className = '' }: HeroClipStackProps) {
  const stackRef = useRef<HTMLDivElement>(null);
  const previousAudience = useRef(activeAudience);
  const [frontClip, leftClip, rightClip] = HERO_CLIPS;
  const isCreator = activeAudience === 'creator';

  useGSAP(
    () => {
      const matchMedia = gsap.matchMedia();

      matchMedia.add('(prefers-reduced-motion: no-preference)', () => {
        const entrance = gsap.timeline({ defaults: { ease: 'expo.out' }, delay: 0.25 });
        entrance
          .from('.hero-clip-front', { y: 48, autoAlpha: 0, scale: 0.94, duration: 1.2 })
          .from('.hero-clip-left', { x: 90, rotation: 8, autoAlpha: 0, duration: 1.2 }, '-=0.95')
          .from('.hero-clip-right', { x: -90, rotation: -7, autoAlpha: 0, duration: 1.2 }, '<')
          .from('.hero-chip', { y: 18, scale: 0.94, autoAlpha: 0, duration: 0.9, stagger: 0.12 }, '-=0.7');
      });

      return () => {
        matchMedia.revert();
      };
    },
    { scope: stackRef }
  );

  useGSAP(
    () => {
      const pointerArea = stackRef.current?.closest('section');
      if (!pointerArea) {
        return;
      }

      const matchMedia = gsap.matchMedia();
      matchMedia.add('(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
        const followVars: gsap.TweenVars = { duration: 0.9, ease: 'power3.out' };
        gsap.set('.hero-tilt', { transformPerspective: 1400 });
        const tiltXTo = gsap.quickTo('.hero-tilt', 'rotationX', followVars);
        const tiltYTo = gsap.quickTo('.hero-tilt', 'rotationY', followVars);
        const phoneXTo = gsap.quickTo('.hero-phone-layer', 'x', followVars);
        const phoneYTo = gsap.quickTo('.hero-phone-layer', 'y', followVars);
        const cardXTo = gsap.quickTo('.hero-card-layer', 'x', followVars);
        const cardYTo = gsap.quickTo('.hero-card-layer', 'y', followVars);

        /**
         * Turns the stack to face the pointer and shifts each layer by its depth.
         *
         * @param pointerX - Pointer across the hero, from -1 (left edge) to 1 (right edge).
         * @param pointerY - Pointer down the hero, from -1 (top) to 1 (bottom).
         */
        const FollowPointer = (pointerX: number, pointerY: number) => {
          tiltYTo(pointerX * HERO_TILT_MAX_DEGREES);
          tiltXTo(-pointerY * HERO_TILT_MAX_DEGREES);
          phoneXTo(pointerX * HERO_PHONE_DEPTH_PX);
          phoneYTo(pointerY * HERO_PHONE_DEPTH_PX);
          cardXTo(pointerX * HERO_CARD_DEPTH_PX);
          cardYTo(pointerY * HERO_CARD_DEPTH_PX);
        };

        /**
         * Maps a pointer position inside the hero to the -1 to 1 range on both axes.
         *
         * @param event - The pointer move over the hero section.
         */
        const HandlePointerMove = (event: PointerEvent) => {
          const bounds = pointerArea.getBoundingClientRect();
          const pointerX = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
          const pointerY = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;
          FollowPointer(pointerX, pointerY);
        };

        /** Eases the stack back to rest when the pointer leaves the hero. */
        const HandlePointerLeave = () => {
          FollowPointer(0, 0);
        };

        pointerArea.addEventListener('pointermove', HandlePointerMove);
        pointerArea.addEventListener('pointerleave', HandlePointerLeave);

        return () => {
          pointerArea.removeEventListener('pointermove', HandlePointerMove);
          pointerArea.removeEventListener('pointerleave', HandlePointerLeave);
        };
      });

      return () => {
        matchMedia.revert();
      };
    },
    { scope: stackRef }
  );

  useGSAP(
    () => {
      // Only an actual audience switch animates the cards; the first render belongs to the entrance timeline.
      const isAudienceSwitch = previousAudience.current !== activeAudience;
      previousAudience.current = activeAudience;
      if (!isAudienceSwitch) {
        return;
      }

      const matchMedia = gsap.matchMedia();
      matchMedia.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          '.hero-chip',
          { y: 14, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.08, ease: 'power3.out' }
        );
      });

      return () => {
        matchMedia.revert();
      };
    },
    { scope: stackRef, dependencies: [activeAudience], revertOnUpdate: true }
  );

  const stackClasses = `relative mx-auto aspect-[10/11] w-full max-w-[470px] ${className}`.trim();

  return (
    <div ref={stackRef} className={stackClasses}>
      <div className="hero-tilt absolute inset-0">
        <div className="hero-phone-layer absolute inset-0">
          <div className="hero-clip-left absolute left-[1%] top-[13%] w-[37%] -rotate-[8deg] opacity-70">
            <div className="animate-float [--float-delay:-2.4s] [--float-duration:7s]">
              <ClipFrame clip={leftClip} isPlaying playbackOffsetSeconds={HERO_CLIP_PLAYBACK_OFFSETS.left} />
            </div>
          </div>
          <div className="hero-clip-right absolute right-[1%] top-[17%] w-[37%] rotate-[7deg] opacity-70">
            <div className="animate-float [--float-delay:-4.8s] [--float-duration:6.5s]">
              <ClipFrame clip={rightClip} isPlaying playbackOffsetSeconds={HERO_CLIP_PLAYBACK_OFFSETS.right} />
            </div>
          </div>
          <div className="hero-clip-front absolute left-1/2 top-0 w-[52%] -translate-x-1/2">
            <div className="animate-float relative isolate">
              <img
                src={frontClip.imageSrc}
                alt=""
                aria-hidden="true"
                decoding="async"
                className="animate-ambient pointer-events-none absolute -inset-[8%] -z-10 h-[116%] w-[116%] rounded-[40px] object-cover opacity-45 blur-3xl saturate-150"
              />
              <ClipFrame
                clip={frontClip}
                isPlaying
                isPriority
                playbackOffsetSeconds={HERO_CLIP_PLAYBACK_OFFSETS.front}
              />
            </div>
          </div>
        </div>

        <div className="hero-card-layer pointer-events-none absolute inset-0">
          {isCreator ? <HeroCreatorChips /> : <HeroBrandChips />}
        </div>
      </div>
    </div>
  );
}
