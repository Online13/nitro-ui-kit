import { genreLabel } from './genres';

/**
 * The Search filters and the Solr query they build. Filters and sort edits a copy of them,
 * Search applies them. See `useSearchFilters()` in `src/state/searchFilters.ts`.
 */

/** Relevance omits `sort`. Date is `sort=new`: newest first publication first. Rating is `sort=rating`. */
export type SearchSort = 'relevance' | 'new' | 'rating';

/** MARC codes of the edition languages offered by Filters and sort. */
export type SearchLanguage = 'fre' | 'eng';

export interface SearchFilters {
  sort: SearchSort;
  /** Catalog subject term, for example `science fiction`. `null`: any subject. */
  subject: string | null;
  /** `null`: any language ("All"). */
  language: SearchLanguage | null;
  /** First publication year bounds, inclusive. `null`: open bound. */
  yearFrom: number | null;
  yearTo: number | null;
}

export const defaultSearchFilters: SearchFilters = {
  sort: 'relevance',
  subject: null,
  language: null,
  yearFrom: null,
  yearTo: null,
};

export const sortOptions: readonly { value: SearchSort; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'new', label: 'Date' },
  { value: 'rating', label: 'Rating' },
];

export const languageOptions: readonly {
  value: SearchLanguage;
  label: string;
}[] = [
  { value: 'fre', label: 'French' },
  { value: 'eng', label: 'English' },
];

/** "French" for `fre`. */
export function searchLanguageLabel(language: SearchLanguage): string {
  return languageOptions.find((option) => option.value === language)!.label;
}

/** "relevance", "date" or "rating", for "Sort: relevance". */
export function sortLabel(sort: SearchSort): string {
  return sortOptions
    .find((option) => option.value === sort)!
    .label.toLowerCase();
}

/** One removable chip of the active filters, in display order. */
export interface ActiveFilter {
  key: 'subject' | 'language' | 'years';
  label: string;
  /** The filters without this one. */
  without: SearchFilters;
}

/** The active filters, as chips: subject, language, years. The sort is not a chip. */
export function activeFilters(filters: SearchFilters): ActiveFilter[] {
  const chips: ActiveFilter[] = [];
  if (filters.subject !== null) {
    chips.push({
      key: 'subject',
      label: genreLabel(filters.subject),
      without: { ...filters, subject: null },
    });
  }
  if (filters.language !== null) {
    chips.push({
      key: 'language',
      label: searchLanguageLabel(filters.language),
      without: { ...filters, language: null },
    });
  }
  if (filters.yearFrom !== null || filters.yearTo !== null) {
    const label =
      filters.yearFrom === null
        ? `Until ${filters.yearTo}`
        : filters.yearTo === null
          ? `From ${filters.yearFrom}`
          : `${filters.yearFrom}–${filters.yearTo}`;
    chips.push({
      key: 'years',
      label,
      without: { ...filters, yearFrom: null, yearTo: null },
    });
  }
  return chips;
}

/** Characters with a meaning in the Solr query syntax. */
const SOLR_SPECIAL = /[+\-&|!(){}[\]^"~*?:\\/]/g;

/**
 * Escapes user text for a Solr query: special characters get a backslash, and the words AND, OR
 * and NOT are lowercased so they stay words. Whitespace is collapsed.
 */
export function escapeSolrText(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word !== '')
    .map((word) =>
      /^(AND|OR|NOT)$/.test(word)
        ? word.toLowerCase()
        : word.replace(SOLR_SPECIAL, (char) => `\\${char}`),
    )
    .join(' ');
}

/** A quoted Solr phrase: `"science fiction"`. Quotes and backslashes inside are escaped. */
export function solrPhrase(text: string): string {
  return `"${text.trim().replace(/["\\]/g, (char) => `\\${char}`)}"`;
}

/** The `q` and `sort` parameters of a books search. */
export interface SearchQuery {
  q: string;
  /** `undefined` for relevance. */
  sort?: 'new' | 'rating';
}

/**
 * Builds `q` and `sort` for `/search.json` from the typed text and the filters, for example
 * `(herbert) AND subject:"science fiction" AND language:fre`. `null` when there is no text and no
 * filter: Search then stays neutral and sends no request.
 */
export function buildSearchQuery(
  text: string,
  filters: SearchFilters,
): SearchQuery | null {
  const terms: string[] = [];
  const words = escapeSolrText(text);
  if (words !== '') terms.push(`(${words})`);
  if (filters.subject !== null)
    terms.push(`subject:${solrPhrase(filters.subject)}`);
  if (filters.language !== null) terms.push(`language:${filters.language}`);
  if (filters.yearFrom !== null || filters.yearTo !== null) {
    terms.push(
      `first_publish_year:[${filters.yearFrom ?? '*'} TO ${filters.yearTo ?? '*'}]`,
    );
  }
  if (terms.length === 0) return null;
  return {
    q: terms.join(' AND '),
    sort: filters.sort === 'relevance' ? undefined : filters.sort,
  };
}
