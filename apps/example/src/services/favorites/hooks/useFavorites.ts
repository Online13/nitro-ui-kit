import {
  useCallback,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import { favoritesStore } from '../favorites-store';
import { toggleFavorite } from '../toggle-favorite';
import type { Book } from '../../../types/book';

/** The favorites, most recently added first. Re-renders on each change. */
export function useFavorites(): readonly Book[] {
  favoritesStore.load();
  return useSyncExternalStore(
    favoritesStore.subscribe,
    favoritesStore.getSnapshot,
  );
}

/** Whether this work is a favorite. Re-renders when it changes. */
export function useIsFavorite(workId: string): boolean {
  favoritesStore.load();
  return useSyncExternalStore(favoritesStore.subscribe, () =>
    favoritesStore.getSnapshot().some((book) => book.workId === workId),
  );
}

/**
 * Reads and toggles the favorite state of one book. `toggle` saves the snapshot it gets now, and
 * confirms the change with a toast.
 */
export function useFavorite(book: Book): {
  isFavorite: boolean;
  toggle: () => void;
} {
  const favorite = useIsFavorite(book.workId);
  // `toggle` stays the same function and saves the latest `book`.
  const latest = useRef(book);
  useLayoutEffect(() => {
    latest.current = book;
  });
  const toggle = useCallback(() => {
    toggleFavorite(latest.current);
  }, []);
  return { isFavorite: favorite, toggle };
}
