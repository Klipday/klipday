import type { BudgetSegmentItem, LandingClipItem, LandingExampleCampaign } from '../types';
import { ComputeCpmReward } from './landing-math';

/**
 * Splits the example campaign's spent budget into slices: one per named clip, costed from its own
 * verified views, and one for every other approved clip, which takes whatever is left of the
 * campaign total. The slices therefore add up exactly to the spent budget shown above them.
 *
 * @param campaign - The example campaign the figures come from.
 * @param namedClips - The clips listed by name, in order.
 * @param otherLabel - Label of the slice that sums every other clip.
 * @returns The slices in drawing order, each with its cost and share of the whole budget.
 */
export function BuildBudgetSegments(
  campaign: LandingExampleCampaign,
  namedClips: readonly LandingClipItem[],
  otherLabel: string
): BudgetSegmentItem[] {
  const spentBudget = ComputeCpmReward(campaign.campaignVerifiedViews, campaign.cpm);
  const clipSegments = namedClips.map((clip) => {
    const clipCost = ComputeCpmReward(clip.views, campaign.cpm);
    const budgetShare = (clipCost / campaign.budget) * 100;
    const segment: BudgetSegmentItem = {
      id: clip.id,
      label: clip.handle,
      cost: clipCost,
      budgetShare,
      clip,
    };
    return segment;
  });
  const namedCost = clipSegments.reduce((total, segment) => total + segment.cost, 0);
  const otherCost = spentBudget - namedCost;
  const otherShare = (otherCost / campaign.budget) * 100;
  const otherSegment: BudgetSegmentItem = {
    id: 'other-clips',
    label: otherLabel,
    cost: otherCost,
    budgetShare: otherShare,
    clip: null,
  };
  const segments = [...clipSegments, otherSegment];
  return segments;
}
