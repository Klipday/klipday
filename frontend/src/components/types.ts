/**
 * Shared component type definitions for global/cross-feature primitives.
 */

export type KlipdayLogoVariant = 'full' | 'icon';
export type KlipdayLogoSize = 'sm' | 'md' | 'lg';

export interface KlipdayLogoProps {
  readonly variant?: KlipdayLogoVariant;
  readonly size?: KlipdayLogoSize;
  readonly className?: string;
}

export type DatePickerCaptionLayout = 'label' | 'dropdown';

export interface DatePickerProps {
  /** Date value in `YYYY-MM-DD` form, or an empty string when nothing is picked. */
  readonly value?: string | null;
  readonly onChange: (value: string) => void;
  readonly onBlur?: () => void;
  readonly id?: string;
  /** Earliest selectable date in `YYYY-MM-DD` form. */
  readonly minDate?: string;
  /** Latest selectable date in `YYYY-MM-DD` form. */
  readonly maxDate?: string;
  readonly placeholder?: string;
  readonly disabled?: boolean;
  readonly invalid?: boolean;
  /** Use `dropdown` for far-away dates such as a birth date, so the month and year can be picked directly. */
  readonly captionLayout?: DatePickerCaptionLayout;
  readonly className?: string;
}
