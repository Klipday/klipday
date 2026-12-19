import { CUT_STORY_CLIPS } from '../constants/home.constants';
import type { BenefitVisualProps } from '../types';
import { ClipFrame } from './ClipFrame';

/**
 * Brand reach visual: three clips cut from the same footage by different clippers, fanned out,
 * each with its own hook and crop.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered brand reach visual.
 */
export function BenefitBrandReachVisual({ className = '' }: BenefitVisualProps) {
  const [leftClip, centerClip, rightClip] = CUT_STORY_CLIPS;
  const wrapperClasses = `relative mx-auto flex h-full w-full max-w-[340px] items-start justify-center pt-1 ${className}`.trim();

  return (
    <div className={wrapperClasses}>
      <ClipFrame clip={leftClip} className="w-[34%] -rotate-6 translate-x-4 translate-y-4 opacity-80" />
      <ClipFrame clip={centerClip} isPlaying className="relative z-10 w-[38%]" />
      <ClipFrame clip={rightClip} className="w-[34%] rotate-6 -translate-x-4 translate-y-4 opacity-80" />
    </div>
  );
}
