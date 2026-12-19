import { motion, type Transition } from 'framer-motion';
import type { HomeTrustStripIllustrationProps, TrustStripVisualKey } from '../types';

const STROKE_WHITE = 'rgba(255, 255, 255, 0.86)';
const STROKE_MUTED = 'rgba(255, 255, 255, 0.36)';
const STROKE_CRIMSON = '#E11D48';
const DRAW_EASE: readonly [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Builds the stroke draw-in transition for white structural paths.
 *
 * @param delaySeconds - Base column stagger delay in seconds.
 * @param extraDelay - Fine intra-drawing offset in seconds.
 * @returns Framer Motion transition configuration.
 */
function BuildStrokeTransition(delaySeconds: number, extraDelay = 0): Transition {
  const transition: Transition = {
    pathLength: { duration: 0.72, delay: delaySeconds + extraDelay, ease: DRAW_EASE },
    opacity: { duration: 0.3, delay: delaySeconds + extraDelay },
  };
  return transition;
}

/**
 * Builds the draw-in transition for the single crimson focal accent in each illustration.
 *
 * @param delaySeconds - Base column stagger delay in seconds.
 * @returns Framer Motion transition configuration.
 */
function BuildAccentTransition(delaySeconds: number): Transition {
  const transition: Transition = {
    pathLength: { duration: 0.52, delay: delaySeconds + 0.36, ease: DRAW_EASE },
    opacity: { duration: 0.28, delay: delaySeconds + 0.32 },
  };
  return transition;
}

/**
 * Renders the geometric architectural strokes for one of the eight trust-strip pillars.
 * Each illustration uses uniform 1.25px white line work with a single crimson (`#E11D48`)
 * focal element that shifts subtly when the parent column is hovered.
 *
 * @param visual - Pillar visual identifier.
 * @param delaySeconds - Column stagger delay for entrance draw-in.
 * @param isVisible - Whether the strip is in view.
 * @param isReducedMotion - Whether the user prefers reduced motion.
 * @returns The SVG group elements for the selected illustration.
 */
function RenderIllustrationPaths(
  visual: TrustStripVisualKey,
  delaySeconds: number,
  isVisible: boolean,
  isReducedMotion: boolean
) {
  const initialStroke = isReducedMotion ? false : { pathLength: 0, opacity: 0 };
  const animateStroke = isVisible || isReducedMotion ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 };
  const primaryTransition = BuildStrokeTransition(delaySeconds);
  const secondaryTransition = BuildStrokeTransition(delaySeconds, 0.14);
  const accentTransition = BuildAccentTransition(delaySeconds);
  const accentHoverClass =
    'transition-[transform,fill] duration-300 ease-out fill-transparent group-hover:fill-[#E11D48]/15 group-hover:-translate-y-0.5';

  switch (visual) {
    case 'creator-followers':
      return (
        <>
          <motion.path
            d="M16 98 H164"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M24 22 H78 V98 H24 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M51 37 A8 8 0 1 0 51 53 A8 8 0 1 0 51 37 M37 68 C37 60 65 60 65 68"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M36 80 H66 M42 88 H60"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M94 98 V74 H110 V98 M118 98 V58 H134 V98 M142 98 V46 H158 V98"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M114 14 H158 V36 H114 Z"
            stroke={STROKE_CRIMSON}
            className={accentHoverClass}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
          <motion.path
            d="M132 20 L142 25 L132 30 Z"
            stroke={STROKE_CRIMSON}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
        </>
      );

    case 'creator-materials':
      return (
        <>
          <motion.path
            d="M16 98 H164 M28 93 V98 M58 93 V98 M88 93 V98 M118 93 V98 M148 93 V98"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M18 32 H162 V80 H18 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M18 42 H162 M18 70 H162 M54 42 V70 M90 42 V70 M126 42 V70"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M28 36 H34 M44 36 H50 M64 36 H70 M80 36 H86 M136 36 H142 M152 36 H158"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M90 24 H126 V88 H90 Z"
            stroke={STROKE_CRIMSON}
            className={accentHoverClass}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
          <motion.path
            d="M108 16 V24 M108 88 V96"
            stroke={STROKE_CRIMSON}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
        </>
      );

    case 'creator-pooled':
      return (
        <>
          <motion.path
            d="M20 18 H56 V62 H20 Z M72 18 H108 V62 H72 Z M124 18 H160 V62 H124 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M28 48 H48 M80 48 H100 M132 48 H152 M28 54 H42 M80 54 H94 M132 54 H146"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M38 62 V72 H142 V62 M90 62 V80"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M20 80 H160 V98 H20 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M25 85 H118 V93 H25 Z"
            stroke={STROKE_CRIMSON}
            className={accentHoverClass}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
        </>
      );

    case 'creator-withdraw':
      return (
        <>
          <motion.path
            d="M34 26 V18 H146 V26"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M22 26 H154 V52 M154 72 V96 H22 V26"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M22 42 H154 M36 58 H74 M36 68 H64 M36 80 H92"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M114 52 H160 V72 H114 Z"
            stroke={STROKE_CRIMSON}
            className={accentHoverClass}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
          <motion.path
            d="M126 59 A3 3 0 1 0 126 65 A3 3 0 1 0 126 59"
            stroke={STROKE_CRIMSON}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
        </>
      );

    case 'brand-cpm':
      return (
        <>
          <motion.path
            d="M18 18 H78 V98 H18 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M28 50 C36 38 60 38 68 50 C60 62 36 62 28 50 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M48 44 A6 6 0 1 0 48 56 A6 6 0 1 0 48 44"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M30 74 H66 M36 84 H60"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M84 58 H98"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M104 72 C104 78 162 78 162 72 V88 C162 96 104 96 104 88 Z M104 56 C104 62 162 62 162 56 V72"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M162 56 V72 M104 56 V72"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M104 34 C104 24 162 24 162 34 C162 44 104 44 104 34 Z M104 34 V50 C104 58 162 58 162 50 V34"
            stroke={STROKE_CRIMSON}
            className={accentHoverClass}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
        </>
      );

    case 'brand-curation':
      return (
        <>
          <motion.path
            d="M18 18 H70 V98 H18 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M38 46 L54 55 L38 64 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M26 84 H62 M26 78 H48"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M82 62 H162 V98 H82 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M94 74 L104 84 M104 74 L94 84 M114 76 H150 M114 84 H138"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M82 18 H162 V54 H82 Z"
            stroke={STROKE_CRIMSON}
            className={accentHoverClass}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
          <motion.path
            d="M94 36 L100 42 L110 30 M118 33 H150 M118 41 H140"
            stroke={STROKE_CRIMSON}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
        </>
      );

    case 'brand-reach':
      return (
        <>
          <motion.path
            d="M68 58 H86 M86 29 H104 M86 58 H104 M86 87 H104 M86 29 V87"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M104 18 H162 V40 H104 Z M104 47 H162 V69 H104 Z M104 76 H162 V98 H104 Z"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M116 25 A4 4 0 1 0 116 33 A4 4 0 1 0 116 25 M126 27 H152 M126 33 H144"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M116 54 A4 4 0 1 0 116 62 A4 4 0 1 0 116 54 M126 56 H152 M126 62 H144"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M116 83 A4 4 0 1 0 116 91 A4 4 0 1 0 116 83 M126 85 H152 M126 91 H144"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M18 36 H68 V80 H18 Z"
            stroke={STROKE_CRIMSON}
            className={accentHoverClass}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
          <motion.path
            d="M38 50 L50 58 L38 66 Z"
            stroke={STROKE_CRIMSON}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
        </>
      );

    case 'brand-refund':
      return (
        <>
          <motion.path
            d="M28 40 V30 H106 V40"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M18 40 H116 V60 M116 78 V98 H18 V40"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={primaryTransition}
          />
          <motion.path
            d="M88 60 H122 V78 H88 Z M98 66 A3 3 0 1 0 98 72 A3 3 0 1 0 98 66"
            stroke={STROKE_WHITE}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M32 62 H68 M32 74 H56"
            stroke={STROKE_MUTED}
            initial={initialStroke}
            animate={animateStroke}
            transition={secondaryTransition}
          />
          <motion.path
            d="M148 74 V40 C148 24 136 18 120 18 H68 V34"
            stroke={STROKE_CRIMSON}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
          <motion.path
            d="M60 27 L68 35 L76 27"
            stroke={STROKE_CRIMSON}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
          <motion.path
            d="M134 74 H162 V98 H134 Z"
            stroke={STROKE_CRIMSON}
            className={accentHoverClass}
            initial={initialStroke}
            animate={animateStroke}
            transition={accentTransition}
          />
        </>
      );
  }
}

/**
 * Architectural thin-line SVG illustration for a single trust-strip pillar.
 * Draws its geometry cleanly as the section enters the viewport and spotlights one
 * Klipday crimson focal accent per illustration.
 *
 * @param props - Visual key, stagger delay, visibility and reduced-motion flags.
 * @returns The rendered SVG illustration.
 */
export function HomeTrustStripIllustration({
  visual,
  delaySeconds,
  isVisible,
  isReducedMotion,
  className = '',
}: HomeTrustStripIllustrationProps) {
  const svgClasses = `h-24 w-auto max-w-[168px] overflow-visible sm:h-[104px] ${className}`.trim();
  const paths = RenderIllustrationPaths(visual, delaySeconds, isVisible, isReducedMotion);

  return (
    <svg
      viewBox="0 0 180 112"
      fill="none"
      strokeWidth={1.3}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      className={svgClasses}
    >
      {paths}
    </svg>
  );
}
