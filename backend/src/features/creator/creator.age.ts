import { CAMPAIGN_FIELD_LIMITS } from '../campaign/campaign.constants.js';
import { CREATOR_LIMITS } from './creator.constants.js';

const BIRTH_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a `YYYY-MM-DD` birth date into midnight UTC, so the stored day never shifts by timezone.
 *
 * @param value - Birth date string from the client.
 * @returns The parsed date, or null when the format or calendar day is invalid (e.g. 31 February).
 */
export function ParseBirthDate(value: string): Date | null {
  const match = BIRTH_DATE_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const birthDate = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  // Date.UTC rolls impossible days over into the next month, so compare against the input.
  const isRealCalendarDay = birthDate.toISOString().startsWith(value);

  return isRealCalendarDay ? birthDate : null;
}

/**
 * Checks whether someone has reached the platform minimum age today in Indonesia (WIB).
 *
 * @param birthDate - Birth date stored as midnight UTC.
 * @returns True when the person is at least `CREATOR_LIMITS.MIN_AGE` years old.
 */
export function IsAtLeastMinimumAge(birthDate: Date): boolean {
  const jakartaNow = new Date(Date.now() + CAMPAIGN_FIELD_LIMITS.JAKARTA_UTC_OFFSET_MS);
  const latestAllowedBirthMs = Date.UTC(
    jakartaNow.getUTCFullYear() - CREATOR_LIMITS.MIN_AGE,
    jakartaNow.getUTCMonth(),
    jakartaNow.getUTCDate(),
  );

  return birthDate.getTime() <= latestAllowedBirthMs;
}
