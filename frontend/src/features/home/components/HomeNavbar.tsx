import { useState, type MouseEvent } from 'react';
import { CloseIcon, HamburgerMenuIcon } from '@solar-icons/react/linear';
import { Link } from 'react-router';
import { KlipdayLogo } from '@/components';
import { cn } from '@/lib/utils';
import {
  HOME_HERO_CONTENT,
  HOME_NAV_LINKS,
  LANDING_PRIMARY_BUTTON_CLASS,
} from '../constants/home.constants';
import type { HomeNavbarProps } from '../types';
import { ScrollToSection } from '../utils';
import { AudienceSwitch } from './AudienceSwitch';

/**
 * Sticky translucent landing navigation: logo, section links, the Creator/Brand switch,
 * sign in and the audience's primary action. On mobile the links and actions fold into a drawer
 * while the switch stays visible.
 *
 * @param props - Active audience and its change handler.
 * @returns The rendered navbar.
 */
export function HomeNavbar({ activeAudience, onAudienceChange, className = '' }: HomeNavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const heroContent = HOME_HERO_CONTENT[activeAudience];

  /**
   * Scrolls to a section and closes the mobile drawer.
   *
   * @param event - Anchor click event.
   * @param href - Section hash.
   * @returns void
   */
  const HandleSectionLinkClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    ScrollToSection(event, href);
    setIsMobileMenuOpen(false);
  };

  /**
   * Returns to the top of the landing page instead of reloading the route.
   *
   * @param event - Logo click event.
   * @returns void
   */
  const HandleLogoClick = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrollBehavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
    window.scrollTo({ top: 0, behavior: scrollBehavior });
  };

  /**
   * Opens or closes the mobile drawer.
   *
   * @returns void
   */
  const HandleMenuToggle = () => {
    setIsMobileMenuOpen((previous) => !previous);
  };

  const headerClasses = `sticky top-0 z-50 w-full border-b border-white/[0.06] bg-[#09090b]/70 backdrop-blur-xl ${className}`.trim();
  const navLinkClass = 'text-[13px] text-zinc-400 transition-colors hover:text-white';
  const compactCtaClass = cn(LANDING_PRIMARY_BUTTON_CLASS, 'hidden h-9 px-4 text-[13px] md:inline-flex');
  const drawerCtaClass = cn(LANDING_PRIMARY_BUTTON_CLASS, 'mt-4 w-full');

  return (
    <header className={headerClasses}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-10">
          <Link to="/" onClick={HandleLogoClick} aria-label="Klipday, kembali ke atas" className="shrink-0">
            <KlipdayLogo size="sm" />
          </Link>
          <nav aria-label="Navigasi halaman" className="hidden items-center gap-7 md:flex">
            {HOME_NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(event) => HandleSectionLinkClick(event, link.href)}
                className={navLinkClass}
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <AudienceSwitch activeAudience={activeAudience} onAudienceChange={onAudienceChange} />
          <Link to="/signin" className={`hidden md:inline ${navLinkClass}`}>
            Masuk
          </Link>
          <Link
            to={heroContent.primaryCtaHref}
            className={compactCtaClass}
          >
            {heroContent.primaryCtaLabel}
          </Link>
          <button
            type="button"
            onClick={HandleMenuToggle}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            className="flex size-10 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-white/5 hover:text-white md:hidden"
          >
            {isMobileMenuOpen ? <CloseIcon className="size-5" /> : <HamburgerMenuIcon className="size-5" />}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="border-t border-white/[0.06] px-5 pb-6 pt-2 md:hidden">
          <nav aria-label="Navigasi halaman" className="flex flex-col divide-y divide-white/[0.06]">
            {HOME_NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(event) => HandleSectionLinkClick(event, link.href)}
                className="py-3.5 text-[15px] text-zinc-300 transition-colors hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <Link to="/signin" className="py-3.5 text-[15px] text-zinc-300 transition-colors hover:text-white">
              Masuk
            </Link>
          </nav>
          <Link to={heroContent.primaryCtaHref} className={drawerCtaClass}>
            {heroContent.primaryCtaLabel}
          </Link>
        </div>
      )}
    </header>
  );
}
