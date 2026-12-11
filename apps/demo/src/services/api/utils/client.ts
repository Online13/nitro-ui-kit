/**
 * HTTP core of the Open Library client: one shared rate limiter, an in-memory cache, one request
 * per URL in flight, `Retry-After`, and a typed error. GET requests only.
 */

export const OPEN_LIBRARY_ORIGIN = 'https://openlibrary.org';

/** Static identification of the app. It holds no email address. */
export const USER_AGENT =
  'Shelfmark/1.0 (https://github.com/Online13/nitro-ui-kit)';

/** Open Library allows 1 request per second without an identification with an email. */
const MIN_INTERVAL_MS = 1000;

/**
 * Time allowed for one request, body included. Open Library answers 503 itself when its search
 * index takes more than about 10 s, so the timeout is a little longer.
 */
const TIMEOUT_MS = 15000;

/** `Retry-After` longer than this is capped, so a bad header cannot block the app. */
const MAX_RETRY_AFTER_MS = 120000;

/**
 * - `timeout`: no answer in time.
 * - `network`: the request did not reach Open Library (no network, DNS, TLS).
 * - `rate-limited`: HTTP 429.
 * - `server`: HTTP 5xx. Open Library answers 503 when a search takes too long.
 * - `not-found`: HTTP 404. Not an empty result: the work, edition or author does not exist.
 * - `http`: another HTTP error, for example 400 for a query Open Library rejects.
 * - `invalid-response`: the body is not the expected JSON.
 */
export type OpenLibraryErrorKind =
  | 'timeout'
  | 'network'
  | 'rate-limited'
  | 'server'
  | 'not-found'
  | 'http'
  | 'invalid-response';

export class OpenLibraryError extends Error {
  readonly kind: OpenLibraryErrorKind;
  /** HTTP status, for the HTTP kinds. */
  readonly status?: number;
  /** From `Retry-After`, in milliseconds, when the response had one. */
  readonly retryAfterMs?: number;
  readonly url: string;

  constructor(
    kind: OpenLibraryErrorKind,
    url: string,
    options: { status?: number; retryAfterMs?: number; message?: string } = {},
  ) {
    super(options.message ?? `Open Library request failed: ${kind}`);
    this.name = 'OpenLibraryError';
    this.kind = kind;
    this.url = url;
    this.status = options.status;
    this.retryAfterMs = options.retryAfterMs;
  }

  /**
   * True for the errors of the Network error state: timeout, no network, 429 and 5xx.
   * False for a 404 or a rejected request, which need their own state.
   */
  get isUnreachable(): boolean {
    return (
      this.kind === 'timeout' ||
      this.kind === 'network' ||
      this.kind === 'rate-limited' ||
      this.kind === 'server'
    );
  }
}

/** Turns any thrown value into an `OpenLibraryError`. */
export function toOpenLibraryError(error: unknown, url = ''): OpenLibraryError {
  if (error instanceof OpenLibraryError) return error;
  return new OpenLibraryError('network', url, {
    message: error instanceof Error ? error.message : String(error),
  });
}

/** Query parameters. `undefined` values are left out. */
export type QueryParams = Record<string, string | number | undefined>;

/** Builds an Open Library URL. Every parameter is encoded. */
export function buildUrl(path: string, params: QueryParams = {}): string {
  const query = Object.entries(params)
    .filter(
      (entry): entry is [string, string | number] => entry[1] !== undefined,
    )
    .map(
      ([name, value]) =>
        `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`,
    )
    .join('&');
  return `${OPEN_LIBRARY_ORIGIN}${path}${query === '' ? '' : `?${query}`}`;
}

// --- Rate limiter -----------------------------------------------------------------------------

/** Earliest start of the next request. */
let nextSlot = 0;
/** No request starts before this time: set by `Retry-After`. */
let blockedUntil = 0;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Resolves when this request may start: at most one start per second, and none before `Retry-After`. */
async function acquireSlot(): Promise<void> {
  for (;;) {
    const now = Date.now();
    const start = Math.max(now, nextSlot, blockedUntil);
    if (start <= now) {
      nextSlot = now + MIN_INTERVAL_MS;
      return;
    }
    // Another waiter can take the slot first: check again after the wait.
    await wait(start - now);
  }
}

/** `Retry-After` in seconds or as an HTTP date, in milliseconds from now. */
function parseRetryAfter(value: string | null): number | undefined {
  if (value === null) return undefined;
  const seconds = Number(value);
  const ms = Number.isFinite(seconds)
    ? seconds * 1000
    : Date.parse(value) - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  return Math.min(ms, MAX_RETRY_AFTER_MS);
}

// --- Cache and in-flight requests -------------------------------------------------------------

/** Successful responses, by URL. Lost when the app process ends. Errors are never cached. */
const cache = new Map<string, unknown>();
/** Requests in flight, by URL: an identical request joins the pending one. */
const inFlight = new Map<string, Promise<unknown>>();

/** True when this URL has a cached response. */
export function isCached(url: string): boolean {
  return cache.has(url);
}

/** Cached response of this URL, if any. */
export function peekCache<T>(url: string): T | undefined {
  return cache.get(url) as T | undefined;
}

/**
 * GET a JSON document from Open Library, through the rate limiter, the cache and the in-flight
 * deduplication. Rejects with an `OpenLibraryError`.
 */
export function getJson<T>(url: string): Promise<T> {
  if (cache.has(url)) return Promise.resolve(cache.get(url) as T);
  const pending = inFlight.get(url);
  if (pending !== undefined) return pending as Promise<T>;
  const request = send(url)
    .then((body) => {
      cache.set(url, body);
      return body as T;
    })
    .finally(() => {
      inFlight.delete(url);
    });
  inFlight.set(url, request);
  return request;
}

async function send(url: string): Promise<unknown> {
  await acquireSlot();
  let response: Awaited<ReturnType<typeof fetch>>;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw requestError(error, url);
  }

  if (!response.ok) {
    const status = response.status;
    const retryAfterMs = parseRetryAfter(response.headers.get('retry-after'));
    if (retryAfterMs !== undefined) {
      blockedUntil = Math.max(blockedUntil, Date.now() + retryAfterMs);
    }
    const kind: OpenLibraryErrorKind =
      status === 404
        ? 'not-found'
        : status === 429
          ? 'rate-limited'
          : status >= 500
            ? 'server'
            : 'http';
    throw new OpenLibraryError(kind, url, {
      status,
      retryAfterMs,
      message: `Open Library answered HTTP ${status}`,
    });
  }

  try {
    return await response.json();
  } catch (error) {
    if (isTimeout(error)) throw new OpenLibraryError('timeout', url);
    throw new OpenLibraryError('invalid-response', url, {
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && error.name === 'TimeoutError';
}

function requestError(error: unknown, url: string): OpenLibraryError {
  if (isTimeout(error)) return new OpenLibraryError('timeout', url);
  return new OpenLibraryError('network', url, {
    message: error instanceof Error ? error.message : String(error),
  });
}
