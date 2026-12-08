import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { KlipdayLogo } from '@/components';
import { cn } from '@/lib/utils';
import type { CurrentAccountProfile } from '@/features/authentication/types';
import type { HelpTopNavProps } from '../types';

/**
 * Clean top navigation bar for the knowledge and help page.
 * Displays the brand logo and login/registration links for public guests,
 * reading any already-cached account session without firing unauthenticated `/auth/me` probes.
 *
 * @param props - Custom styling classes.
 * @returns The rendered sticky top navigation bar.
 */
export function HelpTopNav({ className = '' }: HelpTopNavProps) {
  const queryClient = useQueryClient();
  const userProfile = queryClient.getQueryData<CurrentAccountProfile>(['current-account']);

  const navClasses = cn(
    'sticky top-0 z-50 w-full bg-[#09090b]/80 backdrop-blur-md border-b border-white/5',
    className
  );

  return (
    <header className={navClasses}>
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        {/* Brand Logo */}
        <Link
          to="/"
          className="flex items-center transition-opacity hover:opacity-90"
        >
          <KlipdayLogo size="md" />
        </Link>

        {/* Right CTA Area: Dashboard for authenticated users, Sign In / Sign Up for guests */}
        {userProfile ? (
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center rounded-full border border-white/10 bg-zinc-900/80 px-4 py-1.5 font-medium text-xs text-zinc-300 transition-colors hover:border-white/20 hover:bg-zinc-800 hover:text-white"
            >
              Ke Dashboard
            </Link>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <Link
              to="/signin"
              className="font-medium text-xs text-zinc-400 transition-colors hover:text-white"
            >
              Masuk
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center justify-center rounded-full bg-rose-600 px-4 py-1.5 font-medium text-xs text-white shadow-[0_0_16px_rgba(225,29,72,0.35)] transition-all hover:bg-rose-500 hover:scale-[1.02]"
            >
              Mulai Ngeklip
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
