import { PAGE_SIZE } from '../api-constants';
import { booksApi } from './books-api';
import { buildUrl, getJson, OpenLibraryError } from '../utils/client';
import {
  readDocs,
  toAuthorResponse,
  toAuthorSearchResponse,
} from '../utils/normalize';
import type {
  AuthorResponse,
  AuthorSearchResponse,
  BookResponse,
  PageResponse,
} from '../types';

export const authorsApi = { search, get, works: getWorks };

/**
 * `GET /search/authors.json?q=…&limit=…`, in Open Library order. That order is loose: for
 * "herbert", the first author is Herbert Silberer, and Frank Herbert is not in the first three.
 */
async function search(
  text: string,
  limit = 1,
): Promise<AuthorSearchResponse[]> {
  const q = text.trim();
  if (q === '') return [];
  const body = await getJson<unknown>(
    buildUrl('/search/authors.json', { q, limit }),
  );
  return readDocs(body)
    .map(toAuthorSearchResponse)
    .filter((author): author is AuthorSearchResponse => author !== undefined);
}

/** `GET /authors/{authorId}.json`: name, dates, bio, photo ids. */
async function get(authorId: string): Promise<AuthorResponse> {
  const url = buildUrl(`/authors/${authorId}.json`);
  const author = toAuthorResponse(await getJson<unknown>(url), authorId);
  if (author === undefined) throw new OpenLibraryError('invalid-response', url);
  return author;
}

/**
 * The works of an author: `GET /search.json?q=author_key:{authorId}&page=…&limit=…`, relevance
 * order. Search gives the first publication year and the ratings, which `/authors/{id}/works.json`
 * does not. `sort=old` is not used: it puts misdated editions first (a year 1654).
 */
function getWorks(
  authorId: string,
  page: number,
  limit = PAGE_SIZE,
): Promise<PageResponse<BookResponse>> {
  return booksApi.search({ q: `author_key:${authorId}`, page, limit });
}
