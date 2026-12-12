import type { AuthorSearchResponse } from '../../../services/api/types';
import type { AuthorMatch } from '../types';

/** An author of the authors search, for the author card. */
export function toAuthorMatch(author: AuthorSearchResponse): AuthorMatch {
  return { authorId: author.authorId, name: author.name };
}
