import type { RequestError } from '../../../types/request';
import { toOpenLibraryError } from './client';

/** What the screens read of a failed request, from anything a request threw. */
export function toRequestError(error: unknown): RequestError {
  const failure = toOpenLibraryError(error);
  return {
    isUnreachable: failure.isUnreachable,
    isNotFound: failure.kind === 'not-found',
  };
}
