/** The profile of an author, as Author profile shows it. */
export interface AuthorProfile {
  name?: string;
  /** "1920 – 1986", "Born 1920", "Died 1986". */
  years?: string;
  /** Plain text. */
  bio?: string;
  /** The first photo of the author. */
  photoId?: number;
}
