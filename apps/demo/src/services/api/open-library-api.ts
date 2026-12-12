import { authorsApi } from './endpoints/authors-api';
import { booksApi } from './endpoints/books-api';
import { coversApi } from './endpoints/covers-api';
import { editionsApi } from './endpoints/editions-api';
import { worksApi } from './endpoints/works-api';

/**
 * The Open Library API of Shelfmark, one group per resource: `api.books.ranking('rating', 1, 10)`,
 * `api.works.get(workId)`, `api.authors.get(authorId)`. Every request goes through the shared rate
 * limiter and cache of `utils/client.ts`, and rejects with an `OpenLibraryError`. `api.covers` gives the
 * image loaders of the covers host, which has its own limits.
 */
export const api = {
  books: booksApi,
  works: worksApi,
  editions: editionsApi,
  authors: authorsApi,
  covers: coversApi,
};
