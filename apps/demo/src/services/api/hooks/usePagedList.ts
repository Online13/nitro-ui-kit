import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { Page } from '../../../types/page';
import type {
  PagedListState,
  RequestError,
  RequestStatus,
} from '../../../types/request';
import { toRequestError } from '../utils/request-error-dto';

interface PagedInternal<T> {
  key: string | null;
  items: T[];
  total: number | undefined;
  nextPage: number;
  status: RequestStatus;
  error: RequestError | undefined;
  loadingMore: boolean;
  loadMoreError: RequestError | undefined;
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
  const keyRef = useRef(key);
  useLayoutEffect(() => {
    stateRef.current = state;
    keyRef.current = key;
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
        const failure = toRequestError(error);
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
      // The key changed and its first page has not started yet: these items are the old list.
      current.key !== keyRef.current ||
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
