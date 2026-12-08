import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CliError } from './errors.ts';
import { findKitImports, resolveKitImport } from './imports.ts';
import {
  isHttpUrl,
  parseSourceIndex,
  type BuiltItem,
  type SourceItem,
} from './schema.ts';

export interface BuildOptions {
  /** Path of the source index, `packages/kit/registry.json`. File paths are relative to its folder. */
  index: string;
  /** Output folder: one `<name>.json` per item. */
  out: string;
}

/**
 * Builds the source index into one built item per entry, with each file's source in
 * `content`, and writes them to `out`. Throws a `CliError` listing every problem
 * before writing anything.
 */
export function buildRegistry({ index, out }: BuildOptions): BuiltItem[] {
  const registry = parseSourceIndex(readJson(index), index);
  const root = dirname(index);
  const items = new Map<string, SourceItem>();
  const errors: string[] = [];

  for (const item of registry.items) {
    if (items.has(item.name))
      errors.push(`Two items are named "${item.name}".`);
    items.set(item.name, item);
  }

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
    errors.push(...checkImports(item, files, items));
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
  return built;
}

function readJson(path: string): unknown {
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

/** `registryDependencies` given as bare names. URLs point to other registries and are not checked here. */
function localDependencies(item: SourceItem): string[] {
  return (item.registryDependencies ?? []).filter(
    (dependency) => !isHttpUrl(dependency),
  );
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
function checkImports(
  item: SourceItem,
  files: BuiltItem['files'],
  items: Map<string, SourceItem>,
): string[] {
  const reachable = [
    item,
    ...localDependencies(item).map((name) => items.get(name)),
  ]
    .concat([...items.values()].filter((other) => other.type === 'theme'))
    .flatMap((other) => other?.files.map((file) => file.path) ?? []);

  const errors: string[] = [];
  for (const file of files) {
    for (const specifier of findKitImports(file.content)) {
      if (!resolveKitImport(specifier, reachable)) {
        errors.push(
          `Item "${item.name}": ${file.path} imports "${specifier}", which is not a file of the item, of its registryDependencies or of the theme.`,
        );
      }
    }
  }
  return errors;
}

/** Same fields as the source item, in the order of the registry format. */
function toBuiltItem(item: SourceItem, files: BuiltItem['files']): BuiltItem {
  return {
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    files,
    ...(item.dependencies && { dependencies: item.dependencies }),
    ...(item.registryDependencies && {
      registryDependencies: item.registryDependencies,
    }),
  };
}
