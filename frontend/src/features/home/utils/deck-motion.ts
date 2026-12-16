import {
  HOW_IT_WORKS_DECK_MAX_DEPTH,
  HOW_IT_WORKS_DECK_PEEK_PX,
  HOW_IT_WORKS_DECK_SWING,
} from '../constants/home.constants';
import type { DeckCardMotion, DeckCardTarget, DeckCycleKeyframes } from '../types';

/**
 * Places a card in the browsing deck by its distance from the front card. Cards behind the
 * front one shrink and darken as they peek out above it. Darkening uses brightness rather than
 * opacity, so the cards never show through each other.
 *
 * @param depth - 0 for the front card, 1 and up for cards behind it.
 * @returns Where the card rests, how bright it is and its stacking order.
 */
export function ResolveDeckCardMotion(depth: number): DeckCardMotion {
  const visibleDepth = Math.min(depth, HOW_IT_WORKS_DECK_MAX_DEPTH);
  const restingMotion: DeckCardMotion = {
    x: 0,
    y: -visibleDepth * HOW_IT_WORKS_DECK_PEEK_PX,
    scale: 1 - visibleDepth * 0.06,
    rotate: 0,
    brightness: 1 - visibleDepth * 0.28,
    zIndex: 20 - visibleDepth,
  };
  return restingMotion;
}

/**
 * Turns a resting position into the Framer Motion target that moves a card there.
 *
 * @param motion - Where the card should rest.
 * @returns The animation target for that resting position.
 */
export function BuildDeckCardTarget(motion: DeckCardMotion): DeckCardTarget {
  const target: DeckCardTarget = {
    x: motion.x,
    y: motion.y,
    scale: motion.scale,
    rotate: motion.rotate,
    filter: `brightness(${motion.brightness})`,
    zIndex: motion.zIndex,
  };
  return target;
}

/**
 * Keyframes for the card the clipper just passed: it swings out to the left as if flicked,
 * then tucks back in at the back of the deck, so the stack never runs out of cards.
 *
 * @param backMotion - Where the card rests once it is at the back of the deck.
 * @returns Keyframes from the front, through the swing, to the back.
 */
export function BuildDeckCycleKeyframes(backMotion: DeckCardMotion): DeckCycleKeyframes {
  const swing = HOW_IT_WORKS_DECK_SWING;
  const keyframes: DeckCycleKeyframes = {
    x: [0, swing.x, backMotion.x],
    y: [0, swing.y, backMotion.y],
    scale: [1, swing.scale, backMotion.scale],
    rotate: [0, swing.rotate, backMotion.rotate],
    filter: ['brightness(1)', `brightness(${swing.brightness})`, `brightness(${backMotion.brightness})`],
    zIndex: backMotion.zIndex,
  };
  return keyframes;
}
