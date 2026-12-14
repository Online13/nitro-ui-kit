import { buildUrl, getJson } from '../utils/client';
import { readDocs, readTotal, toBookResponse } from '../utils/normalize';
import { solrPhrase } from '../utils/query';
import { BOOK_FIELDS, PAGE_SIZE } from '../api-constants';
import type {
  BookSearchPayload,
  BookResponse,
  PageResponse,
  RankingKindPayload,
} from '../types';

/** The books searches. Every one is a `GET /search.json`. */
export const booksApi = { search, ranking, bySubject };

/** `GET /search.json?q=…&sort=…&page=…&limit=…&fields=…`. */
async function search(
  params: BookSearchPayload,
): Promise<PageResponse<BookResponse>> {
  const body = await getJson<unknown>(
    buildUrl('/search.json', {
      q: params.q,
      sort: params.sort,
      page: params.page,
      limit: params.limit,
      fields: BOOK_FIELDS,
    }),
  );
  return {
    items: readDocs(body)
      .map(toBookResponse)
      .filter((book): book is BookResponse => book !== undefined),
    total: readTotal(body),
    page: params.page,
    limit: params.limit,
  };
}

/**
 * A global ranking, sorted by Open Library:
 * - `editions`: `q=edition_count:[100 TO *]&sort=editions`. `q=*:*` with this sort times out on
 *   Open Library (503 after 10 s, every try). The bound keeps the order: a book under 100 editions
 *   cannot rank before one above it, and 2,450 books are over 100.
 * - `rating`: `q=ratings_count:[1 TO *]&sort=rating`. The rating sort is a score of the average
 *   and the number of ratings, not the raw average.
 */
function ranking(
  kind: RankingKindPayload,
  page: number,
  limit: number,
): Promise<PageResponse<BookResponse>> {
  return kind === 'editions'
    ? search({
        q: 'edition_count:[100 TO *]',
        sort: 'editions',
        page,
        limit,
      })
    : search({ q: 'ratings_count:[1 TO *]', sort: 'rating', page, limit });
}

/**
 * The books of a subject: `q=subject:"{subject}"&sort=editions`, most published first. With the
 * relevance order, the large subjects (`fiction`, `history`) time out on Open Library (503).
 */
function bySubject(
  subject: string,
  page: number,
  limit = PAGE_SIZE,
): Promise<PageResponse<BookResponse>> {
  return search({
    q: `subject:${solrPhrase(subject)}`,
    sort: 'editions',
    page,
    limit,
  });
}
