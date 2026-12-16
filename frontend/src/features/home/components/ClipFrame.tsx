import { Fragment, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import type { ClipFrameProps } from '../types';
import { BuildCaptionWords, FormatCompactViews } from '../utils';

/**
 * A vertical short-form clip in a thin device bezel: footage, burned-in caption,
 * clipper handle, view count and a crimson playhead bar.
 * The footage is reframed from a local photo with `imagePosition` and `imageScale`,
 * which is exactly how clippers reframe one long recording into many vertical cuts.
 * A playing clip loops like live footage: the camera drifts as if handheld, the caption
 * builds word by word, the playhead runs and light sweeps across the glass.
 *
 * @param props - The clip to show, whether it plays, where its loop starts, and loading priority.
 * @returns The rendered clip frame.
 */
export function ClipFrame({
  clip,
  isPlaying = false,
  isPriority = false,
  playbackOffsetSeconds = 0,
  className = '',
}: ClipFrameProps) {
  const viewsLabel = FormatCompactViews(clip.views);
  const captionWords = BuildCaptionWords(clip.caption);
  // object-position already centres the subject horizontally, so the zoom pivots on the frame's
  // centre line; pivoting on the crop point would push a subject near the edge out of frame.
  const [, originY = '50%'] = clip.imagePosition.split(' ');
  const reframeStyle: CSSProperties = {
    transform: `scale(${clip.imageScale})`,
    transformOrigin: `50% ${originY}`,
  };
  const footageStyle: CSSProperties = { objectPosition: clip.imagePosition };
  // A negative delay starts every looping part of the clip part way through its cycle.
  const playbackStyle = { '--clip-offset': `${-playbackOffsetSeconds}s` } as CSSProperties;
  const footageMotionClass = isPlaying ? 'animate-footage' : '';
  const captionMotionClass = isPlaying ? 'animate-caption-line' : '';
  const wordMotionClass = isPlaying ? 'animate-caption-word' : '';
  // The static 42% scale is only for a still clip: kept on a playing one, it would cap the animated bar at 42%.
  const playheadClass = isPlaying ? 'animate-playhead' : 'scale-x-[0.42]';
  // cn() lets callers override positioning (for example absolute instead of relative) without class conflicts.
  const frameClasses = cn(
    '@container relative aspect-[9/16] rounded-[28px] border border-white/10 bg-zinc-900 p-[5px] shadow-[0_30px_80px_-24px_rgba(0,0,0,0.95)]',
    className
  );

  return (
    <figure className={frameClasses} style={playbackStyle}>
      <div className="relative h-full w-full overflow-hidden rounded-[23px] bg-zinc-950">
        <div className="absolute inset-0" style={reframeStyle}>
          <img
            src={clip.imageSrc}
            alt={clip.imageAlt}
            loading={isPriority ? 'eager' : 'lazy'}
            decoding="async"
            className={cn('h-full w-full object-cover', footageMotionClass)}
            style={footageStyle}
          />
        </div>

        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-black/45 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
          aria-hidden="true"
        />

        <p
          className={cn(
            'clip-caption absolute inset-x-[9%] top-[57%] text-center text-[clamp(9px,6.4cqw,15px)] font-bold leading-snug text-white',
            captionMotionClass
          )}
        >
          {captionWords.map((captionWord, index) => {
            const wordStyle = { '--word-delay': `${captionWord.delaySeconds}s` } as CSSProperties;
            const wordKey = `${captionWord.word}-${index}`;
            return (
              <Fragment key={wordKey}>
                <span className={cn('inline-block', wordMotionClass)} style={wordStyle}>
                  {captionWord.word}
                </span>{' '}
              </Fragment>
            );
          })}
        </p>

        <figcaption className="absolute inset-x-[7%] bottom-[5%] space-y-[6cqw]">
          <div className="flex items-center justify-between gap-2 text-[clamp(8px,4.6cqw,12px)]">
            <span className="truncate font-semibold text-white">{clip.handle}</span>
            <span className="shrink-0 tabular-nums text-white/75">{viewsLabel}</span>
          </div>
          <div className="h-[2px] overflow-hidden rounded-full bg-white/20">
            <div className={cn('h-full w-full origin-left rounded-full bg-[#F43F5E]', playheadClass)} />
          </div>
        </figcaption>

        {isPlaying ? (
          <div className="clip-sheen animate-sheen pointer-events-none absolute inset-0" aria-hidden="true" />
        ) : null}
      </div>
    </figure>
  );
}
