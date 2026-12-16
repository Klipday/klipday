import { useRef } from 'react';
import { useReducedMotion, useScroll } from 'framer-motion';
import {
  HOME_STATEMENT_CONTENT,
  STATEMENT_REVEAL_END,
  STATEMENT_WALL_COLUMNS,
} from '../constants/home.constants';
import type { HomeStatementProps } from '../types';
import { StatementWallColumn } from './StatementWallColumn';
import { StatementWord } from './StatementWord';

const STATEMENT_TEXT_CLASS =
  'max-w-5xl text-[clamp(1.9rem,4.6vw,4rem)] font-medium leading-[1.1] tracking-[-0.04em] text-white';

/**
 * Full-bleed statement between the product sections and the FAQ. The sentence lights up word by
 * word as the visitor scrolls, over a tilted wall of dimmed clips drifting like feeds. With
 * reduced motion the sentence is shown whole and the wall stands still.
 *
 * @param props - Active audience that decides the sentence.
 * @returns The rendered statement section.
 */
export function HomeStatement({ activeAudience, className = '' }: HomeStatementProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const isReducedMotion = prefersReducedMotion === true;
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });
  const text = HOME_STATEMENT_CONTENT[activeAudience].text;
  const words = text.split(' ');
  const wordSlice = STATEMENT_REVEAL_END / words.length;
  const sectionHeightClass = isReducedMotion ? 'h-[100svh]' : 'h-[220vh]';
  const sectionClasses = `relative w-full ${sectionHeightClass} ${className}`.trim();

  return (
    <section ref={sectionRef} className={sectionClasses} aria-labelledby="statement-title">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute left-1/2 top-1/2 flex w-[150%] -translate-x-1/2 -translate-y-1/2 -rotate-[9deg] gap-4 opacity-[0.28] sm:w-[125%]">
            {STATEMENT_WALL_COLUMNS.map((images, index) => {
              const direction = index % 2 === 0 ? 1 : -1;
              const columnKey = `wall-column-${index}`;
              return (
                <StatementWallColumn
                  key={columnKey}
                  images={images}
                  progress={scrollYProgress}
                  direction={direction}
                />
              );
            })}
          </div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(9,9,11,0.92)_20%,rgba(9,9,11,0.55)_70%,#09090b_100%)]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#09090b] to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#09090b] to-transparent" />
        </div>

        <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8">
          <h2 id="statement-title" className={STATEMENT_TEXT_CLASS}>
            {isReducedMotion
              ? text
              : words.map((word, index) => {
                  const wordStart = index * wordSlice;
                  const wordEnd = wordStart + wordSlice;
                  const wordKey = `${word}-${index}`;
                  return (
                    <StatementWord
                      key={wordKey}
                      word={word}
                      progress={scrollYProgress}
                      range={[wordStart, wordEnd]}
                    />
                  );
                })}
          </h2>
        </div>
      </div>
    </section>
  );
}
