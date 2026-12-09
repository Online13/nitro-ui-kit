/** Display helpers for Open Library values. They do not depend on `Intl`. */

/** `1900` gives "1,900". */
export function formatCount(value: number): string {
  const digits = String(Math.round(Math.abs(value)));
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return value < 0 ? `-${grouped}` : grouped;
}

/** `4.3205` gives "4.3". */
export function formatRating(average: number): string {
  return average.toFixed(1);
}

/** "3,912 ratings", "1 rating". */
export function ratingsCountLabel(count: number): string {
  return `${formatCount(count)} ${count === 1 ? 'rating' : 'ratings'}`;
}

/** "1,900 editions", "1 edition", as the value and the label. */
export function editionCountParts(count: number): {
  value: string;
  label: string;
} {
  return {
    value: formatCount(count),
    label: count === 1 ? 'edition' : 'editions',
  };
}

/** "Frank Herbert · 1965", "Frank Herbert", "1965", or `undefined` when both are missing. */
export function authorYearLine(
  author: string | undefined,
  year: number | undefined,
): string | undefined {
  const parts = [author, year === undefined ? undefined : String(year)].filter(
    (part): part is string => part !== undefined,
  );
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

/** "First published in 1965", or `undefined` without a year. */
export function firstPublishedLine(
  year: number | undefined,
): string | undefined {
  return year === undefined ? undefined : `First published in ${year}`;
}

/** The four-digit year of a free-text date ("8 October 1920" gives 1920), or `undefined`. */
export function yearOf(date: string | undefined): number | undefined {
  const match = date?.match(/\b(\d{4})\b/);
  return match === null || match === undefined ? undefined : Number(match[1]);
}

const languageNames: Record<string, string> = {
  eng: 'English',
  fre: 'French',
  ger: 'German',
  spa: 'Spanish',
  ita: 'Italian',
  por: 'Portuguese',
  dut: 'Dutch',
  rus: 'Russian',
  jpn: 'Japanese',
  chi: 'Chinese',
  ara: 'Arabic',
  pol: 'Polish',
  swe: 'Swedish',
  rum: 'Romanian',
};

/** Name of a MARC language code (`fre` gives "French"), or the code itself when unknown. */
export function languageName(code: string): string {
  return languageNames[code] ?? code;
}
