import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircleIcon } from '@solar-icons/react/linear';
import { RenderPlatformLogo } from '@/features/submission/components/SocialPlatformIcons';
import type { HowItWorksCampaignCardProps } from '../types';
import { ComputeCpmReward, ComputePercent, FormatRupiah } from '../utils';

/**
 * One campaign as a clipper sees it in the marketplace, mirroring the real campaign card:
 * cover from the brand's footage, brand, title, rate per 1.000 views, platform, category,
 * remaining budget, and the join action, which turns into a joined state once pressed.
 *
 * @param props - The campaign and where its join action is in the demo.
 * @returns The rendered campaign card.
 */
export function HowItWorksCampaignCard({ campaign, isPressing, isJoined }: HowItWorksCampaignCardProps) {
  const spentBudget = ComputeCpmReward(campaign.verifiedViews, campaign.cpm);
  const remainingPercent = ComputePercent(campaign.budget - spentBudget, campaign.budget);
  const formattedRate = FormatRupiah(campaign.cpm);
  const platformLogo = RenderPlatformLogo('TIKTOK', 'size-3.5');
  const coverStyle: CSSProperties = { objectPosition: campaign.imagePosition };
  const remainingBarStyle: CSSProperties = { width: `${remainingPercent}%` };
  const buttonScale = isPressing ? 0.95 : 1;

  return (
    <article className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_30px_80px_-20px_rgba(0,0,0,0.95)]">
      <div className="relative aspect-[16/9] overflow-hidden bg-zinc-950">
        <img
          src={campaign.imageSrc}
          alt=""
          loading="lazy"
          decoding="async"
          className="animate-footage h-full w-full object-cover"
          style={coverStyle}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/30"
          aria-hidden="true"
        />
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-[9px] font-semibold text-zinc-900">
            {campaign.brandInitials}
          </span>
          <span className="truncate text-xs font-medium text-white">{campaign.brandName}</span>
        </div>
      </div>

      <div className="space-y-3.5 p-4">
        <div>
          <p className="truncate text-sm font-medium text-white">{campaign.title}</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-3">
            <p className="tabular-nums">
              <span className="text-xl font-medium tracking-tight text-white">{formattedRate}</span>
              <span className="ml-1 text-[11px] text-zinc-500">per 1.000 views</span>
            </p>
            <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-zinc-400">
              {platformLogo}
              {campaign.category}
            </span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-zinc-500">Budget Tersisa</span>
            <span className="text-zinc-300 tabular-nums">{remainingPercent}%</span>
          </div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#E11D48]" style={remainingBarStyle} />
          </div>
        </div>

        <motion.div
          className="relative h-9 overflow-hidden rounded-xl"
          animate={{ scale: buttonScale }}
          transition={{ type: 'spring', stiffness: 500, damping: 28 }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {isJoined ? (
              <motion.span
                key="joined"
                className="absolute inset-0 flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] text-xs font-medium text-zinc-100"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <CheckCircleIcon className="size-4" aria-hidden="true" />
                Kamu udah gabung
              </motion.span>
            ) : (
              <motion.span
                key="join"
                className="absolute inset-0 grid place-items-center rounded-xl bg-white text-xs font-medium text-zinc-950"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                Gabung Campaign
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </article>
  );
}
