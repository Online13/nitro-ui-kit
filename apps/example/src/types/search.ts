/** Relevance, date (newest first publication first) or rating. */
export type SearchSort = 'relevance' | 'new' | 'rating';

/** MARC codes of the edition languages offered by the filters sheet. */
export type SearchLanguage = 'fre' | 'eng';

/** The Search filters. The filters sheet edits a copy of them, Search applies them. */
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
