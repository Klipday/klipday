import { useState, useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CAMPAIGN_EXAMPLE_CPM, HOME_BENEFITS_CONTENT } from '../constants/home.constants';
import type { HomeBenefitsProps } from '../types';
import { FormatCompactViews, FormatFullViews, FormatRupiah } from '../utils';
import { BrandContentMultiplierVisual } from './BrandContentMultiplierVisual';
import { BrandEscrowRefundVisual } from './BrandEscrowRefundVisual';
import { CreatorInstantPayoutVisual } from './CreatorInstantPayoutVisual';
import { SectionBadge } from './SectionBadge';

gsap.registerPlugin(ScrollTrigger);

/**
 * Modern interactive Bento grid showcasing key clipper and brand benefits.
 * Each card follows the clean Micro-UI visual stage anatomy matching the "Cara Kerja" section:
 * top visual stages for the two 1-column cards, and a 2-column split with right visual stage
 * for the full-width bottom card.
 *
 * @param props - Component properties including activeAudience and optional className.
 * @returns The rendered Benefits section.
 */
export function HomeBenefits({ activeAudience, className = '' }: HomeBenefitsProps) {
  const containerRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const headerTitleRef = useRef<HTMLHeadingElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const isCreator = activeAudience === 'creator';
  const benefits = HOME_BENEFITS_CONTENT[activeAudience];

  // Interactive Calculator State
  const [sliderViews, setSliderViews] = useState<number>(50000);
  const [brandBudget, setBrandBudget] = useState<number>(2000000);

  // Live Calculated Values
  const creatorEstimatedCuan = Math.floor(sliderViews / 1000) * CAMPAIGN_EXAMPLE_CPM;
  const brandEstimatedViews = Math.floor((brandBudget * 1000) / CAMPAIGN_EXAMPLE_CPM);

  // Formatted display values
  const formattedCreatorCuan = FormatRupiah(creatorEstimatedCuan);
  const formattedSliderViews = FormatFullViews(sliderViews);
  const formattedBrandViews = FormatCompactViews(brandEstimatedViews);
  const formattedBrandBudget = FormatRupiah(brandBudget);
  const formattedCpmRupiah = FormatRupiah(CAMPAIGN_EXAMPLE_CPM);
  const formattedCpmRate = `${formattedCpmRupiah}/1.000 views`;

  // Range track fill percentages for rose-500 track progress
  const creatorSliderPercent = ((sliderViews - 10000) / (500000 - 10000)) * 100;
  const brandSliderPercent = ((brandBudget - 500000) / (10000000 - 500000)) * 100;

  // GSAP ScrollTrigger Entrance for Header
  useGSAP(
    () => {
      const matchMediaInstance = gsap.matchMedia();

      matchMediaInstance.add('(prefers-reduced-motion: no-preference)', () => {
        if (headerRef.current) {
          gsap.from(headerRef.current, {
            scrollTrigger: {
              trigger: containerRef.current,
              start: 'top 80%',
              toggleActions: 'play none none none',
            },
            y: 25,
            autoAlpha: 0,
            duration: 0.7,
            ease: 'power3.out',
          });
        }
      });

      return () => {
        matchMediaInstance.revert();
      };
    },
    { scope: containerRef }
  );

  const sectionClasses = `w-full max-w-5xl px-4 sm:px-6 py-16 sm:py-24 scroll-mt-20 ${className}`.trim();
  const cardSurfaceStyle =
    'rounded-3xl bg-zinc-900/50 border border-white/[0.06] overflow-hidden group transition-all duration-300 hover:border-white/15 hover:bg-zinc-900/70';

  return (
    <section ref={containerRef} id="benefit" className={sectionClasses}>
      {/* Section Header */}
      <div ref={headerRef} className="mb-12 sm:mb-16 text-center">
        <SectionBadge className="mb-4">
          {benefits.sectionPill}
        </SectionBadge>
        <h2
          ref={headerTitleRef}
          className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white"
        >
          {benefits.title}
        </h2>
      </div>

      {/* Modern Bento Grid with Framer Motion transition */}
      <motion.div
        key={activeAudience}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        ref={gridRef}
        className="grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        {/* Card 1 (Top-Left): Interactive CPM / Budget Calculator */}
        <div
          className={`opacity-100 md:col-span-1 flex flex-col justify-between text-left ${cardSurfaceStyle}`}
        >
          {/* Top Visual Stage */}
          <div className="h-60 m-2 rounded-2xl bg-zinc-950/70 border border-white/[0.04] relative overflow-hidden flex items-center justify-center p-3 sm:p-4">
            {isCreator ? (
              <div className="w-full max-w-[300px] p-3.5 sm:p-4 rounded-2xl bg-zinc-900/90 border border-white/10 space-y-4 shadow-2xl">
                {/* Top Row */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-400 whitespace-nowrap">
                    Estimasi Komisi
                  </span>
                  <span className="text-[11px] font-medium text-emerald-400 whitespace-nowrap tabular-nums">
                    {formattedCpmRate}
                  </span>
                </div>

                {/* Center Display */}
                <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight tabular-nums whitespace-nowrap">
                  {formattedCreatorCuan}
                </div>

                {/* Bottom Slider Control */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-400 whitespace-nowrap">
                      Target views
                    </span>
                    <span className="text-xs font-semibold text-zinc-200 tabular-nums whitespace-nowrap">
                      {formattedSliderViews}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10000}
                    max={500000}
                    step={10000}
                    value={sliderViews}
                    onChange={(event) => {
                      const nextValue = Number(event.target.value);
                      setSliderViews(nextValue);
                    }}
                    style={{
                      background: `linear-gradient(to right, #f43f5e ${creatorSliderPercent}%, #27272a ${creatorSliderPercent}%)`,
                    }}
                    className="w-full h-1.5 rounded-lg appearance-none bg-zinc-800 accent-rose-500 cursor-pointer"
                    aria-label="Target views"
                  />
                </div>
              </div>
            ) : (
              <div className="w-full max-w-[300px] p-3.5 sm:p-4 rounded-2xl bg-zinc-900/90 border border-white/10 space-y-4 shadow-2xl">
                {/* Top Row */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-400 whitespace-nowrap">
                    Perkiraan views
                  </span>
                  <span className="text-[11px] font-medium text-emerald-400 whitespace-nowrap tabular-nums">
                    {formattedCpmRate}
                  </span>
                </div>

                {/* Center Display */}
                <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight tabular-nums whitespace-nowrap">
                  {formattedBrandViews}
                </div>

                {/* Bottom Slider Control */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-400 whitespace-nowrap">
                      Budget campaign
                    </span>
                    <span className="text-xs font-semibold text-zinc-200 tabular-nums whitespace-nowrap">
                      {formattedBrandBudget}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={500000}
                    max={10000000}
                    step={500000}
                    value={brandBudget}
                    onChange={(event) => {
                      const nextValue = Number(event.target.value);
                      setBrandBudget(nextValue);
                    }}
                    style={{
                      background: `linear-gradient(to right, #f43f5e ${brandSliderPercent}%, #27272a ${brandSliderPercent}%)`,
                    }}
                    className="w-full h-1.5 rounded-lg appearance-none bg-zinc-800 accent-rose-500 cursor-pointer"
                    aria-label="Alokasi Budget"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Bottom Text */}
          <div className="p-6 pt-3">
            <h3 className="mb-2 font-heading text-lg font-bold text-white transition-colors group-hover:text-rose-100">
              {benefits.cpmCard.title}
            </h3>
            <p className="font-normal text-xs sm:text-sm leading-relaxed text-zinc-400">
              {benefits.cpmCard.description}
            </p>
          </div>
        </div>

        {/* Card 2 (Top-Right): FYP Retention Curve (Creator) / 1-to-Many Multiplier (Brand) */}
        <div
          className={`opacity-100 md:col-span-1 flex flex-col justify-between text-left ${cardSurfaceStyle}`}
        >
          {/* Top Visual Stage */}
          <div className="h-60 m-2 rounded-2xl bg-zinc-950/70 border border-white/[0.04] relative overflow-hidden flex items-center justify-center p-3 sm:p-4">
            {isCreator ? (
              <div className="w-full max-w-[300px] p-3 sm:p-3.5 rounded-2xl bg-zinc-900/90 border border-white/10 space-y-2.5 shadow-2xl select-none">
                {/* Top Row: New Account Profile Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                      CB
                    </div>
                    <div className="flex flex-col text-left leading-tight min-w-0">
                      <span className="text-xs font-semibold text-white whitespace-nowrap">
                        @clipper_baru
                      </span>
                      <span className="text-[10px] text-zinc-400 whitespace-nowrap tabular-nums">
                        0 followers
                      </span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-rose-400 whitespace-nowrap shrink-0">
                    Tembus FYP
                  </span>
                </div>

                {/* Middle Visual: Animated SVG FYP Retention & View Curve */}
                <div className="h-20 w-full rounded-xl bg-zinc-950/80 border border-white/[0.05] p-2.5 relative overflow-hidden flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] text-zinc-400 whitespace-nowrap">
                      Hook 3 Detik Pertama
                    </span>
                    <span className="text-[9px] font-medium text-emerald-400 tabular-nums whitespace-nowrap">
                      Watch Time 84%
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 240 44"
                    className="w-full h-11 overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="fypRetentionAreaGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
                      </linearGradient>
                    </defs>

                    {/* Area Gradient Fill */}
                    <path
                      d="M 2 38 Q 55 36, 95 28 T 170 13 T 234 5 L 234 44 L 2 44 Z"
                      fill="url(#fypRetentionAreaGradient)"
                    />

                    {/* Animated Bezier Curve */}
                    <motion.path
                      d="M 2 38 Q 55 36, 95 28 T 170 13 T 234 5"
                      fill="none"
                      stroke="#F43F5E"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.4, ease: 'easeOut' }}
                    />

                    {/* Pulsing Glowing Dot at (234, 5) */}
                    <motion.circle
                      cx="234"
                      cy="5"
                      r="6"
                      fill="#F43F5E"
                      animate={{
                        scale: [1, 1.5, 1],
                        opacity: [0.45, 0.12, 0.45],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                    <circle cx="234" cy="5" r="3" fill="#F43F5E" />
                  </svg>
                </div>

                {/* Bottom Row: Instant Payout Conversion Bar */}
                <div className="pt-0.5 flex items-center justify-between gap-2 text-xs whitespace-nowrap">
                  <div className="flex items-center gap-1.5 whitespace-nowrap">
                    <span className="text-[11px] text-zinc-400 whitespace-nowrap">
                      Total views
                    </span>
                    <span className="text-[11px] font-bold text-white tabular-nums whitespace-nowrap">
                      120.000
                    </span>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-400 tabular-nums whitespace-nowrap">
                    +Rp1.440.000
                  </span>
                </div>
              </div>
            ) : (
              <BrandContentMultiplierVisual />
            )}
          </div>

          {/* Bottom Text */}
          <div className="p-6 pt-3">
            <h3 className="mb-2 font-heading text-lg font-bold text-white transition-colors group-hover:text-rose-100">
              {benefits.followersCard.title}
            </h3>
            <p className="font-normal text-xs sm:text-sm leading-relaxed text-zinc-400">
              {benefits.followersCard.description}
            </p>
          </div>
        </div>

        {/* Card 3 (Bottom Full-Width): Instant Payout Transfer (Creator) / Escrow Settlement (Brand) */}
        <div className={`opacity-100 md:col-span-2 text-left ${cardSurfaceStyle}`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center p-3">
            {/* Left Column: ONLY Title + Description */}
            <div className="lg:col-span-5 p-3 sm:p-4">
              <h3 className="mb-2 font-heading text-lg sm:text-xl font-bold text-white transition-colors group-hover:text-rose-100">
                {benefits.payoutCard.title}
              </h3>
              <p className="font-normal text-xs sm:text-sm leading-relaxed text-zinc-400">
                {benefits.payoutCard.description}
              </p>
            </div>

            {/* Right Column: Micro-UI Visual Stage */}
            <div className="lg:col-span-7 h-60 rounded-2xl bg-zinc-950/70 border border-white/[0.04] relative overflow-hidden flex items-center justify-center p-3 sm:p-4">
              {isCreator ? <CreatorInstantPayoutVisual /> : <BrandEscrowRefundVisual />}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
