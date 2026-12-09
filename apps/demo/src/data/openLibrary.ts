import { buildUrl, getJson, OpenLibraryError } from './client';
import {
  readDocs,
  readEntries,
  readFirstEditionId,
  readTotal,
  toAuthorDetails,
  toAuthorSummary,
  toBookSummary,
  toEditionDetails,
  toWorkDetails,
} from './normalize';
import { buildSearchQuery, solrPhrase, type SearchFilters } from './search';
import type {
  AuthorDetails,
  AuthorSummary,
  BookSummary,
  EditionDetails,
  Page,
  WorkDetails,
  WorkSearchResult,
} from './types';

/**
 * The Open Library requests of Shelfmark. Every function goes through the shared rate limiter
 * and cache of `client.ts`, and rejects with an `OpenLibraryError`.
 */

/** The `fields` of every books search. */
export const BOOK_FIELDS =
  'key,title,author_name,author_key,cover_i,first_publish_year,edition_count,ratings_average,ratings_count,subject';

/** Page size of the lists: List, Subject, Search, Author profile. */
export const PAGE_SIZE = 20;

/** `sort` values of `/search.json` that Shelfmark uses. */
export type BookSort = 'editions' | 'rating' | 'new';

export interface BookSearchParams {
  /** Solr query. Escape user text with `escapeSolrText()` or build it with `buildSearchQuery()`. */
  q: string;
  /** No sort: relevance. */
  sort?: BookSort;
  /** From 1. */
  page: number;
  limit: number;
}

/** `GET /search.json?q=…&sort=…&page=…&limit=…&fields=…`. */
export async function searchBooks(
  params: BookSearchParams,
): Promise<Page<BookSummary>> {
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
      .map(toBookSummary)
      .filter((book): book is BookSummary => book !== undefined),
    total: readTotal(body),
    page: params.page,
    limit: params.limit,
  };
}

/** The two global rankings of Discover and List. */
export type RankingKind = 'editions' | 'rating';

/**
 * A global ranking, sorted by Open Library:
 * - `editions`: `q=edition_count:[100 TO *]&sort=editions`. `q=*:*` with this sort times out on
 *   Open Library (503 after 10 s, every try). The bound keeps the order: a book under 100 editions
 *   cannot rank before one above it, and 2,450 books are over 100.
 * - `rating`: `q=ratings_count:[1 TO *]&sort=rating`. The rating sort is a score of the average
 *   and the number of ratings, not the raw average.
 */
export function getRanking(
  kind: RankingKind,
  page: number,
  limit: number,
): Promise<Page<BookSummary>> {
  return kind === 'editions'
    ? searchBooks({
        q: 'edition_count:[100 TO *]',
        sort: 'editions',
        page,
        limit,
      })
    : searchBooks({ q: 'ratings_count:[1 TO *]', sort: 'rating', page, limit });
}

/**
 * The books of a subject: `q=subject:"{subject}"&sort=editions`, most published first. With the
 * relevance order, the large subjects (`fiction`, `history`) time out on Open Library (503).
 */
export function getSubjectBooks(
  subject: string,
  page: number,
  limit = PAGE_SIZE,
): Promise<Page<BookSummary>> {
  return searchBooks({
    q: `subject:${solrPhrase(subject)}`,
    sort: 'editions',
    page,
    limit,
  });
}

/**
 * Search: the typed text and the filters, built by `buildSearchQuery()`. Resolves to `null`,
 * with no request, when there is no text and no filter.
 */
export async function searchCatalog(
  text: string,
  filters: SearchFilters,
  page: number,
  limit = PAGE_SIZE,
): Promise<Page<BookSummary> | null> {
  const query = buildSearchQuery(text, filters);
  if (query === null) return null;
  return searchBooks({ q: query.q, sort: query.sort, page, limit });
}

/**
 * `GET /search/authors.json?q=…&limit=…`, in Open Library order. That order is loose: for
 * "herbert", the first author is Herbert Silberer, and Frank Herbert is not in the first three.
 */
export async function searchAuthors(
  text: string,
  limit = 1,
): Promise<AuthorSummary[]> {
  const q = text.trim();
  if (q === '') return [];
  const body = await getJson<unknown>(
    buildUrl('/search/authors.json', { q, limit }),
  );
  return readDocs(body)
    .map(toAuthorSummary)
    .filter((author): author is AuthorSummary => author !== undefined);
}

/** `GET /works/{workId}.json`: description, subjects, covers, author ids. */
export async function getWork(workId: string): Promise<WorkDetails> {
  const url = buildUrl(`/works/${workId}.json`);
  const work = toWorkDetails(await getJson<unknown>(url), workId);
  if (work === undefined) throw new OpenLibraryError('invalid-response', url);
  return work;
}

/**
 * `GET /search.json?q=key:/works/{workId}&fields=F,editions,editions.key&limit=1`: the snapshot
 * fields of a work, and the first edition Search returns for it. Rejects with `not-found` when
 * Search does not know the work.
 */
export async function getWorkSearchResult(
  workId: string,
): Promise<WorkSearchResult> {
  const url = buildUrl('/search.json', {
    q: `key:/works/${workId}`,
    fields: `${BOOK_FIELDS},editions,editions.key`,
    limit: 1,
  });
  const doc = readDocs(await getJson<unknown>(url))[0];
  const book = toBookSummary(doc);
  if (book === undefined) throw new OpenLibraryError('not-found', url);
  return { book, editionId: readFirstEditionId(doc) };
}

/** `GET /books/{editionId}.json`: publishers, languages, pages, ISBN. */
export async function getEdition(editionId: string): Promise<EditionDetails> {
  const url = buildUrl(`/books/${editionId}.json`);
  const edition = toEditionDetails(await getJson<unknown>(url));
  if (edition === undefined)
    throw new OpenLibraryError('invalid-response', url);
  return edition;
}

/**
 * `GET /works/{workId}/editions.json?limit=1`: the first edition of the work, with its details.
 * `null` when the work has no edition.
 */
export async function getFirstEdition(
  workId: string,
): Promise<EditionDetails | null> {
  const body = await getJson<unknown>(
    buildUrl(`/works/${workId}/editions.json`, { limit: 1 }),
  );
  return toEditionDetails(readEntries(body)[0]) ?? null;
}

/** `GET /authors/{authorId}.json`: name, dates, bio, photo ids. */
export async function getAuthor(authorId: string): Promise<AuthorDetails> {
  const url = buildUrl(`/authors/${authorId}.json`);
  const author = toAuthorDetails(await getJson<unknown>(url), authorId);
  if (author === undefined) throw new OpenLibraryError('invalid-response', url);
  return author;
}

/**
 * The works of an author: `GET /search.json?q=author_key:{authorId}&page=…&limit=…`, relevance
 * order. Search gives the first publication year and the ratings, which `/authors/{id}/works.json`
 * does not. `sort=old` is not used: it puts misdated editions first (a year 1654).
 */
export function getAuthorWorks(
  authorId: string,
  page: number,
  limit = PAGE_SIZE,
): Promise<Page<BookSummary>> {
  return searchBooks({ q: `author_key:${authorId}`, page, limit });
}
