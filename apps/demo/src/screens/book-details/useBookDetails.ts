import type { OpenLibraryError } from '../../data/client';
import { yearOf } from '../../data/format';
import { useRequest, type RequestState } from '../../data/hooks';
import {
  getAuthor,
  getEdition,
  getFirstEdition,
  getWork,
  getWorkSearchResult,
} from '../../data/openLibrary';
import type {
  BookSnapshot,
  EditionDetails,
  WorkDetails,
  WorkSearchResult,
} from '../../data/types';

/** Most subject chips shown. */
const MAX_SUBJECTS = 6;

/** Longer subjects are catalog phrases, not tags: they are left out. */
const MAX_SUBJECT_LENGTH = 32;

/** A part of the page: loading, loaded (the value can be missing), or failed. */
export type Part<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T | undefined }
  | { status: 'error'; error: OpenLibraryError; retry: () => void };

export interface BookDetails {
  /** The snapshot of the previous screen, completed by Search when it lacks a field. */
  book: BookSnapshot;
  /** First author name. */
  author: Part<string>;
  /** First publication year. */
  year: Part<number>;
  /** `ratingsCount` is set only when the book has ratings. */
  rating: Part<{ average: number; count: number } | null>;
  /** `GET /works/{workId}.json`: summary and subjects. */
  work: RequestState<WorkDetails>;
  /** The subjects of the work, without the `nyt:…` and `award:…` tags, at most `MAX_SUBJECTS`. */
  subjects: string[];
  /** The one edition shown. `ready` with no value: the work has no edition. */
  edition: Part<EditionDetails>;
}

/**
 * Loads Book details. The snapshot shows at once. Then, independently:
 * - `/works/{workId}.json` for the summary and the subjects;
 * - `/search.json?q=key:/works/{workId}`, which completes the snapshot and names the edition;
 * - that edition with `/books/{editionId}.json`, or the first one of `/works/{workId}/editions.json`
 *   when Search names none;
 * - `/authors/{authorId}.json`, only when no author name is known.
 */
export function useBookDetails(snapshot: BookSnapshot): BookDetails {
  const workId = snapshot.workId;
  const work = useRequest(`work:${workId}`, () => getWork(workId));
  const search = useRequest(`work-search:${workId}`, () =>
    getWorkSearchResult(workId),
  );

  // Search does not know the work: the edition comes from the editions list, the snapshot stays.
  const searchMissing =
    search.status === 'error' && search.error?.kind === 'not-found';
  const searchDone = search.status === 'success' || searchMissing;
  const found = search.status === 'success' ? search.data : undefined;

  const edition = useRequest(searchDone ? `edition:${workId}` : null, () =>
    loadEdition(workId, found),
  );

  const book = completeSnapshot(snapshot, found?.book);
  const authorId = book.authorId ?? work.data?.authorIds?.[0];
  if (authorId !== undefined && book.authorId === undefined)
    book.authorId = authorId;

  // No name in the snapshot nor in Search: ask the author record, once Search has answered.
  const needsAuthor =
    book.author === undefined &&
    authorId !== undefined &&
    search.status !== 'loading';
  const author = useRequest(needsAuthor ? `author:${authorId}` : null, () =>
    getAuthor(authorId!),
  );
  if (book.author === undefined && author.data?.name !== undefined)
    book.author = author.data.name;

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
  found: WorkSearchResult | undefined,
): Promise<EditionDetails | null> {
  const editionId = found?.editionId;
  if (editionId === undefined) return getFirstEdition(workId);
  try {
    return await getEdition(editionId);
  } catch (error) {
    // The edition Search named was removed or merged: take the first edition of the work.
    if ((error as OpenLibraryError).kind === 'not-found')
      return getFirstEdition(workId);
    throw error;
  }
}

/** The snapshot fields first, then the Search fields it lacks. The rating stays a pair. */
function completeSnapshot(
  snapshot: BookSnapshot,
  found: BookSnapshot | undefined,
): BookSnapshot {
  const book: BookSnapshot = { ...snapshot };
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
  book: BookSnapshot,
  search: RequestState<WorkSearchResult>,
  work: RequestState<WorkDetails>,
  author: RequestState<{ name?: string }>,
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
  book: BookSnapshot,
  search: RequestState<WorkSearchResult>,
  work: RequestState<WorkDetails>,
): Part<number> {
  if (book.firstPublishYear !== undefined)
    return { status: 'ready', value: book.firstPublishYear };
  const workYear = yearOf(work.data?.firstPublishDate);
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
  book: BookSnapshot,
  search: RequestState<WorkSearchResult>,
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
  search: RequestState<WorkSearchResult>,
  searchMissing: boolean,
  edition: RequestState<EditionDetails | null>,
): Part<EditionDetails> {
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
