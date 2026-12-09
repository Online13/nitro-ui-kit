import {
  useCallback,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from 'react';
import { toSnapshot } from '../data/normalize';
import type { BookSnapshot } from '../data/types';
import { readString, write } from './store';

/**
 * The favorites: snapshots keyed by `workId`, saved on the device. One store in memory, shared by
 * every screen, written through to storage on each change. When storage fails, the favorites
 * still work for the session.
 */

const FAVORITES_KEY = 'favorites';

/** Most recently added first. Replaced, never mutated, on each change. */
let favorites: readonly BookSnapshot[] = [];
let loaded = false;
const listeners = new Set<() => void>();

/**
 * Reads the saved favorites once. Later calls do nothing. Returns false when storage could not be
 * read: the app then starts with no favorites. Never throws.
 */
export function loadFavorites(): boolean {
  if (loaded) return true;
  loaded = true;
  const raw = readString(FAVORITES_KEY);
  if (raw === undefined) return true;
  try {
    const parsed: unknown = JSON.parse(raw);
    favorites = Array.isArray(parsed)
      ? parsed.map(readSnapshot).filter((book) => book !== undefined)
      : [];
    // No notify: every reader calls loadFavorites() before it reads, so none has an older list.
    return true;
  } catch (error) {
    console.warn('Shelfmark could not read the saved favorites:', error);
    return false;
  }
}

/** A stored snapshot, checked field by field. */
function readSnapshot(value: unknown): BookSnapshot | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const entry = value as Record<string, unknown>;
  if (typeof entry.workId !== 'string' || typeof entry.title !== 'string')
    return undefined;
  const text = (field: unknown) =>
    typeof field === 'string' ? field : undefined;
  const number = (field: unknown) =>
    typeof field === 'number' && Number.isFinite(field) ? field : undefined;
  return toSnapshot({
    workId: entry.workId,
    title: entry.title,
    author: text(entry.author),
    authorId: text(entry.authorId),
    coverId: number(entry.coverId),
    firstPublishYear: number(entry.firstPublishYear),
    ratingsAverage: number(entry.ratingsAverage),
    ratingsCount: number(entry.ratingsCount),
    editionCount: number(entry.editionCount),
  });
}

function notify() {
  for (const listener of listeners) listener();
}

function save(next: readonly BookSnapshot[]) {
  favorites = next;
  notify();
  write(FAVORITES_KEY, JSON.stringify(next));
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getFavorites(): readonly BookSnapshot[] {
  return favorites;
}

/** The favorites, most recently added first. Not a hook: for event handlers. */
export function readFavorites(): readonly BookSnapshot[] {
  loadFavorites();
  return favorites;
}

export function isFavorite(workId: string): boolean {
  return readFavorites().some((book) => book.workId === workId);
}

/** Saves the book. Only the snapshot fields are kept. Already a favorite: the snapshot is updated in place. */
export function addFavorite(book: BookSnapshot): void {
  const current = readFavorites();
  const snapshot = toSnapshot(book);
  const index = current.findIndex((item) => item.workId === book.workId);
  if (index === -1) save([snapshot, ...current]);
  else save(current.map((item, at) => (at === index ? snapshot : item)));
}

export function removeFavorite(workId: string): void {
  const current = readFavorites();
  if (current.some((book) => book.workId === workId))
    save(current.filter((book) => book.workId !== workId));
}

/** Adds or removes the book. Returns true when the book is now a favorite. */
export function toggleFavorite(book: BookSnapshot): boolean {
  if (isFavorite(book.workId)) {
    removeFavorite(book.workId);
    return false;
  }
  addFavorite(book);
  return true;
}

/** The favorites, most recently added first. Re-renders on each change. */
export function useFavorites(): readonly BookSnapshot[] {
  loadFavorites();
  return useSyncExternalStore(subscribe, getFavorites);
}

/** Whether this work is a favorite. Re-renders when it changes. */
export function useIsFavorite(workId: string): boolean {
  loadFavorites();
  return useSyncExternalStore(subscribe, () =>
    favorites.some((book) => book.workId === workId),
  );
}

/** Reads and toggles the favorite state of one book. `toggle` saves the snapshot it gets now. */
export function useFavorite(book: BookSnapshot): {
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
