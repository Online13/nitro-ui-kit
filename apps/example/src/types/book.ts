/**
 * A book as the app shows it in a list, passes to Book details and stores as a favorite. Only
 * `workId` and `title` are required. A missing field stays absent: no value is invented.
 */
export interface Book {
  /** `OL…W`. */
  workId: string;
  title: string;
  /** First author name. */
  author?: string;
  /** First author, `OL…A`. */
  authorId?: string;
  coverId?: number;
  firstPublishYear?: number;
  /** Set only with `ratingsCount`. */
  ratingsAverage?: number;
  /** Set only when above 0: no count means "No ratings yet". */
  ratingsCount?: number;
  editionCount?: number;
}
