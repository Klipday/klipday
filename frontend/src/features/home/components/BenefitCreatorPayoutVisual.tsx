import { BENEFIT_PAYOUT_DESTINATIONS, LANDING_EXAMPLE_CAMPAIGN } from '../constants/home.constants';
import type { BenefitVisualProps } from '../types';
import { ComputeCpmReward, FormatRupiah } from '../utils';

/**
 * Creator payout visual: the balance ready to withdraw and the two kinds of destination,
 * both registered in the creator's own name.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered creator payout visual.
 */
export function BenefitCreatorPayoutVisual({ className = '' }: BenefitVisualProps) {
  const campaign = LANDING_EXAMPLE_CAMPAIGN;
  const balance = ComputeCpmReward(campaign.creatorVerifiedViews, campaign.cpm);
  const formattedBalance = FormatRupiah(balance);
  const panelClasses = `rounded-2xl border border-white/10 bg-zinc-900/60 p-4 ${className}`.trim();

  return (
    <div className={panelClasses}>
      <p className="text-[11px] text-zinc-500">Saldo siap ditarik</p>
      <p className="mt-1 text-2xl font-medium tracking-[-0.03em] text-white tabular-nums">{formattedBalance}</p>
      <ul className="mt-3 divide-y divide-white/[0.06] border-t border-white/[0.06]">
        {BENEFIT_PAYOUT_DESTINATIONS.map((destination) => (
          <li key={destination} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
            <span className="text-white">{destination}</span>
            <span className="text-[11px] text-zinc-500">Atas nama kamu</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
