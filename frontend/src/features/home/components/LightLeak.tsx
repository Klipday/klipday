import { LANDING_IMAGES } from '../constants/home.constants';
import type { LightLeakProps } from '../types';

/**
 * The page's single light source: a rendered film light leak that drifts slowly behind a section.
 * Position and size come from the caller so each section can aim the light differently.
 *
 * @param props - Placement classes for the light layer.
 * @returns The decorative light-leak layer.
 */
export function LightLeak({ className = '' }: LightLeakProps) {
  const containerClasses = `light-leak-mask pointer-events-none absolute overflow-hidden ${className}`.trim();

  return (
    <div className={containerClasses} aria-hidden="true">
      <img
        src={LANDING_IMAGES.lightLeak}
        alt=""
        decoding="async"
        className="animate-light-drift h-full w-full object-cover mix-blend-screen"
      />
    </div>
  );
}
