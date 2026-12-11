import type { AuthorResponse } from '../../../services/api/types';
import type { AuthorProfile } from '../types';
import { lifeYears } from '../utils/format';

/** The author record, for Author profile: the years as one line, and the first photo. */
export function toAuthorProfile(author: AuthorResponse): AuthorProfile {
  return {
    name: author.name,
    years: lifeYears(author.birthDate, author.deathDate),
    bio: author.bio,
    // Open Library lists `-1` for a removed photo.
    photoId: author.photoIds?.find((id) => id > 0),
  };
}
