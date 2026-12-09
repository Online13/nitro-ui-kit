import { useSyncExternalStore } from 'react';
import { defaultSearchFilters, type SearchFilters } from '../data/search';

/**
 * Shared Search state, outside the navigation:
 * - The applied filters. Filters and sort gets a copy as its route param (a draft), and
 *   "Show results" calls `applySearchFilters(draft)` then goes back. Search reads them with
 *   `useSearchFilters()` and restarts at page 1 when they change.
 * - Focus requests. Discover's field calls `requestSearchFocus()` and opens the Search tab. Search
 *   focuses its field when `useSearchFocusRequest()` changes.
 * In memory only: lost when the app process ends.
 */

let filters: SearchFilters = defaultSearchFilters;
let focusRequest = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  for (const listener of listeners) listener();
}

/** The applied Search filters. Not a hook: for event handlers. */
export function getSearchFilters(): SearchFilters {
  return filters;
}

/** Replaces the applied filters. Search restarts at page 1. */
export function applySearchFilters(next: SearchFilters): void {
  filters = next;
  notify();
}

/** The applied Search filters. Re-renders when they change. */
export function useSearchFilters(): SearchFilters {
  return useSyncExternalStore(subscribe, getSearchFilters);
}

/** Asks Search to focus its field. Call it, then open the Search tab. */
export function requestSearchFocus(): void {
  focusRequest += 1;
  notify();
}

/** A number that changes with each focus request. 0: none yet. */
export function useSearchFocusRequest(): number {
  return useSyncExternalStore(subscribe, () => focusRequest);
}
