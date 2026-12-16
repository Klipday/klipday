import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import type { ClipThumbnailProps } from '../types';

/**
 * A small still of a clip for lists, cropped and zoomed exactly like the clip's own frame so the
 * same clip looks the same everywhere on the page. It is decorative: the row next to it names the clip.
 *
 * @param props - The clip, and the size classes for the thumbnail.
 * @returns The rendered thumbnail.
 */
export function ClipThumbnail({ clip, className = '' }: ClipThumbnailProps) {
  const [, originY = '50%'] = clip.imagePosition.split(' ');
  const thumbnailStyle: CSSProperties = {
    objectPosition: clip.imagePosition,
    transform: `scale(${clip.imageScale})`,
    transformOrigin: `50% ${originY}`,
  };
  const wrapperClasses = cn('shrink-0 overflow-hidden rounded-md bg-zinc-950', className);

  return (
    <div className={wrapperClasses}>
      <img
        src={clip.imageSrc}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
        style={thumbnailStyle}
      />
    </div>
  );
}
