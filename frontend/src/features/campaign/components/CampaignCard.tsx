import { useState } from 'react';
import { GalleryOffIcon, UsersGroupRoundedIcon } from '@solar-icons/react/linear';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { RenderPlatformLogo } from '@/features/submission/components/SocialPlatformIcons';
import { CAMPAIGN_PLATFORM_LABELS, type CampaignPlatformOption } from '../schemas';
import type { CampaignCardProps } from '../types';
import {
  FormatJoinedCount,
  GetCampaignCategoryBadgeLabel,
  GetCampaignTypeBadgeLabel,
  GetContentFormatLabel,
  ResolveCampaignCapacity,
  ResolveCampaignRewardRate,
} from '../utils';

/**
 * Modern, high-performance campaign card component.
 * Displays campaign thumbnail, status badges, brand summary, title, reward rate (per views or per video),
 * platform icon, format and category tags, joined creator count, and remaining budget or slot bar.
 * Designed with a refined dark aesthetic adhering to anti-AI-slop design principles.
 * Uses official shadcn/ui Card and CardContent primitives.
 *
 * @param props - Component properties containing the campaign item and optional interaction callbacks.
 * @returns The rendered campaign card element.
 */
export function CampaignCard({ campaign, onClick, className }: CampaignCardProps) {
  const [imageError, setImageError] = useState(false);

  const title = campaign.title?.trim() || 'Kampanye Tanpa Judul';
  const rewardRate = ResolveCampaignRewardRate(campaign);
  const joinedCountDisplay = FormatJoinedCount(campaign._count?.submissions ?? 0);
  const capacity = ResolveCampaignCapacity(campaign);
  const formatLabel = GetContentFormatLabel(campaign.contentFormat);
  const categoryBadge = GetCampaignCategoryBadgeLabel(campaign.campaignCategory);
  const typeBadge = GetCampaignTypeBadgeLabel(campaign.campaignType);

  const brandName = campaign.brand?.companyName || 'Brand';
  const brandInitial = brandName.charAt(0).toUpperCase();

  const HandleCardClick = () => {
    onClick?.(campaign);
  };

  return (
    <Card
      onClick={HandleCardClick}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border border-border/50 bg-card p-0 py-0 gap-0 text-card-foreground shadow-xs transition-all duration-300 ease-out hover:-translate-y-1.5 hover:scale-[1.02] hover:border-primary/50 hover:shadow-2xl hover:shadow-primary/5 hover:z-10 will-change-transform',
        onClick && 'cursor-pointer',
        className
      )}>
      {/* Thumbnail Area with Aspect Ratio and Frosted Glass Badges */}
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden isolate rounded-t-2xl bg-muted/40 [contain:paint]">
        {campaign.thumbnailUrl && !imageError ? (
          <img
            src={campaign.thumbnailUrl}
            alt={title}
            onError={() => setImageError(true)}
            className="block h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 will-change-transform"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted/60 text-muted-foreground">
            <GalleryOffIcon className="size-8 opacity-40" />
          </div>
        )}

        {/* Ambient Dark Gradient for Legibility */}
        <div className="pointer-events-none absolute inset-x-0 -bottom-1 top-0 bg-gradient-to-t from-black/90 via-black/25 to-black/40" />

        {/* Bottom Overlay Row: Brand Identity */}
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 z-10">
          <div className="flex items-center gap-1.5 min-w-0">
            <Avatar className="size-5 shrink-0 border border-white/20 bg-muted">
              {campaign.brand?.logoUrl ? (
                <AvatarImage
                  src={campaign.brand.logoUrl}
                  alt={brandName}
                  className="object-cover"
                />
              ) : null}
              <AvatarFallback className="bg-muted text-[10px] font-semibold text-muted-foreground uppercase">
                {brandInitial}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-white/95 truncate drop-shadow-xs">{brandName}</span>
          </div>
        </div>
      </div>

      {/* Card Body */}
      <CardContent className="relative z-10 -mt-px flex flex-1 flex-col justify-between p-4 space-y-3.5 bg-card">
        <div className="space-y-2">
          {/* Title */}
          <h3 className="line-clamp-2 text-sm sm:text-base font-semibold text-foreground tracking-tight leading-snug">
            {title}
          </h3>

          {/* Reward Rate Display */}
          <div className="flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-bold tracking-tight text-foreground tabular-nums">{rewardRate.amount}</span>
            <span className="text-xs font-normal text-muted-foreground">{rewardRate.unit}</span>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          {/* Metadata Row: Platform Icons + Type + Category + Joined Creators */}
          <div className="flex items-center gap-x-3 gap-y-1 text-xs text-muted-foreground flex-wrap">
            <div className="flex items-center gap-1.5">
              {(campaign.platforms?.length ? campaign.platforms : ['TIKTOK']).map((platformKey) => {
                const label = CAMPAIGN_PLATFORM_LABELS[platformKey as CampaignPlatformOption] ?? platformKey;
                return (
                  <span key={platformKey} title={label} className="inline-flex items-center text-foreground/80">
                    {RenderPlatformLogo(platformKey, 'size-3.5')}
                  </span>
                );
              })}
            </div>

            <span>{formatLabel}</span>
            <span>{typeBadge}</span>
            <span>{categoryBadge}</span>

            <div
              className="inline-flex items-center gap-1 ml-auto tabular-nums"
              title={`${joinedCountDisplay} creator telah bergabung`}>
              <UsersGroupRoundedIcon className="size-3.5 text-muted-foreground" />
              <span>{joinedCountDisplay}</span>
            </div>
          </div>

          {/* Remaining Budget or Slot Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium">{capacity.label}</span>
              <span className="font-bold text-foreground tabular-nums">{capacity.valueLabel}</span>
            </div>

            <div className="h-1.5 w-full rounded-full bg-muted/70 overflow-hidden">
              <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${capacity.percent}%` }} />
            </div>
          </div>

          {/* Action Button: Always accessible without hover-only pointer interception */}
          <div className="pt-1">
            <Button
              type="button"
              size="default"
              className="w-full bg-primary text-primary-foreground font-semibold shadow-xs hover:bg-primary/90 rounded-xl h-9 text-xs sm:text-sm cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                HandleCardClick();
              }}>
              {campaign.campaignStatus === 'AWAITING_PAYMENT' ? 'Bayar Sekarang' : 'Lihat Detail'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
