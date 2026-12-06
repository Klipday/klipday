const RUPIAH_NUMBER_FORMAT = new Intl.NumberFormat('id-ID');
const COMPACT_NUMBER_FORMAT = new Intl.NumberFormat('id-ID', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

/**
 * Formats a whole Rupiah amount in the landing page's single style (`Rp12.000`).
 *
 * @param amount - Whole Rupiah value.
 * @returns The formatted Rupiah string without a space after `Rp`.
 */
export function FormatRupiah(amount: number): string {
  const formattedNumber = RUPIAH_NUMBER_FORMAT.format(amount);
  const result = `Rp${formattedNumber}`;
  return result;
}

/**
 * Formats a view count compactly in Indonesian (`166,7 rb views`).
 *
 * @param views - Raw view count.
 * @returns The compact view count followed by lowercase `views`.
 */
export function FormatCompactViews(views: number): string {
  const formattedNumber = COMPACT_NUMBER_FORMAT.format(views);
  const result = `${formattedNumber} views`;
  return result;
}

/**
 * Formats a view count in full Indonesian digits (`50.000 views`).
 *
 * @param views - Raw view count.
 * @returns The full view count followed by lowercase `views`.
 */
export function FormatFullViews(views: number): string {
  const formattedNumber = RUPIAH_NUMBER_FORMAT.format(views);
  const result = `${formattedNumber} views`;
  return result;
}
