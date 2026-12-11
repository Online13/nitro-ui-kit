import { useSyncExternalStore } from 'react';
import {
  getSearchFilters,
  getSearchFocusRequest,
  subscribeSearchState,
} from '../utils/searchState';
import type { SearchFilters } from '../../../types/search';

/** The applied Search filters. Re-renders when they change. */
export function useSearchFilters(): SearchFilters {
  return useSyncExternalStore(subscribeSearchState, getSearchFilters);
}

/** A number that changes with each focus request. 0: none yet. */
export function useSearchFocusRequest(): number {
  return useSyncExternalStore(subscribeSearchState, getSearchFocusRequest);
}
