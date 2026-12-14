import { genreLabel } from '../../../utils/genres';
import type {
  SearchFilters,
  SearchLanguage,
  SearchSort,
} from '../../../types/search';

/**
 * The options and labels of the Search filters. Filters and sort edits a copy of the filters,
 * Search applies them. See `useSearchFilters()` in `../hooks/useSearchState.ts`.
 */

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

/** Debounce of the Search typing, in milliseconds. */
export const SEARCH_DEBOUNCE_MS = 500;
