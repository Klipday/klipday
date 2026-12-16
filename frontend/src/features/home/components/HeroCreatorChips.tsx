import { LANDING_EXAMPLE_CAMPAIGN, LANDING_FLOATING_CARD_CLASS } from '../constants/home.constants';
import type { HeroAudienceChipsProps } from '../types';
import { ComputeCpmReward, ComputePercent, FormatFullViews, FormatRupiah } from '../utils';

/**
 * The two product cards a clipper sees around the hero clips: the campaign they joined
 * (rate and remaining budget) and what their clip has earned so far. Every figure is
 * derived from the example campaign with the platform's CPM formula.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered creator hero cards.
 */
export function HeroCreatorChips({ className = '' }: HeroAudienceChipsProps) {
  const campaign = LANDING_EXAMPLE_CAMPAIGN;
  const spentBudget = ComputeCpmReward(campaign.campaignVerifiedViews, campaign.cpm);
  const remainingBudget = campaign.budget - spentBudget;
  const remainingPercent = ComputePercent(remainingBudget, campaign.budget);
  const creatorReward = ComputeCpmReward(campaign.creatorVerifiedViews, campaign.cpm);
  const formattedCpm = FormatRupiah(campaign.cpm);
  const formattedReward = FormatRupiah(creatorReward);
  const formattedViews = FormatFullViews(campaign.creatorVerifiedViews);
  const remainingBarStyle = { width: `${remainingPercent}%` };

  return (
    <div className={className}>
      <div
        className={`hero-chip animate-float absolute -left-1 bottom-[4%] w-[60%] [--float-delay:-1.5s] [--float-duration:5s] max-w-[248px] sm:-left-8 ${LANDING_FLOATING_CARD_CLASS}`}
      >
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-zinc-100 text-[11px] font-semibold text-zinc-900">
            {campaign.brandInitials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-white">{campaign.brandName}</p>
            <p className="truncate text-[11px] text-zinc-500">{campaign.title}</p>
          </div>
        </div>
        <p className="mt-3 flex items-baseline gap-1">
          <span className="text-lg font-medium tracking-tight text-white tabular-nums sm:text-xl">
            {formattedCpm}
          </span>
          <span className="text-[11px] text-zinc-500">per 1.000 views</span>
        </p>
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-500">Budget Tersisa</span>
            <span className="tabular-nums text-zinc-300">{remainingPercent}%</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-white/80" style={remainingBarStyle} />
          </div>
        </div>
      </div>

      <div
        className={`hero-chip animate-float absolute -right-1 top-[5%] w-[54%] [--float-delay:-3.6s] [--float-duration:5.5s] max-w-[224px] sm:-right-8 ${LANDING_FLOATING_CARD_CLASS}`}
      >
        <p className="text-[11px] text-zinc-500">Views terverifikasi</p>
        <p className="mt-0.5 text-[15px] font-medium text-white tabular-nums">{formattedViews}</p>
        <div className="mt-3 border-t border-white/[0.06] pt-3">
          <p className="text-[11px] text-zinc-500">Estimasi reward</p>
          <p className="mt-0.5 text-xl font-medium tracking-tight text-white tabular-nums sm:text-2xl">
            {formattedReward}
          </p>
          <p className="mt-1.5 text-[11px] text-zinc-500">Views diperbarui tiap 00.00 WIB</p>
        </div>
      </div>
    </div>
  );
}
