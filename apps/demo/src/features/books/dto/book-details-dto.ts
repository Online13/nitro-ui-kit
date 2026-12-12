import type {
  EditionResponse,
  WorkResponse,
  WorkSearchResponse,
} from '../../../services/api/types';
import { yearOf } from '../../../utils/format';
import type { BookEdition, BookMatch, BookWork } from '../types';
import { toBook } from './book-dto';

/** The work, for Book details: the summary, the subjects, the first author and the year. */
export function toBookWork(work: WorkResponse): BookWork {
  return {
    description: work.description,
    subjects: work.subjects,
    authorId: work.authorIds?.[0],
    firstPublishYear: yearOf(work.firstPublishDate),
  };
}

/** The edition, for Book details: the first publisher, language and ISBN. */
export function toBookEdition(edition: EditionResponse): BookEdition {
  return {
    publisher: edition.publishers?.[0],
    languageCode: edition.languageCodes?.[0],
    pages:
      edition.numberOfPages !== undefined && edition.numberOfPages > 0
        ? edition.numberOfPages
        : undefined,
    isbn: edition.isbn13?.[0] ?? edition.isbn10?.[0],
  };
}

/** What Search knows of a work. */
export function toBookMatch(result: WorkSearchResponse): BookMatch {
  return { book: toBook(result.book), editionId: result.editionId };
}
