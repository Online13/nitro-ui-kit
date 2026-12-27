import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CliError } from './errors.ts';
import { findKitImports, resolveKitImport } from './imports.ts';
import { fetchBuiltItem, type Fetch } from './resolve.ts';
import {
  CATALOG_FILE,
  CATALOG_NAME,
  isHttpUrl,
  parseSourceIndex,
  type BuiltItem,
  type Catalog,
  type SourceItem,
} from './schema.ts';

export interface BuildOptions {
  /** Path of the source index, `packages/kit/registry.json`. File paths are relative to its folder. */
  index: string;
  /** Output folder: one `<name>.json` per item, and the catalog, `index.json`. */
  out: string;
  /**
   * The items of other registries that `registryDependencies` name by URL, see
   * `fetchRemoteDependencies`. With them, a file can import a file of such an
   * item. Without them, that import fails the build.
   */
  remote?: Map<string, BuiltItem>;
}

/**
 * Fetches the items that the source index names by URL in `registryDependencies`:
 * the build needs their file paths to check the imports.
 */
export async function fetchRemoteDependencies(
  index: string,
  fetchItem: Fetch = fetch,
  timeoutMs?: number,
): Promise<Map<string, BuiltItem>> {
  const registry = parseSourceIndex(readJson(index), index);
  const urls = new Set(
    registry.items.flatMap((item) => remoteDependencies(item)),
  );
  const remote = new Map<string, BuiltItem>();
  await Promise.all(
    [...urls].map(async (url) => {
      remote.set(
        url,
        await fetchBuiltItem(url, fetchItem, timeoutMs ?? 30_000),
      );
    }),
  );
  return remote;
}

/**
 * Builds the source index into one built item per entry, with each file's source in
 * `content`, and writes them to `out`, with the catalog. Throws a `CliError`
 * listing every problem before writing anything.
 */
export function buildRegistry({
  index,
  out,
  remote = new Map(),
}: BuildOptions): BuiltItem[] {
  const registry = parseSourceIndex(readJson(index), index);
  const root = dirname(index);
  const items = new Map<string, SourceItem>();
  const errors: string[] = [];

  errors.push(...checkNames(registry.items));
  for (const item of registry.items) items.set(item.name, item);

  // Bare-name dependencies point to items of this registry.
  for (const item of items.values()) {
    for (const dependency of localDependencies(item)) {
      if (!items.has(dependency)) {
        errors.push(
          `Item "${item.name}" depends on "${dependency}", which is not in the registry.`,
        );
      }
    }
  }

  const cycle = findCycle(items);
  if (cycle) {
    errors.push(`registryDependencies form a cycle: ${cycle.join(' -> ')}.`);
  }

  const built: BuiltItem[] = [];
  for (const item of items.values()) {
    const files: BuiltItem['files'] = [];
    for (const file of item.files) {
      const content = readSource(join(root, file.path));
      if (content === undefined) {
        errors.push(`Item "${item.name}": file ${file.path} does not exist.`);
        continue;
      }
      files.push({ ...file, content });
    }
    errors.push(...checkImports(item, files, items, remote));
    built.push(toBuiltItem(item, files));
  }

  if (errors.length > 0) {
    throw new CliError(
      `The registry build failed:\n${errors.map((error) => `- ${error}`).join('\n')}`,
    );
  }

  mkdirSync(out, { recursive: true });
  for (const item of built) {
    writeFileSync(
      join(out, `${item.name}.json`),
      `${JSON.stringify(item, null, 2)}\n`,
    );
  }
  const catalog: Catalog = {
    name: registry.name,
    ...(registry.homepage && { homepage: registry.homepage }),
    items: built.map((item) => ({
      ...item,
      files: item.files.map(({ path, type }) => ({ path, type })),
    })),
  };
  writeFileSync(
    join(out, CATALOG_FILE),
    `${JSON.stringify(catalog, null, 2)}\n`,
  );
  return built;
}

export function readJson(path: string): unknown {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    throw new CliError(`Cannot read the registry index ${path}.`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new CliError(
      `The registry index ${path} is not valid JSON: ${(error as Error).message}`,
    );
  }
}

function readSource(path: string): string | undefined {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return undefined;
  }
}

/** `registryDependencies` given as URLs: items of other registries. */
function remoteDependencies(item: SourceItem): string[] {
  return (item.registryDependencies ?? [])
    .filter(isHttpUrl)
    .map((url) => new URL(url).href);
}

/** `registryDependencies` given as bare names: items of this registry. */
function localDependencies(item: SourceItem): string[] {
  return (item.registryDependencies ?? []).filter(
    (dependency) => !isHttpUrl(dependency),
  );
}

/** Each item of a registry has its own name, and none has the name of the catalog. */
export function checkNames(items: SourceItem[]): string[] {
  const errors: string[] = [];
  const names = new Set<string>();
  for (const { name } of items) {
    if (names.has(name)) errors.push(`Two items are named "${name}".`);
    if (name === CATALOG_NAME) {
      errors.push(
        `An item cannot be named "${CATALOG_NAME}": ${CATALOG_FILE} is the catalog of the registry.`,
      );
    }
    names.add(name);
  }
  return errors;
}

/** A cycle of bare-name `registryDependencies`, as a list of names that starts and ends with the same item. */
export function findCycle(
  items: Map<string, SourceItem>,
): string[] | undefined {
  const done = new Set<string>();
  const stack: string[] = [];

  const visit = (name: string): string[] | undefined => {
    const index = stack.indexOf(name);
    if (index !== -1) return [...stack.slice(index), name];
    if (done.has(name)) return undefined;
    const item = items.get(name);
    if (!item) return undefined;
    stack.push(name);
    for (const dependency of localDependencies(item)) {
      const cycle = visit(dependency);
      if (cycle) return cycle;
    }
    stack.pop();
    done.add(name);
    return undefined;
  };

  for (const name of items.keys()) {
    const cycle = visit(name);
    if (cycle) return cycle;
  }
  return undefined;
}

/**
 * Every `@kit/*` import must resolve to a file of the item itself, of one of its
 * `registryDependencies`, or of a theme item: `init` always adds the theme, so
 * components do not list it.
 */
export function checkImports(
  item: SourceItem,
  files: BuiltItem['files'],
  items: Map<string, SourceItem>,
  remote: Map<string, BuiltItem>,
): string[] {
  // Who holds each file an import can point to. The theme is reachable without
  // being listed.
  const local = new Map<string, string[]>();
  for (const other of [
    item,
    ...localDependencies(item).map((name) => items.get(name)),
    ...[...items.values()].filter((other) => other.type === 'theme'),
  ]) {
    if (other) {
      local.set(
        `"${other.name}"`,
        other.files.map((file) => file.path),
      );
    }
  }
  const remotes = remoteDependencies(item).flatMap((url) => {
    const other = remote.get(url);
    return other ? [[url, other.files.map((file) => file.path)] as const] : [];
  });

  const errors: string[] = [];
  for (const file of files) {
    for (const specifier of findKitImports(file.content)) {
      const holders = [...local, ...remotes]
        .filter(([, paths]) => resolveKitImport(specifier, paths))
        .map(([holder]) => holder);
      if (holders.length === 0) {
        errors.push(
          `Item "${item.name}": ${file.path} imports "${specifier}", which is not a file of the item, of its registryDependencies or of the theme.`,
        );
      } else if (
        holders.length > 1 &&
        remotes.some(([url]) => holders.includes(url))
      ) {
        // `add` could not tell which folder the import points to.
        errors.push(
          `Item "${item.name}": ${file.path} imports "${specifier}", which is a file of several items: ${holders.join(', ')}. Keep one of them in registryDependencies, or rename the file.`,
        );
      }
    }
  }
  return errors;
}

/** Same fields as the source item, in the order of the registry format. */
export function toBuiltItem(
  item: SourceItem,
  files: BuiltItem['files'],
): BuiltItem {
  return {
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    files,
    ...(item.dependencies && { dependencies: item.dependencies }),
    ...(item.peerDependencies && { peerDependencies: item.peerDependencies }),
    ...(item.registryDependencies && {
      registryDependencies: item.registryDependencies,
    }),
  };
}
