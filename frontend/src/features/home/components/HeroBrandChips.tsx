import {
  HERO_CLIPS,
  LANDING_EXAMPLE_CAMPAIGN,
  LANDING_FLOATING_CARD_CLASS,
} from '../constants/home.constants';
import type { HeroAudienceChipsProps } from '../types';
import { ComputeCpmReward, ComputePercent, FormatFullViews, FormatRupiah } from '../utils';

/**
 * The two product cards a brand sees around the hero clips: a clip waiting in the review
 * queue, and how much of the campaign budget verified views have used so far.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered brand hero cards.
 */
export function HeroBrandChips({ className = '' }: HeroAudienceChipsProps) {
  const campaign = LANDING_EXAMPLE_CAMPAIGN;
  const reviewClip = HERO_CLIPS[1];
  const spentBudget = ComputeCpmReward(campaign.campaignVerifiedViews, campaign.cpm);
  const spentPercent = ComputePercent(spentBudget, campaign.budget);
  const formattedSpent = FormatRupiah(spentBudget);
  const formattedBudget = FormatRupiah(campaign.budget);
  const formattedViews = FormatFullViews(campaign.campaignVerifiedViews);
  const pendingLabel = `${campaign.pendingReviewCount} menunggu review`;
  const spentBarStyle = { width: `${spentPercent}%` };

  return (
    <div className={className}>
      <div
        className={`hero-chip animate-float absolute -left-1 bottom-[4%] w-[62%] [--float-delay:-1.5s] [--float-duration:5s] max-w-[256px] sm:-left-8 ${LANDING_FLOATING_CARD_CLASS}`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-medium text-white">Klip masuk</p>
          <span className="text-[11px] font-medium text-amber-500">{pendingLabel}</span>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <img
            src={reviewClip.imageSrc}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-14 w-10 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-[13px] text-white">{reviewClip.handle}</p>
            <p className="truncate text-[11px] text-zinc-500">{reviewClip.caption}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <span className="grid h-7 place-items-center rounded-full bg-white text-[11px] font-medium text-zinc-950">
            Setujui
          </span>
          <span className="grid h-7 place-items-center rounded-full border border-white/[0.12] text-[11px] font-medium text-zinc-300">
            Minta Revisi
          </span>
        </div>
      </div>

      <div
        className={`hero-chip animate-float absolute -right-1 top-[5%] w-[56%] [--float-delay:-3.6s] [--float-duration:5.5s] max-w-[232px] sm:-right-8 ${LANDING_FLOATING_CARD_CLASS}`}
      >
        <p className="text-[11px] text-zinc-500">Anggaran Terpakai</p>
        <p className="mt-0.5 text-xl font-medium tracking-tight text-white tabular-nums sm:text-2xl">
          {formattedSpent}
        </p>
        <p className="text-[11px] text-zinc-500">dari {formattedBudget}</p>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-white/80" style={spentBarStyle} />
        </div>
        <p className="mt-3 text-[11px] text-zinc-400 tabular-nums">{formattedViews} terverifikasi</p>
      </div>
    </div>
  );
}
