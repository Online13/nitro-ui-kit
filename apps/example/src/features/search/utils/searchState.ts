import { defaultSearchFilters } from './filters';
import type { SearchFilters, SearchSort } from '../../../types/search';

/**
 * Shared Search state, outside the navigation:
 * - The applied filters. The filters sheet edits a copy (a draft), and "Show results" calls
 *   `applySearchFilters(draft)` then closes the sheet. The sort of the results calls
 *   `applySearchSort(sort)`. Search reads them with `useSearchFilters()` and restarts at page 1
 *   when they change.
 * - Focus requests. Discover's field calls `requestSearchFocus()` and opens the Search tab. Search
 *   focuses its field when `useSearchFocusRequest()` changes.
 * In memory only: lost when the app process ends. The hooks are in `../hooks/useSearchState.ts`.
 */

let filters: SearchFilters = defaultSearchFilters;
let focusRequest = 0;
const listeners = new Set<() => void>();

/** Calls `listener` on each change. Returns the function that stops it. */
export function subscribeSearchState(listener: () => void): () => void {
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

/** Replaces the sort of the applied filters, and keeps the others. Search restarts at page 1. */
export function applySearchSort(sort: SearchSort): void {
  if (sort !== filters.sort) applySearchFilters({ ...filters, sort });
}

/** Asks Search to focus its field. Call it, then open the Search tab. */
export function requestSearchFocus(): void {
  focusRequest += 1;
  notify();
}

/** A number that changes with each focus request. 0: none yet. Not a hook. */
export function getSearchFocusRequest(): number {
  return focusRequest;
}
