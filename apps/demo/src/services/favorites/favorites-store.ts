import { appStorage } from '../storage/app-storage';
import type { Book } from '../../types/book';
import { compactBook } from '../../utils/book';

/**
 * The favorites: snapshots keyed by `workId`, saved on the device. One store in memory, shared by
 * every screen, written through to storage on each change. When storage fails, the favorites
 * still work for the session. The hooks are in `hooks/useFavorites.ts`.
 */

export const favoritesStore = {
  load,
  read,
  isFavorite,
  add,
  remove,
  toggle,
  subscribe,
  getSnapshot,
};

const FAVORITES_KEY = 'favorites';

/** Most recently added first. Replaced, never mutated, on each change. */
let favorites: readonly Book[] = [];
let loaded = false;
const listeners = new Set<() => void>();

/**
 * Reads the saved favorites once. Later calls do nothing. Returns false when storage could not be
 * read: the app then starts with no favorites. Never throws.
 */
function load(): boolean {
  if (loaded) return true;
  loaded = true;
  const raw = appStorage.readString(FAVORITES_KEY);
  if (raw === undefined) return true;
  try {
    const parsed: unknown = JSON.parse(raw);
    favorites = Array.isArray(parsed)
      ? parsed.map(readSnapshot).filter((book) => book !== undefined)
      : [];
    // No notify: every reader calls load() before it reads, so none has an older list.
    return true;
  } catch (error) {
    console.warn('Shelfmark could not read the saved favorites:', error);
    return false;
  }
}

/** A stored snapshot, checked field by field. */
function readSnapshot(value: unknown): Book | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const entry = value as Record<string, unknown>;
  if (typeof entry.workId !== 'string' || typeof entry.title !== 'string')
    return undefined;
  const text = (field: unknown) =>
    typeof field === 'string' ? field : undefined;
  const number = (field: unknown) =>
    typeof field === 'number' && Number.isFinite(field) ? field : undefined;
  return compactBook({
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

function save(next: readonly Book[]) {
  favorites = next;
  notify();
  appStorage.write(FAVORITES_KEY, JSON.stringify(next));
}

/** Calls `listener` on each change. Returns the function that stops it. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The favorites in memory, without loading them: the snapshot of `useSyncExternalStore`. */
function getSnapshot(): readonly Book[] {
  return favorites;
}

/** The favorites, most recently added first. Not a hook: for event handlers. */
function read(): readonly Book[] {
  load();
  return favorites;
}

function isFavorite(workId: string): boolean {
  return read().some((book) => book.workId === workId);
}

/** Saves the book. Only the snapshot fields are kept. Already a favorite: the snapshot is updated in place. */
function add(book: Book): void {
  const current = read();
  const snapshot = compactBook(book);
  const index = current.findIndex((item) => item.workId === book.workId);
  if (index === -1) save([snapshot, ...current]);
  else save(current.map((item, at) => (at === index ? snapshot : item)));
}

function remove(workId: string): void {
  const current = read();
  if (current.some((book) => book.workId === workId))
    save(current.filter((book) => book.workId !== workId));
}

/** Adds or removes the book. Returns true when the book is now a favorite. */
function toggle(book: Book): boolean {
  if (isFavorite(book.workId)) {
    remove(book.workId);
    return false;
  }
  add(book);
  return true;
}
