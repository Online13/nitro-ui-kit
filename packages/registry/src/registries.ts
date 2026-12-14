import { CONFIG_FILE, type Config } from './config.ts';
import { CliError } from './errors.ts';
import type { Prompter } from './prompts.ts';
import { FETCH_TIMEOUT_MS, type Fetch, type ResolvedItem } from './resolve.ts';
import { CATALOG_FILE, KEBAB_CASE } from './schema.ts';

/** A registry URL without its trailing slashes, so the same registry always compares equal. */
export function normalizeRegistry(url: string): string {
  return new URL(url).href.replace(/\/+$/, '');
}

/** The registry of a built item: the folder of its URL. `https://a.dev/r/card.json` gives `https://a.dev/r`. */
export function registryOf(itemUrl: string): string {
  return normalizeRegistry(new URL('.', itemUrl).href);
}

/**
 * The name of a registry in the app: `undefined` for the registry of the config
 * (the default one, whose files go to the folders themselves), the key of
 * `registries` for another one, `false` when it has no name yet.
 */
export function registryName(
  registry: string,
  config: Config,
): string | undefined | false {
  if (registry === normalizeRegistry(config.registry)) return undefined;
  for (const [name, url] of Object.entries(config.registries ?? {})) {
    if (normalizeRegistry(url) === registry) return name;
  }
  return false;
}

/** Why a registry name is invalid, or `undefined`. A name is also a folder, and the prefix of `add <name>/<item>`. */
export function invalidRegistryName(name: string): string | undefined {
  return KEBAB_CASE.test(name)
    ? undefined
    : 'Use lowercase letters, digits and "-" (kebab-case)';
}

function kebab(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * The name proposed for a registry: the name it gives itself in its catalog, else
 * one from its host (`registry.acme.dev` gives `acme`).
 */
export function proposedName(
  catalogName: string | undefined,
  registry: string,
): string {
  const labels = new URL(registry).hostname.split('.');
  const host = /^[\d.]+$|:/.test(new URL(registry).hostname)
    ? labels.join('-')
    : (labels.at(-2) ?? labels[0]!);
  return kebab(catalogName ?? '') || kebab(host) || 'registry';
}

/** The name a registry gives itself in its catalog, `index.json`. `undefined` when it has none: the catalog is optional. */
export async function catalogName(
  registry: string,
  fetchItem: Fetch,
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<string | undefined> {
  try {
    const response = await fetchItem(`${registry}/${CATALOG_FILE}`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return undefined;
    const name = ((await response.json()) as { name?: unknown } | null)?.name;
    return typeof name === 'string' ? name : undefined;
  } catch {
    return undefined;
  }
}

export interface NamedItems {
  /** The resolved items, each with the name of its registry. */
  resolved: ResolvedItem[];
  /** The registries named by this call: to write in `registries` of the config. */
  added: Record<string, string>;
}

/**
 * Gives each resolved item the name of its registry. A registry that is not in the
 * config gets a name: the one the registry gives itself is proposed, and the user
 * can change it. With `yes`, or without a terminal, the proposed name is taken,
 * and a name that another registry has stops the command. With `dryRun`, nothing
 * is asked: the name the question would propose is taken.
 */
export async function nameRegistries(
  resolved: ResolvedItem[],
  config: Config,
  {
    yes,
    prompter,
    fetch,
    dryRun = false,
  }: { yes: boolean; prompter: Prompter; fetch: Fetch; dryRun?: boolean },
): Promise<NamedItems> {
  const added: Record<string, string> = {};
  const taken = () => ({ ...config.registries, ...added });
  const names = new Map<string, string | undefined>();

  for (const { url } of resolved) {
    const registry = registryOf(url);
    if (names.has(registry)) continue;
    const known = registryName(registry, config);
    if (known !== false) {
      names.set(registry, known);
      continue;
    }

    const proposed = proposedName(await catalogName(registry, fetch), registry);
    let name: string;
    if (!dryRun && (yes || !prompter.interactive)) {
      const other = taken()[proposed];
      if (other !== undefined) {
        throw new CliError(
          `The registry ${registry} needs a name, and "${proposed}" is the name of ${other}. Add it to "registries" in ${CONFIG_FILE} under another name, then run the command again.`,
        );
      }
      name = proposed;
    } else {
      let free = proposed;
      for (let count = 2; taken()[free] !== undefined; count++) {
        free = `${proposed}-${count}`;
      }
      name = dryRun
        ? free
        : await prompter.text({
            message: `Name for the registry ${registry}`,
            initialValue: free,
            validate: (value) =>
              invalidRegistryName(value) ??
              (taken()[value] === undefined
                ? undefined
                : `"${value}" is the name of ${taken()[value]}`),
          });
    }
    added[name] = registry;
    names.set(registry, name);
  }

  return {
    resolved: resolved.map((item) => ({
      ...item,
      registry: names.get(registryOf(item.url)),
    })),
    added,
  };
}

/** The name of an item in the app: `button` for the default registry, `acme/button` for the registry named `acme`. */
export function fullName({ item, registry }: ResolvedItem): string {
  return registry === undefined ? item.name : `${registry}/${item.name}`;
}
