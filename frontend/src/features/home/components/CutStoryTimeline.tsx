import type { CSSProperties } from 'react';
import {
  CUT_STORY_FOOTAGE_DURATION_SECONDS,
  CUT_STORY_FRAMES,
  CUT_STORY_RESTING_PROGRESS,
  CUT_STORY_RULER_LABELS,
  CUT_STORY_SEGMENTS,
  CUT_STORY_SOURCE_LABEL,
} from '../constants/home.constants';
import type { CutStoryTimelineProps } from '../types';
import { FormatTimecode } from '../utils';

/**
 * A video editor timeline for the brand's long footage: a ruler, a filmstrip of frames,
 * the four cuts clippers made, and a playhead. It only renders the parts; the parent section
 * drives the playhead, the cuts and the timecode from scroll through the `cut-*` classes.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered editor timeline.
 */
export function CutStoryTimeline({ className = '' }: CutStoryTimelineProps) {
  const restingSeconds = CUT_STORY_FOOTAGE_DURATION_SECONDS * CUT_STORY_RESTING_PROGRESS;
  const restingTimecode = FormatTimecode(restingSeconds);
  const totalTimecode = FormatTimecode(CUT_STORY_FOOTAGE_DURATION_SECONDS);
  const panelClasses = `overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-950/80 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-sm sm:p-5 ${className}`.trim();

  return (
    <div className={panelClasses}>
      <div className="flex items-center justify-between gap-4 text-xs">
        <span className="truncate text-zinc-400">{CUT_STORY_SOURCE_LABEL}</span>
        <span className="shrink-0 tabular-nums text-zinc-500">
          <span className="cut-timecode text-zinc-200">{restingTimecode}</span> / {totalTimecode}
        </span>
      </div>

      <div className="mt-5 flex justify-between text-[10px] tabular-nums text-zinc-600" aria-hidden="true">
        {CUT_STORY_RULER_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>

      <div className="relative mt-2">
        <div className="flex h-14 overflow-hidden rounded-xl bg-zinc-900 sm:h-16">
          {CUT_STORY_FRAMES.map((frame, index) => {
            const frameStyle: CSSProperties = { objectPosition: frame.position };
            const frameKey = `${frame.position}-${index}`;
            return (
              <img
                key={frameKey}
                src={frame.imageSrc}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full min-w-0 flex-1 border-r border-black/50 object-cover opacity-40 last:border-r-0"
                style={frameStyle}
              />
            );
          })}
        </div>

        {CUT_STORY_SEGMENTS.map((segment) => {
          const segmentStyle: CSSProperties = {
            left: `${segment.startPercent}%`,
            width: `${segment.widthPercent}%`,
          };
          return (
            <div
              key={segment.clipId}
              className="cut-segment absolute inset-y-0 origin-left rounded-lg border-2 border-[#F43F5E] bg-[#E11D48]/25 shadow-[0_0_28px_-6px_rgba(244,63,94,0.8)]"
              style={segmentStyle}
            />
          );
        })}

        <div className="cut-playhead pointer-events-none absolute -bottom-1 -top-3 left-0 w-full" aria-hidden="true">
          <span className="absolute -top-0.5 left-0 size-2.5 -translate-x-1/2 rounded-full bg-white" />
          <span className="absolute bottom-0 left-0 top-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_12px_rgba(255,255,255,0.6)]" />
        </div>
      </div>

      <div className="relative mt-2 h-4 text-[10px] tabular-nums text-zinc-500" aria-hidden="true">
        {CUT_STORY_SEGMENTS.map((segment, index) => {
          const labelStyle: CSSProperties = { left: `${segment.startPercent}%` };
          const clipNumber = index + 1;
          return (
            <span key={segment.clipId} className="cut-label absolute whitespace-nowrap" style={labelStyle}>
              Klip {clipNumber}
              <span className="hidden text-zinc-600 sm:inline"> {segment.timecode}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
