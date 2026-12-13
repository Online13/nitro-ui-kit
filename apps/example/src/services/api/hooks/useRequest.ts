import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type {
  RequestError,
  RequestState,
  RequestStatus,
} from '../../../types/request';
import { toRequestError } from '../utils/request-error-dto';

interface RequestInternal<T> {
  key: string | null;
  status: RequestStatus;
  data: T | undefined;
  error: RequestError | undefined;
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
            error: toRequestError(error),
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
