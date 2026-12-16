import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import type { StagedSequence } from '../types';

/**
 * Steps a small product demo through its stages on a fixed schedule. The clock starts the first
 * time the demo is properly on screen, so a panel that mounts while the visitor is still further
 * up the page has not already finished by the time they reach it. Visitors who prefer reduced
 * motion get the finished stage straight away.
 *
 * @param stageTimesMs - When each next stage begins, in ms after the demo comes into view, ascending.
 * @returns A ref for the demo's root element, and the current stage: 0 before the first time,
 * up to the number of times once all have passed.
 */
export function UseStagedSequence<TElement extends Element = HTMLDivElement>(
  stageTimesMs: readonly number[]
): StagedSequence<TElement> {
  const targetRef = useRef<TElement | null>(null);
  const isReducedMotion = useReducedMotion();
  const isInView = useInView(targetRef, { once: true, amount: 0.5 });
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (isReducedMotion || !isInView) {
      return;
    }

    const timers = stageTimesMs.map((stageTime, index) => {
      const nextStage = index + 1;
      const timer = window.setTimeout(() => {
        setStage(nextStage);
      }, stageTime);
      return timer;
    });

    return () => {
      timers.forEach((timer) => {
        window.clearTimeout(timer);
      });
    };
  }, [isReducedMotion, isInView, stageTimesMs]);

  const finalStage = stageTimesMs.length;
  const currentStage = isReducedMotion ? finalStage : stage;
  const sequence: StagedSequence<TElement> = { targetRef, stage: currentStage };
  return sequence;
}
