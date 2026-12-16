import { HOME_BENEFITS_CONTENT } from '../constants/home.constants';
import type { BenefitPayoutCardProps } from '../types';
import { BenefitBrandPayoutVisual } from './BenefitBrandPayoutVisual';
import { BenefitCreatorPayoutVisual } from './BenefitCreatorPayoutVisual';

/**
 * Benefit card about money out: the withdrawal minimum for creators, and the unused budget
 * returning to the wallet for brands.
 *
 * @param props - Active audience that decides the copy and the visual.
 * @returns The rendered payout card.
 */
export function BenefitPayoutCard({ activeAudience, className = '' }: BenefitPayoutCardProps) {
  const content = HOME_BENEFITS_CONTENT[activeAudience].payout;
  const isCreator = activeAudience === 'creator';
  const cardClasses = `flex flex-col justify-between gap-8 rounded-3xl border border-white/[0.08] bg-zinc-950 p-6 sm:p-8 ${className}`.trim();

  return (
    <article className={cardClasses}>
      <div>
        <h3 className="text-lg font-medium tracking-[-0.02em] text-white">{content.title}</h3>
        <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-zinc-400">{content.description}</p>
      </div>
      {isCreator ? <BenefitCreatorPayoutVisual /> : <BenefitBrandPayoutVisual />}
    </article>
  );
}
