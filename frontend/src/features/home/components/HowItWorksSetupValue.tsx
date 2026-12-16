import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { HowItWorksSetupValueProps } from '../types';

/**
 * A value in the brand setup demo that starts as a muted placeholder and is then filled in. Both
 * sit in the same grid cell, so the row never changes width or height when the value arrives.
 *
 * @param props - The value, its placeholder, and whether it has been filled in yet.
 * @returns The rendered value.
 */
export function HowItWorksSetupValue({ value, placeholder, isFilled, className = '' }: HowItWorksSetupValueProps) {
  const wrapperClasses = cn('grid justify-items-end text-right', className);

  return (
    <span className={wrapperClasses}>
      <AnimatePresence initial={false}>
        {isFilled ? (
          <motion.span
            key="value"
            className="[grid-area:1/1] font-medium text-white tabular-nums"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {value}
          </motion.span>
        ) : (
          <motion.span
            key="placeholder"
            className="[grid-area:1/1] text-zinc-600"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
          >
            {placeholder}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
