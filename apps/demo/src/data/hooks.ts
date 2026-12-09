import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { toOpenLibraryError, type OpenLibraryError } from './client';
import type { BookSummary, Page } from './types';

/** Debounce of the Search typing, in milliseconds. */
export const SEARCH_DEBOUNCE_MS = 500;

export type RequestStatus = 'idle' | 'loading' | 'success' | 'error';

export interface RequestState<T> {
  /** `idle` when `key` is `null`. */
  status: RequestStatus;
  /** The result of the current key, once loaded. */
  data: T | undefined;
  error: OpenLibraryError | undefined;
  /** Sends the request of the current key again. Does nothing while it loads. */
  retry: () => void;
}

interface RequestInternal<T> {
  key: string | null;
  status: RequestStatus;
  data: T | undefined;
  error: OpenLibraryError | undefined;
}

/**
 * Runs one request per `key`. `key` names the request, for example `work:OL45883W`: a new key
 * starts a new request and drops the old result, `null` sends nothing. A response for an old key
 * is ignored. `load` is read when the request starts, so it can be an inline function.
 */
export function useRequest<T>(
  key: string | null,
  load: () => Promise<T>,
): RequestState<T> {
  const loadRef = useRef(load);
  useLayoutEffect(() => {
    loadRef.current = load;
  });
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RequestInternal<T>>({
    key,
    status: key === null ? 'idle' : 'loading',
    data: undefined,
    error: undefined,
  });
  const statusRef = useRef(state.status);
  useLayoutEffect(() => {
    statusRef.current = state.status;
  });

  useEffect(() => {
    if (key === null) {
      setState({ key, status: 'idle', data: undefined, error: undefined });
      return;
    }
    let current = true;
    // Only a retry runs the same key again, after an error: there is no data to keep.
    setState({ key, status: 'loading', data: undefined, error: undefined });
    loadRef.current().then(
      (data) => {
        if (current)
          setState({ key, status: 'success', data, error: undefined });
      },
      (error: unknown) => {
        if (current)
          setState({
            key,
            status: 'error',
            data: undefined,
            error: toOpenLibraryError(error),
          });
      },
    );
    return () => {
      current = false;
    };
  }, [key, attempt]);

  const retry = useCallback(() => {
    if (statusRef.current !== 'loading') setAttempt((count) => count + 1);
  }, []);

  // The key changed and the effect has not run yet: show the loading state, not the old data.
  if (state.key !== key) {
    return {
      status: key === null ? 'idle' : 'loading',
      data: undefined,
      error: undefined,
      retry,
    };
  }
  return { status: state.status, data: state.data, error: state.error, retry };
}

export interface PagedListState<T> {
  /** Every loaded item, in page order, without duplicates. */
  items: T[];
  /** Total on the server, from the last page that had one. */
  total: number | undefined;
  /** Status of the first page. `idle` when `key` is `null`. */
  status: RequestStatus;
  /** Error of the first page. */
  error: OpenLibraryError | undefined;
  /** A next page is loading. */
  loadingMore: boolean;
  /** Error of the last next page. The items already loaded stay. */
  loadMoreError: OpenLibraryError | undefined;
  /** False at the end: a short or empty page, or `total` reached. */
  hasMore: boolean;
  /** Loads the next page, or retries a failed one. Does nothing while a page loads or at the end. */
  loadMore: () => void;
  /** Loads the first page again, after a first page error. */
  retry: () => void;
}

interface PagedInternal<T> {
  key: string | null;
  items: T[];
  total: number | undefined;
  nextPage: number;
  status: RequestStatus;
  error: OpenLibraryError | undefined;
  loadingMore: boolean;
  loadMoreError: OpenLibraryError | undefined;
  hasMore: boolean;
}

function emptyList<T>(key: string | null): PagedInternal<T> {
  return {
    key,
    items: [],
    total: undefined,
    nextPage: 1,
    status: key === null ? 'idle' : 'loading',
    error: undefined,
    loadingMore: false,
    loadMoreError: undefined,
    hasMore: false,
  };
}

/**
 * A paginated list, page 1 first. `key` names the criteria: a new key starts again at page 1,
 * `null` loads nothing. Items are deduplicated with `getId`. Responses for an old key are ignored.
 * `loadPage` and `getId` are read when a page starts, so they can be inline functions.
 */
export function usePagedList<T>(
  key: string | null,
  loadPage: (page: number) => Promise<Page<T>>,
  getId: (item: T) => string,
): PagedListState<T> {
  const loadRef = useRef(loadPage);
  const getIdRef = useRef(getId);
  useLayoutEffect(() => {
    loadRef.current = loadPage;
    getIdRef.current = getId;
  });
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<PagedInternal<T>>(() => emptyList(key));
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  });
  /** Increases with each key and each first-page retry: older responses are dropped. */
  const generation = useRef(0);
  /** A page is in flight. Guards two `loadMore` calls before a render. */
  const busy = useRef(false);

  const run = useCallback((page: number, gen: number) => {
    busy.current = true;
    loadRef.current(page).then(
      (result) => {
        if (gen !== generation.current) return;
        busy.current = false;
        setState((previous) => {
          const getItemId = getIdRef.current;
          const kept = page === 1 ? [] : previous.items;
          const seen = new Set(kept.map(getItemId));
          const fresh = result.items.filter((item) => {
            const id = getItemId(item);
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          });
          const end =
            result.items.length === 0 ||
            result.items.length < result.limit ||
            (result.total !== undefined && page * result.limit >= result.total);
          return {
            ...previous,
            items: [...kept, ...fresh],
            total: result.total ?? previous.total,
            nextPage: page + 1,
            status: 'success',
            error: undefined,
            loadingMore: false,
            loadMoreError: undefined,
            hasMore: !end,
          };
        });
      },
      (error: unknown) => {
        if (gen !== generation.current) return;
        busy.current = false;
        const failure = toOpenLibraryError(error);
        setState((previous) =>
          page === 1
            ? { ...previous, status: 'error', error: failure }
            : { ...previous, loadingMore: false, loadMoreError: failure },
        );
      },
    );
  }, []);

  useEffect(() => {
    const gen = ++generation.current;
    busy.current = false;
    setState(emptyList(key));
    if (key !== null) run(1, gen);
  }, [key, attempt, run]);

  const loadMore = useCallback(() => {
    const current = stateRef.current;
    if (
      busy.current ||
      current.key === null ||
      current.status !== 'success' ||
      !current.hasMore
    )
      return;
    setState({ ...current, loadingMore: true, loadMoreError: undefined });
    run(current.nextPage, generation.current);
  }, [run]);

  const retry = useCallback(() => {
    if (!busy.current) setAttempt((count) => count + 1);
  }, []);

  const visible = state.key === key ? state : emptyList<T>(key);
  return {
    items: visible.items,
    total: visible.total,
    status: visible.status,
    error: visible.error,
    loadingMore: visible.loadingMore,
    loadMoreError: visible.loadMoreError,
    hasMore: visible.hasMore,
    loadMore,
    retry,
  };
}

/** `usePagedList` for books, deduplicated by `workId`. */
export function usePagedBooks(
  key: string | null,
  loadPage: (page: number) => Promise<Page<BookSummary>>,
): PagedListState<BookSummary> {
  return usePagedList(key, loadPage, bookId);
}

function bookId(book: BookSummary): string {
  return book.workId;
}

/** `value`, once it has not changed for `delayMs`. For the Search typing: `SEARCH_DEBOUNCE_MS`. */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
