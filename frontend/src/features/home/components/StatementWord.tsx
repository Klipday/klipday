import { motion, useTransform } from 'framer-motion';
import type { StatementWordProps } from '../types';

/**
 * One word of the statement. It brightens from a dim grey to white while the scroll passes
 * through its own slice of the section, so the sentence reads itself in as you scroll.
 *
 * @param props - The word, the section scroll progress, and the slice that lights this word.
 * @returns The rendered word.
 */
export function StatementWord({ word, progress, range }: StatementWordProps) {
  const opacity = useTransform(progress, [range[0], range[1]], [0.16, 1]);
  const wordStyle = { opacity };

  return (
    <motion.span className="mr-[0.24em] inline-block" style={wordStyle}>
      {word}
    </motion.span>
  );
}
