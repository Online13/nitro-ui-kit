import type { ImageLoader } from 'nitro-ui-renderer/hybrids';
import { api } from '../open-library-api';

/**
 * The image of a book cover, for the `image` prop of `Image`. `M` is about 180 px wide, `L` about
 * 500 px: pick the smallest one that covers the view. `undefined` without a cover id.
 */
export function useBookCoverImage(
  coverId: number | undefined,
  variant: 'M' | 'L',
): ImageLoader | undefined {
  return coverId === undefined ? undefined : api.covers.book(coverId, variant);
}

/** The photo of an author, for the `image` prop of `Image` or `Avatar`. `undefined` without a photo id. */
export function useAuthorPhotoImage(
  photoId: number | undefined,
): ImageLoader | undefined {
  return photoId === undefined ? undefined : api.covers.author(photoId);
}
