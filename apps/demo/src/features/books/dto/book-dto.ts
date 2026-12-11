import type { BookResponse, PageResponse } from '../../../services/api/types';
import type { Book } from '../../../types/book';
import type { Page } from '../../../types/page';
import { compactBook } from '../../../utils/book';

/** A book of a search result, as the app shows it: the list fields only. */
export function toBook(book: BookResponse): Book {
  return compactBook(book);
}

/** One page of books. */
export function toBookPage(page: PageResponse<BookResponse>): Page<Book> {
  return {
    items: page.items.map(toBook),
    total: page.total,
    page: page.page,
    limit: page.limit,
  };
}
