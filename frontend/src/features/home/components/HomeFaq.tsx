import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { ArrowRightIcon } from '@solar-icons/react/linear';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  HOME_FAQ_CONTENT,
  LANDING_SECTION_BODY_CLASS,
  LANDING_SECTION_TITLE_CLASS,
} from '../constants/home.constants';
import type { HomeFaqProps } from '../types';

/**
 * Audience-aware landing FAQ: the heading and a link to the full FAQ on the left, and the six
 * most asked questions for the active audience (Creator or Brand) on the right as a flat accordion
 * separated by hairlines instead of boxed cards.
 *
 * @param props - Active audience that decides the FAQ questions, plus optional wrapper classes.
 * @returns The rendered FAQ section.
 */
export function HomeFaq({ activeAudience, className = '' }: HomeFaqProps) {
  const content = HOME_FAQ_CONTENT[activeAudience];
  const sectionClasses = `w-full scroll-mt-16 ${className}`.trim();

  return (
    <section id="faq" className={sectionClasses} aria-labelledby="faq-title">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-24 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:py-32">
        <motion.div
          className="lg:col-span-5"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <h2 id="faq-title" className={LANDING_SECTION_TITLE_CLASS}>
            {content.header.title}
          </h2>
          <p className={`mt-5 max-w-sm ${LANDING_SECTION_BODY_CLASS}`}>{content.header.subtitle}</p>
          <Link
            to="/faq"
            className="group mt-8 inline-flex items-center gap-2 text-sm font-medium text-zinc-300 transition-colors hover:text-white"
          >
            {content.header.fullFaqLabel}
            <ArrowRightIcon
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </motion.div>

        <motion.div
          className="lg:col-span-7"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        >
          <Accordion
            key={activeAudience}
            type="single"
            collapsible
            defaultValue="faq-1"
            className="border-t border-white/[0.08]"
          >
            {content.items.map((faq) => (
              <AccordionItem
                key={faq.id}
                value={`faq-${faq.id}`}
                className="border-b border-white/[0.08] last:border-b"
              >
                <AccordionTrigger className="gap-6 py-6 text-left text-base font-medium tracking-[-0.01em] text-zinc-200 hover:text-white data-[state=open]:text-white sm:text-[17px]">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="max-w-2xl pb-6 text-[15px] leading-relaxed text-zinc-400">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
}
