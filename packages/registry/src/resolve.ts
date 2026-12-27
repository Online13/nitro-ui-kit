import { isGitHubRepo, itemUrl } from './address.ts';
import { CliError } from './errors.ts';
import { isHttpUrl, parseBuiltItem, type BuiltItem } from './schema.ts';

export interface ResolvedItem {
  /** URL the item was fetched from. */
  url: string;
  item: BuiltItem;
  /**
   * Named on the command line (by name or URL). `false` for an item resolved only
   * because a requested item lists it in `registryDependencies`, directly or not.
   */
  requested: boolean;
  /**
   * Name of the registry of the item in the app, see `nameRegistries`.
   * `undefined` for the registry of the config.
   */
  registry?: string;
}

export type Fetch = (
  url: string,
  init?: { signal?: AbortSignal; headers?: Record<string, string> },
) => Promise<Response>;

/** Time allowed to fetch one item, body included. A stalled registry must not hang `add`. */
export const FETCH_TIMEOUT_MS = 30_000;

const ITEM_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * URL of an `add` argument: a name is looked up in the configured registry,
 * `<registry>/<name>` in the registry of that name in `registries`,
 * `<owner>/<repo>/<name>` in that GitHub repository, a URL stays as is.
 */
export function argumentUrl(
  argument: string,
  registry: string,
  registries: Record<string, string> = {},
): string {
  if (isHttpUrl(argument)) return new URL(argument).href;
  if (ITEM_NAME.test(argument)) return itemUrl(registry, argument);

  const slash = argument.lastIndexOf('/');
  const repo = argument.slice(0, Math.max(slash, 0));
  const repoItem = argument.slice(slash + 1);
  if (isGitHubRepo(repo) && ITEM_NAME.test(repoItem)) {
    return itemUrl(repo, repoItem);
  }

  const [prefix, name, ...rest] = argument.split('/');
  if (
    rest.length === 0 &&
    ITEM_NAME.test(prefix ?? '') &&
    ITEM_NAME.test(name ?? '')
  ) {
    const base = Object.hasOwn(registries, prefix!)
      ? registries[prefix!]
      : undefined;
    if (base === undefined) {
      const names = Object.keys(registries);
      throw new CliError(
        `No registry is named "${prefix}" in the config. ${
          names.length > 0
            ? `Its registries: ${names.join(', ')}.`
            : 'It names no registry yet.'
        } Add an item of a new registry by its URL, or by its GitHub repository: nitro-ui-kit add <url>, nitro-ui-kit add <owner>/<repo>/<item>`,
      );
    }
    return itemUrl(base, name!);
  }
  throw new CliError(
    `"${argument}" is not an item name (kebab-case), a <registry>/<item> name, an item of a GitHub repository (<owner>/<repo>/<item>) or an http(s) URL.`,
  );
}

/**
 * URL of a `registryDependencies` entry. A bare name points to the registry of the
 * item that declares it (the folder of its URL), not to the configured registry.
 */
export function dependencyUrl(
  dependency: string,
  declaringUrl: string,
): string {
  if (isHttpUrl(dependency)) return new URL(dependency).href;
  return new URL(`${dependency}.json`, declaringUrl).href;
}

/**
 * Fetches and validates the items named by `args` (requested items) and,
 * recursively, their `registryDependencies` (dependency items). Each URL is fetched once, so duplicates and cycles stop.
 * Returns the items in breadth-first order: the arguments first.
 */
export async function resolveItems(
  args: string[],
  registry: string,
  fetchItem: Fetch = fetch,
  timeoutMs: number = FETCH_TIMEOUT_MS,
  registries: Record<string, string> = {},
): Promise<ResolvedItem[]> {
  const visited = new Set<string>();
  const resolved: ResolvedItem[] = [];
  let level = args.map((argument) =>
    argumentUrl(argument, registry, registries),
  );
  // The arguments are the first level, so an item that is both named and a
  // dependency of another named item is requested.
  const requested = new Set(level);

  while (level.length > 0) {
    const urls = level.filter((url) => !visited.has(url));
    for (const url of urls) visited.add(url);
    const unique = [...new Set(urls)];
    const items = await Promise.all(
      unique.map((url) => fetchBuiltItem(url, fetchItem, timeoutMs)),
    );

    level = [];
    unique.forEach((url, index) => {
      const item = items[index]!;
      resolved.push({ url, item, requested: requested.has(url) });
      for (const dependency of item.registryDependencies ?? []) {
        level.push(dependencyUrl(dependency, url));
      }
    });
  }
  return resolved;
}

export async function fetchBuiltItem(
  url: string,
  fetchItem: Fetch,
  timeoutMs: number,
): Promise<BuiltItem> {
  const data = await fetchJson(url, fetchItem, timeoutMs, ' (no such item)');
  return parseBuiltItem(data, url);
}

/**
 * Fetches a JSON file of a registry. A network error, a timeout, an HTTP error or
 * invalid JSON throws a `CliError` that names the URL. `notFound` is added to the
 * message of an HTTP 404.
 */
export async function fetchJson(
  url: string,
  fetchItem: Fetch,
  timeoutMs: number,
  notFound = '',
): Promise<unknown> {
  const { ok, status, text } = await fetchText(url, fetchItem, timeoutMs);
  if (!ok) {
    throw new CliError(
      `Cannot fetch ${url}: HTTP ${status}${status === 404 ? notFound : ''}`,
    );
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new CliError(`${url} is not valid JSON.`);
  }
}

/**
 * Fetches a file of a registry, whatever its HTTP status. A network error or a
 * timeout throws a `CliError` that names the URL. A `CliError` of `fetchItem`
 * already says what is wrong: it is thrown as it is.
 */
export async function fetchText(
  url: string,
  fetchItem: Fetch,
  timeoutMs: number,
): Promise<{ ok: boolean; status: number; text: string }> {
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const response = await fetchItem(url, { signal });
    const { ok, status } = response;
    return { ok, status, text: await response.text() };
  } catch (error) {
    if (error instanceof CliError) throw error;
    if (signal.aborted) {
      throw new CliError(
        `Cannot fetch ${url}: no answer after ${timeoutMs / 1000} s.`,
      );
    }
    const cause = (error as Error).cause ?? error;
    throw new CliError(
      `Cannot fetch ${url}: ${cause instanceof Error ? cause.message : String(cause)}`,
    );
  }
}
