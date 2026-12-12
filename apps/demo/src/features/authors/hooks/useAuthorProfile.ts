import { api } from '../../../services/api/open-library-api';
import { useRequest } from '../../../services/api/hooks/useRequest';
import type { RequestState } from '../../../types/request';
import { toAuthorProfile } from '../dto/author-dto';
import type { AuthorProfile } from '../types';

/** The profile of one author: name, years, biography and photo. */
export function useAuthorProfile(
  authorId: string,
): RequestState<AuthorProfile> {
  return useRequest(`author:${authorId}`, () =>
    api.authors.get(authorId).then(toAuthorProfile),
  );
}
