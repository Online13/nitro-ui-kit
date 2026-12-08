/** Mock data of the demo library: public-domain books, served with a simulated delay. */

export interface Book {
  id: string;
  title: string;
  author: string;
  /** Year of first publication. Sorts the library by Latest. */
  year: number;
  /** Higher is more popular. Sorts the library by Popular. */
  popularity: number;
  description: string;
  tags: string[];
}

/** Simulated network delay of `loadBooks`, in milliseconds. */
export const LOADING_DELAY_MS = 1500;

const books: Book[] = [
  {
    id: 'pride-and-prejudice',
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    year: 1813,
    popularity: 98,
    description:
      'Elizabeth Bennet meets the proud Mr. Darcy, and both have to get past their first judgments of each other.',
    tags: ['Romance', 'Classic', 'Satire'],
  },
  {
    id: 'frankenstein',
    title: 'Frankenstein',
    author: 'Mary Shelley',
    year: 1818,
    popularity: 91,
    description:
      'Victor Frankenstein gives life to a creature, then abandons it, and the creature comes back to ask for its due.',
    tags: ['Gothic', 'Science fiction', 'Classic'],
  },
  {
    id: 'jane-eyre',
    title: 'Jane Eyre',
    author: 'Charlotte Brontë',
    year: 1847,
    popularity: 86,
    description:
      'An orphan becomes a governess at Thornfield Hall, where she falls for its master and uncovers what the house hides.',
    tags: ['Romance', 'Gothic', 'Classic'],
  },
  {
    id: 'wuthering-heights',
    title: 'Wuthering Heights',
    author: 'Emily Brontë',
    year: 1847,
    popularity: 80,
    description:
      'On the Yorkshire moors, the love between Catherine and Heathcliff turns into a revenge that spans two generations.',
    tags: ['Romance', 'Gothic'],
  },
  {
    id: 'moby-dick',
    title: 'Moby-Dick',
    author: 'Herman Melville',
    year: 1851,
    popularity: 77,
    description:
      'Ishmael signs on the whaler Pequod, whose captain Ahab hunts the white whale that took his leg.',
    tags: ['Adventure', 'Sea', 'Classic'],
  },
  {
    id: 'great-expectations',
    title: 'Great Expectations',
    author: 'Charles Dickens',
    year: 1861,
    popularity: 74,
    description:
      'Pip, a poor orphan, receives a fortune from an unknown benefactor and learns what it costs to become a gentleman.',
    tags: ['Coming of age', 'Classic'],
  },
  {
    id: 'alice-in-wonderland',
    title: "Alice's Adventures in Wonderland",
    author: 'Lewis Carroll',
    year: 1865,
    popularity: 89,
    description:
      'Alice follows a white rabbit down a hole into a world of riddles, croquet matches and an angry queen.',
    tags: ['Fantasy', 'Children', 'Classic'],
  },
  {
    id: 'treasure-island',
    title: 'Treasure Island',
    author: 'Robert Louis Stevenson',
    year: 1883,
    popularity: 72,
    description:
      "Young Jim Hawkins finds a pirate's map and sails for buried treasure with the charming cook Long John Silver.",
    tags: ['Adventure', 'Sea', 'Children'],
  },
  {
    id: 'dorian-gray',
    title: 'The Picture of Dorian Gray',
    author: 'Oscar Wilde',
    year: 1890,
    popularity: 84,
    description:
      'Dorian Gray stays young and handsome while his portrait ages and records every one of his sins.',
    tags: ['Gothic', 'Philosophy', 'Classic'],
  },
  {
    id: 'sherlock-holmes',
    title: 'The Adventures of Sherlock Holmes',
    author: 'Arthur Conan Doyle',
    year: 1892,
    popularity: 93,
    description:
      'Twelve cases of the detective Sherlock Holmes, told by his friend Dr. Watson.',
    tags: ['Mystery', 'Short stories'],
  },
  {
    id: 'time-machine',
    title: 'The Time Machine',
    author: 'H. G. Wells',
    year: 1895,
    popularity: 79,
    description:
      'A Victorian inventor travels to the year 802,701 and finds humanity split into two species.',
    tags: ['Science fiction', 'Classic'],
  },
  {
    id: 'dracula',
    title: 'Dracula',
    author: 'Bram Stoker',
    year: 1897,
    popularity: 88,
    description:
      'Told in letters and diaries: Count Dracula leaves Transylvania for England, and a small group sets out to stop him.',
    tags: ['Horror', 'Gothic', 'Classic'],
  },
];

/** Every book of the library, after `LOADING_DELAY_MS`. */
export function loadBooks(): Promise<Book[]> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(books), LOADING_DELAY_MS);
  });
}

/** The book with this id, or `undefined`. */
export function getBook(id: string): Book | undefined {
  return books.find((book) => book.id === id);
}

/** Simulated network delay of `addBook`, in milliseconds. */
export const ADDING_DELAY_MS = 1200;

/** Ids of the books added by the reader, kept in memory until the app restarts. */
const added = new Set<string>();

export function isBookAdded(id: string): boolean {
  return added.has(id);
}

/** Adds the book to the reader's books, after `ADDING_DELAY_MS`. */
export function addBook(id: string): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      added.add(id);
      resolve();
    }, ADDING_DELAY_MS);
  });
}
