import { useSyncExternalStore } from 'react';
import type { IconSource } from '../../lib/theme/types';
import secretGarden from '../../assets/images/secret-garden.jpg';
import treasureIsland from '../../assets/images/treasure-island.jpg';

export interface Book {
  title: string;
  author: string;
  cover: Exclude<IconSource, { sfSymbol: string }>;
}

/** The books of the demo, in the order of the shelf. */
const allBooks: readonly Book[] = [
  {
    title: 'Treasure Island',
    author: 'Robert Louis Stevenson',
    cover: treasureIsland,
  },
  {
    title: 'The Secret Garden',
    author: 'Frances Hodgson Burnett',
    cover: secretGarden,
  },
];

let books = allBooks;
const listeners = new Set<() => void>();

function setBooks(next: readonly Book[]) {
  books = next;
  for (const listener of [...listeners]) listener();
}

/**
 * The books to remove in the Snackbar screen. They are outside React, as the data of an app: "Undo"
 * puts a book back also when the screen is left.
 */
export const shelf = {
  remove: (book: Book) => setBooks(books.filter((other) => other !== book)),
  /** Puts a book back at its place. */
  restore: (book: Book) =>
    setBooks(
      allBooks.filter((other) => other === book || books.includes(other)),
    ),
  restoreAll: () => setBooks(allBooks),
};

/** The books on the shelf. */
export function useShelf(): readonly Book[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => books,
  );
}
