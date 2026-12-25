import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldError, FieldLabel } from '@/components/ui/field';
import type { TermsConsentFieldProps } from '../types';

/**
 * Checkbox for agreeing to the Terms and Privacy Policy. The documents open in a new tab so
 * reading them never clears a half-filled form.
 *
 * @param props - Checkbox state, handlers and error message.
 * @returns The rendered consent field.
 */
export function TermsConsentField({
  id,
  checked,
  onCheckedChange,
  onBlur,
  errorMessage,
  disabled,
}: TermsConsentFieldProps) {
  const isInvalid = Boolean(errorMessage);

  return (
    <Field orientation="horizontal" data-invalid={isInvalid}>
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        onBlur={onBlur}
        aria-invalid={isInvalid}
        disabled={disabled}
      />
      <FieldContent>
        <FieldLabel htmlFor={id} className="block text-xs font-normal leading-relaxed">
          Saya sudah membaca dan menyetujui{' '}
          <a href="/syarat-ketentuan" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            Syarat & Ketentuan
          </a>{' '}
          dan{' '}
          <a href="/kebijakan-privasi" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            Kebijakan Privasi
          </a>{' '}
          Klipday.
        </FieldLabel>
        {isInvalid && <FieldError>{errorMessage}</FieldError>}
      </FieldContent>
    </Field>
  );
}
