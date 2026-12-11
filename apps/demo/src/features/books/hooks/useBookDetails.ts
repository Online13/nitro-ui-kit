import { api } from '../../../services/api/open-library-api';
import { useRequest } from '../../../services/api/hooks/useRequest';
import { OpenLibraryError } from '../../../services/api/utils/client';
import type { Book } from '../../../types/book';
import type { RequestState } from '../../../types/request';
import { compactBook } from '../../../utils/book';
import {
  toBookEdition,
  toBookMatch,
  toBookWork,
} from '../dto/book-details-dto';
import type {
  BookDetails,
  BookEdition,
  BookMatch,
  BookWork,
  Part,
} from '../types';

/** Most subject chips shown. */
const MAX_SUBJECTS = 6;

/** Longer subjects are catalog phrases, not tags: they are left out. */
const MAX_SUBJECT_LENGTH = 32;

/**
 * Loads Book details. The snapshot shows at once. Then, independently:
 * - `/works/{workId}.json` for the summary and the subjects;
 * - `/search.json?q=key:/works/{workId}`, which completes the snapshot and names the edition;
 * - that edition with `/books/{editionId}.json`, or the first one of `/works/{workId}/editions.json`
 *   when Search names none;
 * - `/authors/{authorId}.json`, only when no author name is known.
 */
export function useBookDetails(snapshot: Book): BookDetails {
  const workId = snapshot.workId;
  const work = useRequest(`work:${workId}`, () =>
    api.works.get(workId).then(toBookWork),
  );
  const search = useRequest(`work-search:${workId}`, () =>
    api.works.searchResult(workId).then(toBookMatch),
  );

  // Search does not know the work: the edition comes from the editions list, the snapshot stays.
  const searchMissing =
    search.status === 'error' && search.error?.isNotFound === true;
  const searchDone = search.status === 'success' || searchMissing;
  const found = search.status === 'success' ? search.data : undefined;

  const edition = useRequest(searchDone ? `edition:${workId}` : null, () =>
    loadEdition(workId, found?.editionId),
  );

  const book = completeBook(snapshot, found?.book);
  const authorId = book.authorId ?? work.data?.authorId;
  if (authorId !== undefined && book.authorId === undefined)
    book.authorId = authorId;

  // No name in the snapshot nor in Search: ask the author record, once Search has answered.
  const needsAuthor =
    book.author === undefined &&
    authorId !== undefined &&
    search.status !== 'loading';
  const author = useRequest(needsAuthor ? `author:${authorId}` : null, () =>
    api.authors.get(authorId!).then((record) => record.name ?? null),
  );
  if (book.author === undefined && typeof author.data === 'string')
    book.author = author.data;

  return {
    book,
    author: authorPart(book, search, work, author),
    year: yearPart(book, search, work),
    rating: ratingPart(book, search),
    work,
    subjects: pickSubjects(work.data?.subjects),
    edition: editionPart(search, searchMissing, edition),
  };
}

async function loadEdition(
  workId: string,
  editionId: string | undefined,
): Promise<BookEdition | null> {
  const first = () =>
    api.works
      .firstEdition(workId)
      .then((edition) => (edition === null ? null : toBookEdition(edition)));
  if (editionId === undefined) return first();
  try {
    return toBookEdition(await api.editions.get(editionId));
  } catch (error) {
    // The edition Search named was removed or merged: take the first edition of the work.
    if (error instanceof OpenLibraryError && error.kind === 'not-found')
      return first();
    throw error;
  }
}

/** The fields of the previous screen first, then the Search fields it lacks. The rating stays a pair. */
function completeBook(snapshot: Book, found: Book | undefined): Book {
  const book = compactBook(snapshot);
  if (found === undefined) return book;
  book.author ??= found.author;
  book.authorId ??= found.authorId;
  book.coverId ??= found.coverId;
  book.firstPublishYear ??= found.firstPublishYear;
  book.editionCount ??= found.editionCount;
  if (book.ratingsCount === undefined && found.ratingsCount !== undefined) {
    book.ratingsCount = found.ratingsCount;
    book.ratingsAverage = found.ratingsAverage;
  }
  return book;
}

function authorPart(
  book: Book,
  search: RequestState<BookMatch>,
  work: RequestState<BookWork>,
  author: RequestState<string | null>,
): Part<string> {
  if (book.author !== undefined) return { status: 'ready', value: book.author };
  const pending =
    search.status === 'loading' ||
    author.status === 'loading' ||
    // The author id can still come from the work.
    (book.authorId === undefined && work.status === 'loading');
  return pending
    ? { status: 'loading' }
    : { status: 'ready', value: undefined };
}

function yearPart(
  book: Book,
  search: RequestState<BookMatch>,
  work: RequestState<BookWork>,
): Part<number> {
  if (book.firstPublishYear !== undefined)
    return { status: 'ready', value: book.firstPublishYear };
  const workYear = work.data?.firstPublishYear;
  if (search.status === 'loading') return { status: 'loading' };
  if (workYear !== undefined) return { status: 'ready', value: workYear };
  if (work.status === 'loading') return { status: 'loading' };
  return { status: 'ready', value: undefined };
}

/**
 * The snapshot rating, else the Search one. A snapshot without a rating waits for Search: it may
 * be incomplete. When Search fails too, the line is hidden: "No ratings yet" is not known.
 */
function ratingPart(
  book: Book,
  search: RequestState<BookMatch>,
): BookDetails['rating'] {
  if (book.ratingsCount !== undefined && book.ratingsAverage !== undefined)
    return {
      status: 'ready',
      value: { average: book.ratingsAverage, count: book.ratingsCount },
    };
  if (search.status === 'loading') return { status: 'loading' };
  if (search.status === 'success') return { status: 'ready', value: null };
  return { status: 'ready', value: undefined };
}

function editionPart(
  search: RequestState<BookMatch>,
  searchMissing: boolean,
  edition: RequestState<BookEdition | null>,
): Part<BookEdition> {
  if (search.status === 'error' && !searchMissing)
    return { status: 'error', error: search.error!, retry: search.retry };
  if (edition.status === 'error')
    return { status: 'error', error: edition.error!, retry: edition.retry };
  if (edition.status === 'success')
    return { status: 'ready', value: edition.data ?? undefined };
  return { status: 'loading' };
}

/**
 * Subjects for the chips: no `nyt:…`, `award:…` or other `prefix:value` tags, no long catalog
 * phrases, no duplicates, at most `MAX_SUBJECTS`, in Open Library order.
 */
export function pickSubjects(subjects: string[] | undefined): string[] {
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const raw of subjects ?? []) {
    const subject = raw.trim();
    const key = subject.toLowerCase();
    if (
      subject === '' ||
      subject.includes(':') ||
      subject.length > MAX_SUBJECT_LENGTH ||
      seen.has(key)
    )
      continue;
    seen.add(key);
    kept.push(subject.charAt(0).toUpperCase() + subject.slice(1));
    if (kept.length === MAX_SUBJECTS) break;
  }
  return kept;
}
