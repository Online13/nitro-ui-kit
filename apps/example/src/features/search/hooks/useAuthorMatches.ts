import { api } from '../../../services/api/open-library-api';
import { useRequest } from '../../../services/api/hooks/useRequest';
import type { RequestState } from '../../../types/request';
import { toAuthorMatch } from '../dto/author-match-dto';
import type { AuthorMatch } from '../types';

/**
 * The authors that match the typed text, in Open Library order. Empty text sends no request. It
 * has its own request, without the book filters.
 */
export function useAuthorMatches(text: string): RequestState<AuthorMatch[]> {
  return useRequest(text === '' ? null : `authors:${text}`, () =>
    api.authors.search(text).then((authors) => authors.map(toAuthorMatch)),
  );
}
