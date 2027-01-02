/**
 * The first publication year of the filters, chosen with a RangeSlider from `YEAR_MIN` to
 * `YEAR_MAX`. A thumb at an end is an open bound: `null` in the filters.
 */

/** The low end of the slider. */
export const YEAR_MIN = 1900;

/** The high end of the slider: the current year. */
export const YEAR_MAX = new Date().getFullYear();

/** The slider value of the bounds: an open bound puts its thumb at its end. */
export function yearRange(
  yearFrom: number | null,
  yearTo: number | null,
): [number, number] {
  return [yearFrom ?? YEAR_MIN, yearTo ?? YEAR_MAX];
}

/** The bounds of a slider value: a thumb at its end gives an open bound. */
export function yearBounds([low, high]: readonly [number, number]): {
  yearFrom: number | null;
  yearTo: number | null;
} {
  return {
    yearFrom: low <= YEAR_MIN ? null : low,
    yearTo: high >= YEAR_MAX ? null : high,
  };
}

/** "Any year", "From 1950", "Until 1980", "1950–1980", or "1965" for one year. */
export function yearRangeLabel(
  yearFrom: number | null,
  yearTo: number | null,
): string {
  if (yearFrom === null && yearTo === null) return 'Any year';
  if (yearFrom === null) return `Until ${yearTo}`;
  if (yearTo === null) return `From ${yearFrom}`;
  if (yearFrom === yearTo) return String(yearFrom);
  return `${yearFrom}–${yearTo}`;
}
