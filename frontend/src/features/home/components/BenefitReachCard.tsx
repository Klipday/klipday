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

  if (!isCreator) {
    const brandCardClasses = `relative isolate flex flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-950 ${className}`.trim();

    return (
      <article className={brandCardClasses}>
        <div className="relative h-[220px] w-full overflow-hidden px-6 pt-5 sm:h-[236px] sm:px-8">
          <BenefitBrandReachVisual />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-transparent"
            aria-hidden="true"
          />
        </div>

        <div className="relative bg-zinc-950 px-6 pb-6 pt-4 sm:px-8 sm:pb-8">
          <h3 className="text-lg font-medium tracking-[-0.02em] text-white">{content.title}</h3>
          <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-zinc-400">{content.description}</p>
        </div>
      </article>
    );
  }

  const creatorCardClasses = `relative isolate flex min-h-[368px] flex-col justify-end overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-950 ${className}`.trim();

  return (
    <article className={creatorCardClasses}>
      <BenefitCreatorReachVisual className="-z-10" />

      <div className="p-6 sm:p-8">
        <h3 className="text-lg font-medium tracking-[-0.02em] text-white">{content.title}</h3>
        <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-zinc-300">{content.description}</p>
      </div>
    </article>
  );
}
