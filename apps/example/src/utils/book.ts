import type { Book } from '../types/book';

/**
 * The book with its own fields only and no `undefined` key: what a route param and a favorite
 * keep. The rating stays a pair: the average is kept only with the count.
 */
export function compactBook(book: Book): Book {
  const compact: Book = { workId: book.workId, title: book.title };
  if (book.author !== undefined) compact.author = book.author;
  if (book.authorId !== undefined) compact.authorId = book.authorId;
  if (book.coverId !== undefined) compact.coverId = book.coverId;
  if (book.firstPublishYear !== undefined)
    compact.firstPublishYear = book.firstPublishYear;
  if (book.ratingsCount !== undefined && book.ratingsAverage !== undefined) {
    compact.ratingsCount = book.ratingsCount;
    compact.ratingsAverage = book.ratingsAverage;
  }
  if (book.editionCount !== undefined) compact.editionCount = book.editionCount;
  return compact;
}
