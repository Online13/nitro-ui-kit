import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { intro, log, outro, spinner } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';
import { sameContent } from '../compare.ts';
import { importAlias, readConfig, type Config } from '../config.ts';
import { CliError } from '../errors.ts';
import { fullName, nameRegistries } from '../registries.ts';
import {
  dependencyUrl,
  resolveItems,
  type Fetch,
  type ResolvedItem,
} from '../resolve.ts';
import { planFiles } from '../write.ts';
import { readInfo } from './info.ts';

/** What `diff --json` prints. */
export interface Diff {
  /** The installed items, in the order of `info`. */
  items: ItemDiff[];
  /** The registries that could not be read: their items are not compared. */
  errors: { registry: string | null; url: string; error: string }[];
}

export interface ItemDiff {
  /** The name to give to `add`: `button`, or `acme/card` for a named registry. */
  name: string;
  /** One of its files differs from the file of its registry. */
  changed: boolean;
  files: { path: string; changed: boolean }[];
  /** The installed items that list it in `registryDependencies`, by the name to give to `add`. */
  usedBy: string[];
}

/**
 * Lists the installed items whose files differ from their registry, and the
 * installed items built on each of them. Reads files and registries, writes
 * nothing. With `--json`, prints JSON and nothing else on stdout.
 *
 * The app records nothing when `add` copies a file, so a difference has no
 * author: the app changed the file, a formatter rewrote it, or the registry
 * changed since.
 */
export async function diff(context: CommandContext): Promise<void> {
  const { cwd, args, json, prompter, fetch } = context;
  if (args.length > 0) {
    throw new CliError(
      'nitro-ui-kit diff takes no arguments. To see the lines that differ in an item: nitro-ui-kit add <item> --diff',
    );
  }
  if (json) {
    const result = await readDiff(readConfig(cwd), cwd, { prompter, fetch });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }

  intro('nitro-ui-kit diff');
  const config = readConfig(cwd);
  const progress = spinner();
  progress.start('Comparing the installed items with their registries');
  let result;
  try {
    result = await readDiff(config, cwd, { prompter, fetch });
  } catch (error) {
    progress.error('Could not compare the items');
    throw error;
  }
  progress.stop(
    `Compared ${result.items.length} installed item${result.items.length === 1 ? '' : 's'} with their registries`,
  );

  for (const { registry, url, error } of result.errors) {
    log.warn(`${registry === null ? url : `${registry}: ${url}`}\n${error}`);
  }
  const changed = result.items.filter((item) => item.changed);
  if (changed.length === 0) {
    outro(
      result.items.length === 0
        ? 'No installed item to compare.'
        : 'Every installed item has the files of its registry.',
    );
    return;
  }
  log.info(
    [
      'Differ from their registry:',
      ...changed.flatMap((item) => [
        `  ${item.name}${item.usedBy.length > 0 ? `, used by ${item.usedBy.join(', ')}` : ''}`,
        ...item.files
          .filter((file) => file.changed)
          .map((file) => `    ${file.path}`),
      ]),
    ].join('\n'),
  );
  log.message(
    'A file differs when the app changed it, when a formatter rewrote it, or when the registry changed since it was copied. nitro-ui-kit keeps no record of the copy, so it cannot tell which.',
  );
  outro('To see the lines of an item: nitro-ui-kit add <item> --diff');
}

/** Compares every installed item of the app in `cwd` with its registry. */
export async function readDiff(
  config: Config,
  cwd: string,
  { prompter, fetch }: Pick<CommandContext, 'prompter' | 'fetch'>,
): Promise<Diff> {
  const info = await readInfo(config, cwd, fetch);
  const errors: Diff['errors'] = [];
  const installed: string[] = [];
  const byUrl = new Map<string, ResolvedItem>();

  for (const registry of info.registries) {
    if ('error' in registry) {
      errors.push({
        registry: registry.name,
        url: registry.url,
        error: registry.error,
      });
      continue;
    }
    const names = registry.items
      .filter((item) => item.installed)
      .map((item) => item.name);
    if (names.length === 0) continue;
    try {
      // With the items they are built on: the imports of a file point to them.
      for (const entry of await resolve(names, config, fetch)) {
        if (!byUrl.has(entry.url)) byUrl.set(entry.url, entry);
      }
      installed.push(...names);
    } catch (error) {
      if (!(error instanceof CliError)) throw error;
      errors.push({
        registry: registry.name,
        url: registry.url,
        error: error.message,
      });
    }
  }

  // A registry that an item depends on and the config does not name: nothing is
  // asked, its files are compared where `add` would propose to write them.
  const { resolved } = await nameRegistries([...byUrl.values()], config, {
    yes: true,
    prompter,
    fetch,
    dryRun: true,
  });
  const isInstalled = new Set(installed);

  const usedBy = new Map<string, string[]>();
  for (const entry of resolved) {
    if (!isInstalled.has(fullName(entry))) continue;
    for (const dependency of entry.item.registryDependencies ?? []) {
      const url = dependencyUrl(dependency, entry.url);
      const other = resolved.find((item) => item.url === url);
      if (!other) continue;
      const name = fullName(other);
      usedBy.set(name, [...(usedBy.get(name) ?? []), fullName(entry)]);
    }
  }

  const files = new Map<string, ItemDiff['files']>();
  const planned = planFiles(resolved, config.folders, importAlias(config));
  for (const file of planned) {
    if (!isInstalled.has(file.item)) continue;
    const current = readFileSync(join(cwd, file.target), 'utf8');
    files.set(file.item, [
      ...(files.get(file.item) ?? []),
      { path: file.target, changed: !sameContent(current, file.content) },
    ]);
  }

  return {
    items: installed.map((name) => {
      const itemFiles = files.get(name) ?? [];
      return {
        name,
        changed: itemFiles.some((file) => file.changed),
        files: itemFiles,
        usedBy: usedBy.get(name) ?? [],
      };
    }),
    errors,
  };
}

function resolve(
  names: string[],
  config: Config,
  fetch: Fetch,
): Promise<ResolvedItem[]> {
  return resolveItems(
    names,
    config.registry,
    fetch,
    undefined,
    config.registries,
  );
}
