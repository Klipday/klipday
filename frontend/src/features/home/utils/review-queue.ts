import {
  HOW_IT_WORKS_REVIEW_STAGES_PER_CLIP,
  HOW_IT_WORKS_REVIEW_STATUS_LABELS,
} from '../constants/home.constants';
import type { HowItWorksReviewItem, ReviewQueueState, ReviewRowStatus } from '../types';

/**
 * Works out where the review demo is from its stage. Every clip takes three stages in turn: a
 * decision button is pressed, the decision shows, then the next clip moves into focus. The last
 * clip stays in focus once it is decided.
 *
 * @param stage - The demo's current stage, 0 before anything has happened.
 * @param clipCount - How many clips are in the queue.
 * @returns Which clip is in focus, which one has a button pressed (-1 for none), and how many are decided.
 */
export function ResolveReviewQueueState(stage: number, clipCount: number): ReviewQueueState {
  const stagesPerClip = HOW_IT_WORKS_REVIEW_STAGES_PER_CLIP;
  const lastIndex = clipCount - 1;
  const focusIndex = Math.min(Math.floor(stage / stagesPerClip), lastIndex);
  const stageWithinClip = stage - focusIndex * stagesPerClip;
  const pressingIndex = stageWithinClip === 1 ? focusIndex : -1;
  const decidedCount = Math.min(Math.floor((stage + 1) / stagesPerClip), clipCount);
  const state: ReviewQueueState = { focusIndex, pressingIndex, decidedCount };
  return state;
}

/**
 * Picks the status a queued clip shows. A decided clip shows its decision, amber only for a
 * revision because that now waits on the clipper; the clip in focus is being checked; the rest wait.
 *
 * @param item - The queued clip and the decision made on it.
 * @param isFocused - Whether the clip is the one being reviewed right now.
 * @param isDecided - Whether its decision has been made.
 * @returns The status label and its text colour class.
 */
export function ResolveReviewRowStatus(
  item: HowItWorksReviewItem,
  isFocused: boolean,
  isDecided: boolean
): ReviewRowStatus {
  if (isDecided) {
    const decisionLabel = HOW_IT_WORKS_REVIEW_STATUS_LABELS[item.decision];
    const decisionTone = item.decision === 'revision' ? 'text-amber-500' : 'text-zinc-300';
    const decidedStatus: ReviewRowStatus = { label: decisionLabel, toneClass: decisionTone };
    return decidedStatus;
  }

  if (isFocused) {
    const focusedStatus: ReviewRowStatus = { label: 'Sedang dicek', toneClass: 'text-white' };
    return focusedStatus;
  }

  const waitingStatus: ReviewRowStatus = { label: 'Menunggu', toneClass: 'text-zinc-500' };
  return waitingStatus;
}
