import type {
  AuthorDetails,
  AuthorSummary,
  BookSnapshot,
  BookSummary,
  EditionDetails,
  WorkDetails,
} from './types';

// --- Identifiers ------------------------------------------------------------------------------

/**
 * `OL…W`, `OL…M` or `OL…A` from a key with or without its prefix: `/works/OL45883W`,
 * `works/OL45883W` and `OL45883W` all give `OL45883W`. `undefined` when the key has another form.
 */
function olid(key: unknown, suffix: 'W' | 'M' | 'A'): string | undefined {
  if (typeof key !== 'string') return undefined;
  const id = key.slice(key.lastIndexOf('/') + 1);
  return new RegExp(`^OL\\d+${suffix}$`).test(id) ? id : undefined;
}

/** `OL…W` from `/works/OL…W` or `OL…W`. */
export function toWorkId(key: unknown): string | undefined {
  return olid(key, 'W');
}

/** `OL…M` from `/books/OL…M` or `OL…M`. */
export function toEditionId(key: unknown): string | undefined {
  return olid(key, 'M');
}

/** `OL…A` from `/authors/OL…A` or `OL…A`. */
export function toAuthorId(key: unknown): string | undefined {
  return olid(key, 'A');
}

// --- Field readers: a wrong type reads as missing ---------------------------------------------

type Raw = Record<string, unknown>;

function isRecord(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function strings(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const list = value.filter(
    (item): item is string => typeof item === 'string' && item.trim() !== '',
  );
  return list.length > 0 ? list : undefined;
}

function numbers(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  // Open Library uses -1 for a removed cover.
  const list = value.filter(
    (item): item is number => typeof item === 'number' && item > 0,
  );
  return list.length > 0 ? list : undefined;
}

/** `description` and `bio` are text, or an object with `value`. */
function text(value: unknown): string | undefined {
  if (isRecord(value)) return str(value.value);
  return str(value);
}

function defined<T>(list: (T | undefined)[]): T[] | undefined {
  const kept = list.filter((item): item is T => item !== undefined);
  return kept.length > 0 ? kept : undefined;
}

// --- Documents --------------------------------------------------------------------------------

/** A `docs` entry of `/search.json`. `undefined` without a valid work key or a title. */
export function toBookSummary(doc: unknown): BookSummary | undefined {
  if (!isRecord(doc)) return undefined;
  const workId = toWorkId(doc.key);
  const title = str(doc.title);
  if (workId === undefined || title === undefined) return undefined;
  const authorNames = strings(doc.author_name);
  const authorIds = defined(
    (Array.isArray(doc.author_key) ? doc.author_key : []).map(toAuthorId),
  );
  const coverId = num(doc.cover_i);
  const ratingsCount = num(doc.ratings_count);
  const ratingsAverage = num(doc.ratings_average);
  const rated =
    ratingsCount !== undefined &&
    ratingsCount > 0 &&
    ratingsAverage !== undefined;
  return {
    workId,
    title,
    author: authorNames?.[0],
    authorId: authorIds?.[0],
    authorNames,
    authorIds,
    coverId: coverId !== undefined && coverId > 0 ? coverId : undefined,
    firstPublishYear: num(doc.first_publish_year),
    editionCount: num(doc.edition_count),
    ratingsAverage: rated ? ratingsAverage : undefined,
    ratingsCount: rated ? ratingsCount : undefined,
    subjects: strings(doc.subject),
  };
}

/** The fields a favorite and Book details keep, without `undefined` keys. */
export function toSnapshot(book: BookSnapshot): BookSnapshot {
  const snapshot: BookSnapshot = { workId: book.workId, title: book.title };
  if (book.author !== undefined) snapshot.author = book.author;
  if (book.authorId !== undefined) snapshot.authorId = book.authorId;
  if (book.coverId !== undefined) snapshot.coverId = book.coverId;
  if (book.firstPublishYear !== undefined)
    snapshot.firstPublishYear = book.firstPublishYear;
  if (book.ratingsCount !== undefined && book.ratingsAverage !== undefined) {
    snapshot.ratingsCount = book.ratingsCount;
    snapshot.ratingsAverage = book.ratingsAverage;
  }
  if (book.editionCount !== undefined)
    snapshot.editionCount = book.editionCount;
  return snapshot;
}

/** `/works/{workId}.json`. */
export function toWorkDetails(
  body: unknown,
  workId: string,
): WorkDetails | undefined {
  if (!isRecord(body)) return undefined;
  const authors = Array.isArray(body.authors) ? body.authors : [];
  return {
    workId: toWorkId(body.key) ?? workId,
    title: str(body.title),
    description: text(body.description),
    subjects: strings(body.subjects),
    coverIds: numbers(body.covers),
    // Each entry is `{ author: { key } }`, sometimes `{ key }`.
    authorIds: defined(
      authors.map((entry) =>
        isRecord(entry)
          ? toAuthorId(isRecord(entry.author) ? entry.author.key : entry.key)
          : undefined,
      ),
    ),
    firstPublishDate: str(body.first_publish_date),
  };
}

/** `/books/{editionId}.json`, or an `entries` item of `/works/{workId}/editions.json`. */
export function toEditionDetails(body: unknown): EditionDetails | undefined {
  if (!isRecord(body)) return undefined;
  const editionId = toEditionId(body.key);
  if (editionId === undefined) return undefined;
  const languages = Array.isArray(body.languages) ? body.languages : [];
  return {
    editionId,
    title: str(body.title),
    publishers: strings(body.publishers),
    // Each entry is `{ key: '/languages/fre' }`.
    languageCodes: defined(
      languages.map((entry) => {
        if (!isRecord(entry) || typeof entry.key !== 'string') return undefined;
        return str(entry.key.slice(entry.key.lastIndexOf('/') + 1));
      }),
    ),
    numberOfPages: num(body.number_of_pages),
    isbn13: strings(body.isbn_13),
    isbn10: strings(body.isbn_10),
    publishDate: str(body.publish_date),
  };
}

/** `/authors/{authorId}.json`. */
export function toAuthorDetails(
  body: unknown,
  authorId: string,
): AuthorDetails | undefined {
  if (!isRecord(body)) return undefined;
  return {
    authorId: toAuthorId(body.key) ?? authorId,
    name: str(body.name) ?? str(body.personal_name),
    birthDate: str(body.birth_date),
    deathDate: str(body.death_date),
    bio: text(body.bio),
    photoIds: numbers(body.photos),
  };
}

/** A `docs` entry of `/search/authors.json`. `undefined` without a key or a name. */
export function toAuthorSummary(doc: unknown): AuthorSummary | undefined {
  if (!isRecord(doc)) return undefined;
  const authorId = toAuthorId(doc.key);
  const name = str(doc.name);
  if (authorId === undefined || name === undefined) return undefined;
  return {
    authorId,
    name,
    birthDate: str(doc.birth_date),
    deathDate: str(doc.death_date),
    topWork: str(doc.top_work),
    workCount: num(doc.work_count),
  };
}

/** `numFound`, or `num_found`. */
export function readTotal(body: unknown): number | undefined {
  if (!isRecord(body)) return undefined;
  return num(body.numFound) ?? num(body.num_found);
}

/** `docs`, or an empty list. */
export function readDocs(body: unknown): unknown[] {
  return isRecord(body) && Array.isArray(body.docs) ? body.docs : [];
}

/** `entries`, or an empty list. */
export function readEntries(body: unknown): unknown[] {
  return isRecord(body) && Array.isArray(body.entries) ? body.entries : [];
}

/** The first edition key inside a search doc asked with `fields=editions,editions.key`. */
export function readFirstEditionId(doc: unknown): string | undefined {
  if (!isRecord(doc) || !isRecord(doc.editions)) return undefined;
  const docs = doc.editions.docs;
  if (!Array.isArray(docs)) return undefined;
  const first: unknown = docs[0];
  return isRecord(first) ? toEditionId(first.key) : undefined;
}
