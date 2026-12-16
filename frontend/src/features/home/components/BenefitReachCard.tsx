import { HOME_BENEFITS_CONTENT } from '../constants/home.constants';
import type { BenefitReachCardProps } from '../types';
import { BenefitBrandReachVisual } from './BenefitBrandReachVisual';
import { BenefitCreatorReachVisual } from './BenefitCreatorReachVisual';

/**
 * Benefit card about reach: for creators, that a new account still earns from views; for brands,
 * that one piece of footage turns into many styles of content.
 *
 * @param props - Active audience that decides the copy and the visual.
 * @returns The rendered reach card.
 */
export function BenefitReachCard({ activeAudience, className = '' }: BenefitReachCardProps) {
  const content = HOME_BENEFITS_CONTENT[activeAudience].reach;
  const isCreator = activeAudience === 'creator';
  const cardClasses = `relative isolate flex min-h-[340px] flex-col justify-end overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-950 ${className}`.trim();

  return (
    <article className={cardClasses}>
      {isCreator ? (
        <BenefitCreatorReachVisual className="-z-10" />
      ) : (
        <div className="absolute inset-x-0 top-0 -z-10 h-[70%]">
          <BenefitBrandReachVisual />
        </div>
      )}
      {isCreator ? null : (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-transparent"
          aria-hidden="true"
        />
      )}

      <div className="p-6 sm:p-8">
        <h3 className="text-lg font-medium tracking-[-0.02em] text-white">{content.title}</h3>
        <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-zinc-400">{content.description}</p>
      </div>
    </article>
  );
}
