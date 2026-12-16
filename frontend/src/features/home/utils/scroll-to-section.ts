import type { MouseEvent } from 'react';

/**
 * Smoothly scrolls to a landing page section from an in-page hash link, honouring reduced motion.
 *
 * @param event - Click event of the anchor, prevented so the URL hash stays clean.
 * @param hash - Target hash such as `#cara-kerja`.
 * @returns void
 */
export function ScrollToSection(event: MouseEvent<HTMLAnchorElement>, hash: string): void {
  const sectionId = hash.replace('#', '');
  const section = document.getElementById(sectionId);
  if (!section) {
    return;
  }

  event.preventDefault();
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
  section.scrollIntoView({ behavior: scrollBehavior });
}
