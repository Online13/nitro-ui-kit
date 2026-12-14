import { buildUrl, getJson, OpenLibraryError } from '../utils/client';
import { toEditionResponse } from '../utils/normalize';
import type { EditionResponse } from '../types';

export const editionsApi = { get };

/** `GET /books/{editionId}.json`: publishers, languages, pages, ISBN. */
async function get(editionId: string): Promise<EditionResponse> {
  const url = buildUrl(`/books/${editionId}.json`);
  const edition = toEditionResponse(await getJson<unknown>(url));
  if (edition === undefined)
    throw new OpenLibraryError('invalid-response', url);
  return edition;
}
