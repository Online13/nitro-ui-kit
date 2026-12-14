/** The states of the requests, as the screens read them. */

export type RequestStatus = 'idle' | 'loading' | 'success' | 'error';

/** Why a request failed: what the screens need to pick an error state, nothing more. */
export interface RequestError {
  /** The catalog cannot be reached: no network, a timeout, too many requests, a server error. */
  isUnreachable: boolean;
  /** The book, edition or author does not exist. */
  isNotFound: boolean;
}

export interface RequestState<T> {
  /** `idle` when the request has no key. */
  status: RequestStatus;
  /** The result of the current key, once loaded. */
  data: T | undefined;
  error: RequestError | undefined;
  /** Sends the request of the current key again. Does nothing while it loads. */
  retry: () => void;
}

export interface PagedListState<T> {
  /** Every loaded item, in page order, without duplicates. */
  items: T[];
  /** Total on the server, from the last page that had one. */
  total: number | undefined;
  /** Status of the first page. `idle` when the list has no key. */
  status: RequestStatus;
  /** Error of the first page. */
  error: RequestError | undefined;
  /** A next page is loading. */
  loadingMore: boolean;
  /** Error of the last next page. The items already loaded stay. */
  loadMoreError: RequestError | undefined;
  /** False at the end: a short or empty page, or `total` reached. */
  hasMore: boolean;
  /** Loads the next page, or retries a failed one. Does nothing while a page loads or at the end. */
  loadMore: () => void;
  /** Loads the first page again, after a first page error. */
  retry: () => void;
}
