/**
 * The first publication year fields of Filters and sort. Each field holds text: empty is an open
 * bound. The app accepts digits only, up to four, so the text is always numeric.
 */

/** The text of a field for a year bound: '' for an open bound. */
export function yearText(year: number | null): string {
  return year === null ? '' : String(year);
}

/** Whether an edit of a year field is accepted: digits only, four at most. */
export function isYearInput(text: string): boolean {
  return /^\d{0,4}$/.test(text);
}

/** The year bound of a field text. `null`: empty, an open bound. */
export function parseYear(text: string): number | null {
  return text === '' ? null : Number(text);
}

/** The errors of the two fields. `undefined`: the field is valid. */
export interface YearErrors {
  from?: string;
  to?: string;
}

/** Checks the bounds: each is empty or numeric, and `from ≤ to` when both are set. */
export function validateYears(fromText: string, toText: string): YearErrors {
  const errors: YearErrors = {};
  if (!/^\d*$/.test(fromText)) errors.from = 'Enter a year.';
  if (!/^\d*$/.test(toText)) errors.to = 'Enter a year.';
  if (errors.from !== undefined || errors.to !== undefined) return errors;
  const from = parseYear(fromText);
  const to = parseYear(toText);
  if (from !== null && to !== null && from > to) {
    errors.to = `Must be ${from} or later.`;
  }
  return errors;
}
