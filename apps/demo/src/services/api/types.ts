/**
 * What the API service returns: normalized Open Library data. These types stay in `services/api`
 * and are read only by the `*-dto.ts` files, which turn them into the types of the app. Identifiers have no prefix: a work is `OL…W`, an edition `OL…M`,
 * an author `OL…A`. A field Open Library did not send stays `undefined`: no value is invented.
 */

/** One book of a `/search.json` result. Only `workId` and `title` are required. */
export interface BookResponse {
  /** `OL…W`. */
  workId: string;
  title: string;
  /** First author name. */
  author?: string;
  /** First author, `OL…A`. */
  authorId?: string;
  coverId?: number;
  firstPublishYear?: number;
  /** Set only with `ratingsCount`. */
  ratingsAverage?: number;
  /** Set only when above 0. */
  ratingsCount?: number;
  editionCount?: number;
  /** Every author name, in Open Library order. */
  authorNames?: string[];
  /** Every author, `OL…A`, in the order of `authorNames`. */
  authorIds?: string[];
  subjects?: string[];
}

/** One page of a paginated request. */
export interface PageResponse<T> {
  items: T[];
  /** Total number of results on the server, when Open Library sends it. */
  total?: number;
  /** Page number, from 1. */
  page: number;
  /** Page size asked for. */
  limit: number;
}

/** `GET /works/{workId}.json`. */
export interface WorkResponse {
  workId: string;
  title?: string;
  /** Plain text: an `{ value }` object is flattened. */
  description?: string;
  subjects?: string[];
  coverIds?: number[];
  /** `OL…A`, in Open Library order. */
  authorIds?: string[];
  /** Free text, for example "1965". */
  firstPublishDate?: string;
}

/** `GET /books/{editionId}.json`, or an entry of `/works/{workId}/editions.json`. */
export interface EditionResponse {
  editionId: string;
  title?: string;
  publishers?: string[];
  /** MARC language codes, for example `fre` or `eng`. See `languageName()`. */
  languageCodes?: string[];
  numberOfPages?: number;
  /** Raw strings, without hyphens. */
  isbn13?: string[];
  isbn10?: string[];
  /** Free text, for example "1970" or "June 1990". */
  publishDate?: string;
}

/** `GET /search.json?q=key:/works/{workId}`: the book fields and the first edition key. */
export interface WorkSearchResponse {
  book: BookResponse;
  /** First edition that Search returns for this work, `OL…M`. */
  editionId?: string;
}

/** `GET /authors/{authorId}.json`. */
export interface AuthorResponse {
  authorId: string;
  name?: string;
  /** Free text, for example "8 October 1920". See `yearOf()`. */
  birthDate?: string;
  deathDate?: string;
  /** Plain text: an `{ value }` object is flattened. */
  bio?: string;
  photoIds?: number[];
}

/** One result of `GET /search/authors.json`. */
export interface AuthorSearchResponse {
  authorId: string;
  name: string;
  birthDate?: string;
  deathDate?: string;
  topWork?: string;
  workCount?: number;
}

/** `sort` values of `/search.json` that Shelfmark uses. */
export type BookSortPayload = 'editions' | 'rating' | 'new';

export interface BookSearchPayload {
  /** Solr query. Escape user text with `escapeSolrText()`. */
  q: string;
  /** No sort: relevance. */
  sort?: BookSortPayload;
  /** From 1. */
  page: number;
  limit: number;
}

/** The two global rankings of Discover and List. */
export type RankingKindPayload = 'editions' | 'rating';
