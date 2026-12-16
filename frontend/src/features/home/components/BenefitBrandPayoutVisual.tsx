import type { CSSProperties } from 'react';
import { LANDING_EXAMPLE_CAMPAIGN } from '../constants/home.constants';
import type { BenefitVisualProps } from '../types';
import { ComputeCpmReward, ComputePercent, FormatRupiah } from '../utils';

/**
 * Brand payout visual: one bar split into the budget paid for verified views and the remainder
 * that goes back to the wallet when the campaign ends.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered brand budget split.
 */
export function BenefitBrandPayoutVisual({ className = '' }: BenefitVisualProps) {
  const campaign = LANDING_EXAMPLE_CAMPAIGN;
  const spentBudget = ComputeCpmReward(campaign.campaignVerifiedViews, campaign.cpm);
  const remainingBudget = campaign.budget - spentBudget;
  const spentPercent = ComputePercent(spentBudget, campaign.budget);
  const formattedSpent = FormatRupiah(spentBudget);
  const formattedRemaining = FormatRupiah(remainingBudget);
  const formattedBudget = FormatRupiah(campaign.budget);
  const spentStyle: CSSProperties = { width: `${spentPercent}%` };
  const panelClasses = `rounded-2xl border border-white/10 bg-zinc-900/60 p-4 ${className}`.trim();

  return (
    <div className={panelClasses}>
      <div className="flex items-center justify-between text-[11px] text-zinc-500">
        <span>Budget campaign</span>
        <span className="tabular-nums">{formattedBudget}</span>
      </div>
      <div className="mt-3 flex h-2 gap-1">
        <div className="h-full rounded-full bg-white/80" style={spentStyle} />
        <div className="h-full flex-1 rounded-full bg-white/15" />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <dt className="text-[11px] text-zinc-500">Anggaran Terpakai</dt>
          <dd className="mt-0.5 text-[15px] font-medium text-white tabular-nums">{formattedSpent}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-zinc-500">Balik ke dompet</dt>
          <dd className="mt-0.5 text-[15px] font-medium text-white tabular-nums">{formattedRemaining}</dd>
        </div>
      </dl>
    </div>
  );
}
