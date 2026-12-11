import { escapeSolrText, solrPhrase } from '../../../services/api/utils/query';
import type { SearchFilters } from '../../../types/search';

/** The `q` and `sort` of a catalog query. */
export interface SearchQuery {
  q: string;
  /** `undefined` for relevance. */
  sort?: 'new' | 'rating';
}

/**
 * Builds the catalog query from the typed text and the filters, for example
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
