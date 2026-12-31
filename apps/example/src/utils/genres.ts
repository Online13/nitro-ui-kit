/**
 * The genres of Explore, a local list: label, and the catalog subject term that Subject and the
 * Search filter query with `subject:"{term}"`. Each term was checked on Open Library.
 */
export interface Genre {
  label: string;
  /** Catalog subject term. */
  subject: string;
}

/** In the order of Explore. */
export const genres: readonly Genre[] = [
  { label: 'Fiction', subject: 'fiction' },
  { label: 'Fantasy', subject: 'fantasy' },
  { label: 'Romance', subject: 'romance' },
  { label: 'History', subject: 'history' },
  { label: 'Science fiction', subject: 'science fiction' },
  { label: 'Mystery', subject: 'mystery' },
  { label: 'Poetry', subject: 'poetry' },
  { label: 'Biographies', subject: 'biography' },
];

/** The subjects offered by the filters sheet, in its order: the first five genres. */
export const filterSubjects: readonly Genre[] = genres.slice(0, 5);

/**
 * Label of a subject term: the genre label, or the term with a capital first letter, for a
 * subject that is not a genre ("ecology" gives "Ecology").
 */
export function genreLabel(subject: string): string {
  const genre = genres.find((item) => item.subject === subject);
  if (genre !== undefined) return genre.label;
  return subject.charAt(0).toUpperCase() + subject.slice(1);
}
