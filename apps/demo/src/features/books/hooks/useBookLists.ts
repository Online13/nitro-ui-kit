import { api } from '../../../services/api/open-library-api';
import { PAGE_SIZE } from '../../../services/api/api-constants';
import { useRequest } from '../../../services/api/hooks/useRequest';
import type { Book } from '../../../types/book';
import type { RankingKind } from '../../../types/ranking';
import type { PagedListState, RequestState } from '../../../types/request';
import { toBook, toBookPage } from '../dto/book-dto';
import { usePagedBooks } from './usePagedBooks';

/** The first books of a ranking, as one request: each Discover section loads and retries alone. */
export function useRankingPreview(
  kind: RankingKind,
  limit: number,
): RequestState<Book[]> {
  return useRequest(`ranking:${kind}:1:${limit}`, () =>
    api.books.ranking(kind, 1, limit).then((page) => page.items.map(toBook)),
  );
}

/** A whole ranking, page by page, sorted by the server. */
export function useRanking(kind: RankingKind): PagedListState<Book> {
  return usePagedBooks(`ranking:${kind}`, (page) =>
    api.books.ranking(kind, page, PAGE_SIZE).then(toBookPage),
  );
}

/** The books of a subject, most published first, page by page. */
export function useSubjectBooks(subject: string): PagedListState<Book> {
  return usePagedBooks(`subject:${subject}`, (page) =>
    api.books.bySubject(subject, page).then(toBookPage),
  );
}

/** The works of an author, in relevance order, page by page. */
export function useAuthorBooks(authorId: string): PagedListState<Book> {
  return usePagedBooks(`author-works:${authorId}`, (page) =>
    api.authors.works(authorId, page).then(toBookPage),
  );
}

/** A catalog query: `q` in the Solr syntax, and the sort. No sort: relevance. */
export interface BookQuery {
  q: string;
  sort?: 'new' | 'rating';
}

/**
 * The books of a catalog query, page by page. `null` sends no request. A new `q` or `sort` starts
 * again at page 1. `key` names the query: a new list starts when it changes.
 */
export function useBookSearch(
  query: BookQuery | null,
): PagedListState<Book> & { key: string | null } {
  const key =
    query === null ? null : JSON.stringify([query.q, query.sort ?? null]);
  const books = usePagedBooks(key, async (page) => {
    // A page asked for just after the query was cleared: nothing to load.
    if (query === null) return { items: [], page, limit: PAGE_SIZE };
    const result = await api.books.search({
      q: query.q,
      sort: query.sort,
      page,
      limit: PAGE_SIZE,
    });
    return toBookPage(result);
  });
  return { ...books, key };
}
