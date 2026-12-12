import { usePagedList } from '../../../services/api/hooks/usePagedList';
import type { Book } from '../../../types/book';
import type { Page } from '../../../types/page';
import type { PagedListState } from '../../../types/request';

/** `usePagedList` for books, deduplicated by `workId`. */
export function usePagedBooks(
  key: string | null,
  loadPage: (page: number) => Promise<Page<Book>>,
): PagedListState<Book> {
  return usePagedList(key, loadPage, bookId);
}

function bookId(book: Book): string {
  return book.workId;
}
