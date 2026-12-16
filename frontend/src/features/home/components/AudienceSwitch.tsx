import { motion } from 'framer-motion';
import { AUDIENCE_OPTIONS } from '../constants/home.constants';
import type { AudienceSwitchProps, AudienceType } from '../types';

/**
 * Edge-to-edge segmented switch between the Creator and Brand versions of the landing page.
 * The active fill slides between segments and reaches the container's rounded border.
 *
 * @param props - Active audience and change handler.
 * @returns The rendered audience switch.
 */
export function AudienceSwitch({ activeAudience, onAudienceChange, className = '' }: AudienceSwitchProps) {
  /**
   * Applies a new audience when it differs from the current one.
   *
   * @param audience - The audience the visitor picked.
   * @returns void
   */
  const HandleSelect = (audience: AudienceType) => {
    if (audience === activeAudience) {
      return;
    }
    onAudienceChange(audience);
  };

  const groupClasses = `relative inline-flex h-9 overflow-hidden rounded-full border border-white/10 bg-white/[0.03] p-0 ${className}`.trim();

  return (
    <div role="group" aria-label="Tampilkan halaman untuk" className={groupClasses}>
      {AUDIENCE_OPTIONS.map((option) => {
        const isActive = option.value === activeAudience;
        const labelColorClass = isActive ? 'text-zinc-950' : 'text-zinc-400 hover:text-white';

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => HandleSelect(option.value)}
            className={`relative flex h-full cursor-pointer items-center rounded-full px-3.5 text-[13px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/60 sm:px-4 ${labelColorClass}`}
          >
            {isActive && (
              <motion.span
                layoutId="landing-audience-indicator"
                className="absolute inset-0 rounded-full bg-white"
                transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                aria-hidden="true"
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
