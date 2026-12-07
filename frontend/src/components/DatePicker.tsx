import { useState } from 'react';
import { CalendarIcon } from '@solar-icons/react/linear';
import { format } from 'date-fns';
import { id as indonesianLocale } from 'date-fns/locale';
import type { Matcher } from 'react-day-picker';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn, FormatDateInputValue, ParseDateInputValue } from '@/lib/utils';
import type { DatePickerProps } from './types';

const DATE_LABEL_FORMAT = 'd MMMM yyyy';
const DEFAULT_PLACEHOLDER = 'Pilih tanggal';
// Dropdown captions need a fixed year range; birth dates and campaign dates both fit inside it.
const DROPDOWN_START_YEAR = 1940;
const DROPDOWN_END_YEAR_OFFSET = 5;

/**
 * Date field built from the shadcn Calendar inside a Popover, replacing the native date input.
 * It reads and writes plain `YYYY-MM-DD` strings so form schemas and API payloads stay unchanged.
 *
 * @param props - Date picker properties.
 * @returns The rendered date picker trigger and calendar popover.
 */
export function DatePicker({
  value,
  onChange,
  onBlur,
  id,
  minDate,
  maxDate,
  placeholder = DEFAULT_PLACEHOLDER,
  disabled = false,
  invalid = false,
  captionLayout = 'label',
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  const selectedDate = ParseDateInputValue(value);
  const minDateValue = ParseDateInputValue(minDate);
  const maxDateValue = ParseDateInputValue(maxDate);
  const selectedLabel = selectedDate
    ? format(selectedDate, DATE_LABEL_FORMAT, { locale: indonesianLocale })
    : placeholder;

  const disabledMatchers: Matcher[] = [];
  if (minDateValue) {
    disabledMatchers.push({ before: minDateValue });
  }
  if (maxDateValue) {
    disabledMatchers.push({ after: maxDateValue });
  }

  const currentYear = new Date().getFullYear();
  const startMonth = minDateValue ?? new Date(DROPDOWN_START_YEAR, 0);
  const endMonth = maxDateValue ?? new Date(currentYear + DROPDOWN_END_YEAR_OFFSET, 11);
  const defaultMonth = selectedDate ?? maxDateValue ?? minDateValue;

  /**
   * Stores the picked day and closes the popover.
   *
   * @param date - Picked day, or undefined when the selected day is clicked again.
   */
  const HandleSelect = (date?: Date) => {
    const nextValue = date ? FormatDateInputValue(date) : '';
    onChange(nextValue);
    setOpen(false);
  };

  /**
   * Syncs popover visibility and reports a blur to the form once the calendar closes.
   *
   * @param nextOpen - Whether the popover is now open.
   */
  const HandleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      onBlur?.();
    }
  };

  return (
    <Popover open={open} onOpenChange={HandleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-invalid={invalid || undefined}
          className={cn(
            'h-8 w-full justify-between gap-2 rounded-2xl border border-transparent bg-input/50 px-2.5 text-sm font-normal shadow-none hover:bg-input/70 dark:bg-input/50 dark:hover:bg-input/70 aria-invalid:border-destructive',
            selectedDate ? 'text-foreground' : 'text-muted-foreground',
            className,
          )}
        >
          <span className="truncate">{selectedLabel}</span>
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto overflow-hidden p-0" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          defaultMonth={defaultMonth}
          onSelect={HandleSelect}
          disabled={disabledMatchers}
          captionLayout={captionLayout}
          startMonth={startMonth}
          endMonth={endMonth}
          locale={indonesianLocale}
        />
      </PopoverContent>
    </Popover>
  );
}
