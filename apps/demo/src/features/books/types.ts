import type { Book } from '../../types/book';
import type { RequestError, RequestState } from '../../types/request';

/** The work of a book, for Book details. */
export interface BookWork {
  /** The summary, as plain text. */
  description?: string;
  subjects?: string[];
  /** First author of the work, `OL…A`. */
  authorId?: string;
  firstPublishYear?: number;
}

/** The one edition Book details shows: the first value of each field. */
export interface BookEdition {
  publisher?: string;
  /** MARC language code, for example `fre`. See `languageName()`. */
  languageCode?: string;
  pages?: number;
  /** Without hyphens. ISBN-13 when the edition has one, else ISBN-10. */
  isbn?: string;
}

/** What Search knows of a work: the book fields and the edition it names. */
export interface BookMatch {
  book: Book;
  /** `OL…M`. */
  editionId?: string;
}

/** A part of the page: loading, loaded (the value can be missing), or failed. */
export type Part<T> =
  | { status: 'loading' }
  | { status: 'ready'; value: T | undefined }
  | { status: 'error'; error: RequestError; retry: () => void };

export interface BookDetails {
  /** The book of the previous screen, completed by Search when it lacks a field. */
  book: Book;
  /** First author name. */
  author: Part<string>;
  /** First publication year. */
  year: Part<number>;
  /** `null`: the book has no rating yet. */
  rating: Part<{ average: number; count: number } | null>;
  /** The work: its summary. */
  work: RequestState<BookWork>;
  /** The subjects of the work, without the `nyt:…` and `award:…` tags, at most 6. */
  subjects: string[];
  /** The one edition shown. `ready` with no value: the work has no edition. */
  edition: Part<BookEdition>;
}
