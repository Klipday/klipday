import { CheckCircleIcon } from '@solar-icons/react/linear';
import { cn } from '@/lib/utils';
import type { CampaignOptionCardProps } from '../types';

/**
 * Selectable option card for single-choice settings in the campaign wizard, such as the content format
 * or the creator reward model. Shows a title, a one-line explanation, and a check mark when selected.
 *
 * @param props - Title, description, selection state, disabled flag, and select handler.
 * @returns The rendered option card button.
 */
export function CampaignOptionCard({ title, description, isSelected, disabled, onSelect }: CampaignOptionCardProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      aria-pressed={isSelected}
      className={cn(
        'flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60',
        isSelected
          ? 'border-foreground/50 bg-muted/50 text-foreground'
          : 'border-border/60 bg-background text-muted-foreground hover:border-border hover:text-foreground',
      )}>
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-medium tracking-tight text-foreground">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <CheckCircleIcon
        className={cn('mt-0.5 size-4 shrink-0 transition-opacity', isSelected ? 'text-foreground opacity-100' : 'opacity-20')}
      />
    </button>
  );
}
