import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { CampaignMaxSubmissionsInputProps } from '../types';
import { FormatNumberForInput, ParseFormattedNumber } from '../utils';

/**
 * Segmented "Terbatas / Tanpa Batas" control for the per-creator video limit, with a number input
 * shown while the limit is on. Null means unlimited. Shared by both Step 4 forms.
 *
 * @param props - Input id, current value, change and blur handlers, and disabled flag.
 * @returns The rendered limit control.
 */
export function CampaignMaxSubmissionsInput({ id, value, onChange, onBlur, disabled }: CampaignMaxSubmissionsInputProps) {
  const isUnlimited = value === null;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="inline-flex w-fit overflow-hidden rounded-lg border border-border/60 divide-x divide-border/60 p-0">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(isUnlimited ? 1 : value)}
          className={cn(
            'px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer first:rounded-l-lg',
            !isUnlimited
              ? 'bg-primary text-primary-foreground'
              : 'bg-background text-muted-foreground hover:text-foreground',
          )}>
          Terbatas
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(null)}
          className={cn(
            'px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer last:rounded-r-lg',
            isUnlimited
              ? 'bg-primary text-primary-foreground'
              : 'bg-background text-muted-foreground hover:text-foreground',
          )}>
          Tanpa Batas
        </button>
      </div>

      {!isUnlimited && (
        <div className="flex items-center gap-2 sm:max-w-[200px]">
          <Input
            id={id}
            type="text"
            inputMode="numeric"
            placeholder="Contoh: 3"
            disabled={disabled}
            value={FormatNumberForInput(value)}
            onChange={(e) => onChange(ParseFormattedNumber(e.target.value))}
            onBlur={onBlur}
          />
          <span className="text-xs text-muted-foreground whitespace-nowrap">video total</span>
        </div>
      )}
    </div>
  );
}
