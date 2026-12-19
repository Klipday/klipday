import { BENEFIT_REACH_EXAMPLE, LANDING_FLOATING_CARD_CLASS } from '../constants/home.constants';
import type { BenefitVisualProps } from '../types';
import { FormatCompactViews } from '../utils';

/**
 * Creator reach visual: a new creator setting up her first recording, with followers and the
 * views of her first clip side by side to show that only views are counted.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered creator reach visual.
 */
export function BenefitCreatorReachVisual({ className = '' }: BenefitVisualProps) {
  const example = BENEFIT_REACH_EXAMPLE;
  const formattedViews = FormatCompactViews(example.views);
  const wrapperClasses = `absolute inset-0 ${className}`.trim();

  return (
    <div className={wrapperClasses}>
      <img
        src={example.imageSrc}
        alt={example.imageAlt}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover object-[72%_40%] opacity-85"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/80 to-transparent"
        aria-hidden="true"
      />
      <div
        className="absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-[#09090b]/80 to-transparent"
        aria-hidden="true"
      />

      <div className={`absolute left-5 top-5 w-[256px] sm:left-6 sm:top-6 ${LANDING_FLOATING_CARD_CLASS}`}>
        <p className="text-[13px] font-medium text-white">{example.handle}</p>
        <p className="text-[11px] text-zinc-500">Contoh akun baru</p>
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-3">
          <div>
            <p className="text-[11px] text-zinc-500">Followers</p>
            <p className="text-base font-medium text-white tabular-nums">0</p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500">Klip pertama</p>
            <p className="truncate text-base font-medium text-white tabular-nums">{formattedViews}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
