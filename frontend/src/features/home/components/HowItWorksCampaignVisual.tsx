import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import {
  HOW_IT_WORKS_CAMPAIGN_ROWS,
  HOW_IT_WORKS_CAMPAIGN_STAGE_TIMES_MS,
  HOW_IT_WORKS_DECK_CYCLE_TRANSITION,
  HOW_IT_WORKS_DECK_SETTLE_TRANSITION,
} from '../constants/home.constants';
import { UseStagedSequence } from '../hooks/use-staged-sequence';
import type { HowItWorksVisualProps } from '../types';
import { BuildDeckCardTarget, BuildDeckCycleKeyframes, ResolveDeckCardMotion } from '../utils';
import { HowItWorksCampaignCard } from './HowItWorksCampaignCard';

/**
 * Stage panel for "Pilih campaign": a deck of campaign cards modelled on the real marketplace
 * card. The clipper flicks past two campaigns, each tucking back in behind the deck, lands on the
 * example campaign and joins it. With reduced motion the joined card is shown straight away.
 *
 * @param props - Optional wrapper classes.
 * @returns The rendered campaign deck panel.
 */
export function HowItWorksCampaignVisual({ className = '' }: HowItWorksVisualProps) {
  const { targetRef: deckRef, stage } = UseStagedSequence(HOW_IT_WORKS_CAMPAIGN_STAGE_TIMES_MS);
  const cardCount = HOW_IT_WORKS_CAMPAIGN_ROWS.length;
  const swipeCount = cardCount - 1;
  // Stages up to swipeCount bring the next card forward; the stage after presses join, the next shows it joined.
  const frontIndex = Math.min(stage, swipeCount);
  const justPassedIndex = stage >= 1 && stage <= swipeCount ? stage - 1 : -1;
  const isPressing = stage === swipeCount + 1;
  const isJoined = stage >= swipeCount + 2;
  const deckClasses = cn('grid w-full max-w-[310px] pt-12', className);

  return (
    <div ref={deckRef} className={deckClasses}>
      {HOW_IT_WORKS_CAMPAIGN_ROWS.map((campaign, index) => {
        const depth = (index - frontIndex + cardCount) % cardCount;
        const restingMotion = ResolveDeckCardMotion(depth);
        const isFrontCard = depth === 0;
        const isJustPassed = index === justPassedIndex;
        const cardTarget = isJustPassed
          ? BuildDeckCycleKeyframes(restingMotion)
          : BuildDeckCardTarget(restingMotion);
        const cardTransition = isJustPassed
          ? HOW_IT_WORKS_DECK_CYCLE_TRANSITION
          : HOW_IT_WORKS_DECK_SETTLE_TRANSITION;

        return (
          <motion.div
            key={campaign.id}
            className="[grid-area:1/1] origin-top"
            initial={false}
            animate={cardTarget}
            transition={cardTransition}
            aria-hidden={!isFrontCard}
          >
            <HowItWorksCampaignCard
              campaign={campaign}
              isPressing={isFrontCard && isPressing}
              isJoined={isFrontCard && isJoined}
            />
          </motion.div>
        );
      })}
    </div>
  );
}
