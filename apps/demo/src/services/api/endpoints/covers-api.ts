import { ImageLoader } from 'nitro-ui-renderer/hybrids';
import { USER_AGENT } from '../utils/client';

/** The image loaders: `api.covers.book(coverId, 'M')`, `api.covers.author(photoId)`. */
export const coversApi = { book, author };

/** Open Library serves covers and author photos from this host, not from the API host. */
const COVERS_ORIGIN = 'https://covers.openlibrary.org';

/**
 * The image variant Open Library serves. `M` is about 180 px wide, `L` about 500 px.
 * Pick the smallest one that covers the view in pixels.
 */
export type CoverVariant = 'M' | 'L';

/** One loader per image URL: views that show the same image share its bytes and its decode. */
const loaders = new Map<string, ImageLoader>();

/**
 * The loader of a remote image. The image is requested when a view first shows it. The request
 * does not go through the API rate limiter: the covers host has its own limits, and none for
 * images asked by ID. `default=false` makes a missing image a 404, which fails the load, so the
 * view stays empty and what is drawn under it shows.
 */
function remoteImage(path: string): ImageLoader {
  const url = `${COVERS_ORIGIN}${path}?default=false`;
  let loader = loaders.get(url);
  if (loader === undefined) {
    loader = new ImageLoader(async () => {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
      });
      if (response.ok === false) {
        throw new Error(`Could not load image (HTTP ${response.status})`);
      }
      return response.arrayBuffer();
    });
    loaders.set(url, loader);
  }
  return loader;
}

/** The cover of a book, from the `cover_i` of Search. */
function book(coverId: number, variant: CoverVariant): ImageLoader {
  return remoteImage(`/b/id/${coverId}-${variant}.jpg`);
}

/** The photo of an author, from the `photos` of the author. */
function author(photoId: number): ImageLoader {
  return remoteImage(`/a/id/${photoId}-M.jpg`);
}
