import { CliError } from './errors.ts';
import { isHttpUrl, parseBuiltItem, type BuiltItem } from './schema.ts';

export interface ResolvedItem {
  /** URL the item was fetched from. */
  url: string;
  item: BuiltItem;
}

export type Fetch = (url: string) => Promise<Response>;

const ITEM_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** URL of an `add` argument: a name is looked up in the configured registry, a URL stays as is. */
export function argumentUrl(argument: string, registry: string): string {
  if (isHttpUrl(argument)) return new URL(argument).href;
  if (ITEM_NAME.test(argument)) {
    return `${registry.replace(/\/+$/, '')}/${argument}.json`;
  }
  throw new CliError(
    `"${argument}" is not an item name (kebab-case) or an http(s) URL.`,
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
 * Fetches and validates the items named by `args` and, recursively, their
 * `registryDependencies`. Each URL is fetched once, so duplicates and cycles stop.
 * Returns the items in breadth-first order: the arguments first.
 */
export async function resolveItems(
  args: string[],
  registry: string,
  fetchItem: Fetch = fetch,
): Promise<ResolvedItem[]> {
  const visited = new Set<string>();
  const resolved: ResolvedItem[] = [];
  let level = args.map((argument) => argumentUrl(argument, registry));

  while (level.length > 0) {
    const urls = level.filter((url) => !visited.has(url));
    for (const url of urls) visited.add(url);
    const unique = [...new Set(urls)];
    const items = await Promise.all(
      unique.map((url) => fetchBuiltItem(url, fetchItem)),
    );

    level = [];
    unique.forEach((url, index) => {
      const item = items[index]!;
      resolved.push({ url, item });
      for (const dependency of item.registryDependencies ?? []) {
        level.push(dependencyUrl(dependency, url));
      }
    });
  }
  return resolved;
}

async function fetchBuiltItem(
  url: string,
  fetchItem: Fetch,
): Promise<BuiltItem> {
  let response: Response;
  try {
    response = await fetchItem(url);
  } catch (error) {
    const cause = (error as Error).cause ?? error;
    throw new CliError(
      `Cannot fetch ${url}: ${cause instanceof Error ? cause.message : String(cause)}`,
    );
  }
  if (!response.ok) {
    throw new CliError(
      `Cannot fetch ${url}: HTTP ${response.status}${response.status === 404 ? ' (no such item)' : ''}`,
    );
  }
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new CliError(`${url} is not valid JSON.`);
  }
  return parseBuiltItem(data, url);
}
