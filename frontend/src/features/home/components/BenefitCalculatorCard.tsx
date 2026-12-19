import { useState } from 'react';
import { Slider } from '@/components/ui/slider';
import {
  CAMPAIGN_EXAMPLE_CPM,
  HOME_BENEFITS_CONTENT,
} from '../constants/home.constants';
import type { BenefitCalculatorCardProps } from '../types';
import { ComputeCpmReward, ComputeViewsForBudget, FormatFullViews, FormatRupiah } from '../utils';
import { LightLeak } from './LightLeak';

/**
 * The Benefit section's lead card: a slider that turns views into a reward for creators, or a
 * budget into expected views for brands, at the example rate. The parent remounts it per
 * audience, so each audience starts from its own default value.
 *
 * @param props - Active audience that decides what the slider measures.
 * @returns The rendered calculator card.
 */
export function BenefitCalculatorCard({ activeAudience, className = '' }: BenefitCalculatorCardProps) {
  const content = HOME_BENEFITS_CONTENT[activeAudience].calculator;
  const [sliderValue, setSliderValue] = useState(content.defaultValue);
  const isCreator = activeAudience === 'creator';
  const creatorReward = ComputeCpmReward(sliderValue, CAMPAIGN_EXAMPLE_CPM);
  const brandViews = ComputeViewsForBudget(sliderValue, CAMPAIGN_EXAMPLE_CPM);
  const formattedResult = isCreator ? FormatRupiah(creatorReward) : FormatFullViews(brandViews);
  const formattedSliderValue = isCreator ? FormatFullViews(sliderValue) : FormatRupiah(sliderValue);
  const formattedRate = FormatRupiah(CAMPAIGN_EXAMPLE_CPM);
  const sliderValues = [sliderValue];
  const rateNote = `Simulasi contoh tarif ${formattedRate} per 1.000 views. ${content.rateNote}`;

  /**
   * Stores the slider's new position.
   *
   * @param values - Slider values; this slider has a single thumb.
   * @returns void
   */
  function HandleValueChange(values: number[]) {
    const [nextValue] = values;
    if (nextValue === undefined) {
      return;
    }
    setSliderValue(nextValue);
  }

  const cardClasses = `relative isolate flex flex-col justify-between gap-12 overflow-hidden rounded-3xl border border-white/[0.08] bg-zinc-950 p-6 sm:p-10 ${className}`.trim();

  return (
    <article className={cardClasses}>
      <LightLeak className="-right-[20%] -top-[25%] -z-10 h-[95%] w-[95%]" />

      <div>
        <h3 className="text-lg font-medium tracking-[-0.02em] text-white">{content.title}</h3>
        <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-zinc-400">{content.description}</p>
      </div>

      <div>
        <p className="text-sm text-zinc-500">{content.resultLabel}</p>
        <p
          className="mt-3 text-[clamp(3rem,7vw,5.5rem)] font-medium leading-none tracking-[-0.05em] text-white tabular-nums"
          aria-live="polite"
        >
          {formattedResult}
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="text-zinc-400">{content.sliderLabel}</span>
          <span className="font-medium text-white tabular-nums">{formattedSliderValue}</span>
        </div>
        <Slider
          value={sliderValues}
          min={content.min}
          max={content.max}
          step={content.step}
          onValueChange={HandleValueChange}
          thumbAriaLabel={content.sliderLabel}
          className="mt-4"
        />
        <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
          <span>{content.minLabel}</span>
          <span>{content.maxLabel}</span>
        </div>
        <p className="mt-4 text-xs text-zinc-400">{rateNote}</p>
      </div>
    </article>
  );
}
