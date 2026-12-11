import { BOOK_FIELDS } from '../api-constants';
import { buildUrl, getJson, OpenLibraryError } from '../utils/client';
import {
  readDocs,
  readEntries,
  readFirstEditionId,
  toBookResponse,
  toEditionResponse,
  toWorkResponse,
} from '../utils/normalize';
import type {
  EditionResponse,
  WorkResponse,
  WorkSearchResponse,
} from '../types';

export const worksApi = { get, searchResult, firstEdition };

/** `GET /works/{workId}.json`: description, subjects, covers, author ids. */
async function get(workId: string): Promise<WorkResponse> {
  const url = buildUrl(`/works/${workId}.json`);
  const work = toWorkResponse(await getJson<unknown>(url), workId);
  if (work === undefined) throw new OpenLibraryError('invalid-response', url);
  return work;
}

/**
 * `GET /search.json?q=key:/works/{workId}&fields=F,editions,editions.key&limit=1`: the snapshot
 * fields of a work, and the first edition Search returns for it. Rejects with `not-found` when
 * Search does not know the work.
 */
async function searchResult(workId: string): Promise<WorkSearchResponse> {
  const url = buildUrl('/search.json', {
    q: `key:/works/${workId}`,
    fields: `${BOOK_FIELDS},editions,editions.key`,
    limit: 1,
  });
  const doc = readDocs(await getJson<unknown>(url))[0];
  const book = toBookResponse(doc);
  if (book === undefined) throw new OpenLibraryError('not-found', url);
  return { book, editionId: readFirstEditionId(doc) };
}

/**
 * `GET /works/{workId}/editions.json?limit=1`: the first edition of the work, with its details.
 * `null` when the work has no edition.
 */
async function firstEdition(workId: string): Promise<EditionResponse | null> {
  const body = await getJson<unknown>(
    buildUrl(`/works/${workId}/editions.json`, { limit: 1 }),
  );
  return toEditionResponse(readEntries(body)[0]) ?? null;
}
