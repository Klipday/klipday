import {
  CLIP_CAPTION_BUILD_MAX_SECONDS,
  CLIP_CAPTION_WORD_STEP_SECONDS,
} from '../constants/home.constants';
import type { CaptionWordItem } from '../types';

/**
 * Splits a burned-in caption into words, each with the delay it pops in at, the way auto
 * captions follow speech. Long captions get a shorter step so the last word still lands
 * before the loop's hidden window, which the `landing-caption-word` keyframes depend on.
 *
 * @param caption - The caption line of a clip.
 * @returns The caption's words in order with their pop-in delays in seconds.
 */
export function BuildCaptionWords(caption: string): CaptionWordItem[] {
  const words = caption.split(' ');
  const gapCount = Math.max(words.length - 1, 1);
  const fittedStep = CLIP_CAPTION_BUILD_MAX_SECONDS / gapCount;
  const stepSeconds = Math.min(CLIP_CAPTION_WORD_STEP_SECONDS, fittedStep);
  const captionWords = words.map((word, index) => {
    const delaySeconds = Math.round(index * stepSeconds * 1000) / 1000;
    const item: CaptionWordItem = { word, delaySeconds };
    return item;
  });
  return captionWords;
}
