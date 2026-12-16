const VIEWS_PER_CPM_UNIT = 1000;
const SECONDS_PER_MINUTE = 60;

/**
 * Computes a clip reward the way the platform does: whole thousands of views times the CPM rate.
 *
 * @param views - Verified view count.
 * @param cpm - Rupiah paid per 1.000 views.
 * @returns The whole Rupiah reward.
 */
export function ComputeCpmReward(views: number, cpm: number): number {
  const paidThousands = Math.floor(views / VIEWS_PER_CPM_UNIT);
  const result = paidThousands * cpm;
  return result;
}

/**
 * Computes how many views a budget can pay for at a given CPM rate.
 *
 * @param budget - Whole Rupiah campaign budget.
 * @param cpm - Rupiah paid per 1.000 views.
 * @returns The number of views the budget fully covers.
 */
export function ComputeViewsForBudget(budget: number, cpm: number): number {
  const payableThousands = Math.floor(budget / cpm);
  const result = payableThousands * VIEWS_PER_CPM_UNIT;
  return result;
}

/**
 * Computes a whole-number percentage, clamped between 0 and 100.
 *
 * @param part - The measured amount.
 * @param total - The amount that counts as 100%.
 * @returns The rounded percentage.
 */
export function ComputePercent(part: number, total: number): number {
  const rawPercent = total > 0 ? (part / total) * 100 : 0;
  const clampedPercent = Math.min(100, Math.max(0, rawPercent));
  const result = Math.round(clampedPercent);
  return result;
}

/**
 * Formats a duration in seconds as an editor timecode (`13:07`).
 *
 * @param totalSeconds - Duration in seconds.
 * @returns Minutes and seconds, both zero padded.
 */
export function FormatTimecode(totalSeconds: number): string {
  const wholeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(wholeSeconds / SECONDS_PER_MINUTE);
  const seconds = wholeSeconds % SECONDS_PER_MINUTE;
  const paddedMinutes = String(minutes).padStart(2, '0');
  const paddedSeconds = String(seconds).padStart(2, '0');
  const result = `${paddedMinutes}:${paddedSeconds}`;
  return result;
}
