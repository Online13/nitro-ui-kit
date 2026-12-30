import { statSync } from 'node:fs';
import { join } from 'node:path';
import { intro, log, outro, spinner } from '@clack/prompts';
import packageJson from '../../package.json' with { type: 'json' };
import type { CommandContext } from '../cli.ts';
import { readConfig, type Config } from '../config.ts';
import { CliError } from '../errors.ts';
import { normalizeRegistry, shownRegistry } from '../address.ts';
import { FETCH_TIMEOUT_MS, fetchJson, type Fetch } from '../resolve.ts';
import {
  CATALOG_FILE,
  isHttpUrl,
  parseCatalog,
  type FileType,
} from '../schema.ts';
import { targetPath } from '../write.ts';

/** What `info --json` prints. */
export interface Info {
  /** Version of the CLI. */
  version: string;
  config: {
    registry: string;
    folders: Config['folders'];
    registries: Record<string, string>;
  };
  registries: RegistryInfo[];
}

/** A registry of the app, with the items of its catalog, or why the catalog could not be read. */
export type RegistryInfo = {
  /** Name in `registries` of the config, `null` for the registry of the config. */
  name: string | null;
  /** Its URL, or `owner/repo` for a GitHub repository. */
  url: string;
} & (
  | {
      title: string;
      homepage: string | null;
      items: ItemInfo[];
    }
  | { error: string; items: [] }
);

export interface ItemInfo {
  /** The name to give to `add`: `button`, or `acme/card` for a named registry. */
  name: string;
  type: FileType;
  title: string;
  description: string;
  /** Every file of the item exists at its target path. */
  installed: boolean;
  /** Target paths in the app, relative to its root. */
  files: string[];
  /** Names to give to `add`, like `name`. An item of another registry stays a URL. */
  registryDependencies: string[];
}

/**
 * Says what is in the app: the config, its registries, the items of each one and
 * which of them are installed. Reads files and catalogs, writes nothing. With
 * `--json`, prints JSON and nothing else on stdout.
 */
export async function info(context: CommandContext): Promise<void> {
  const { cwd, args, json, fetch } = context;
  if (args.length > 0) {
    throw new CliError('nitro-ui-kit info takes no arguments.');
  }
  if (json) {
    const config = readConfig(cwd);
    const result = await readInfo(config, cwd, fetch);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }

  intro('nitro-ui-kit info');
  const config = readConfig(cwd);
  const progress = spinner();
  progress.start('Reading the catalogs of the registries');
  const result = await readInfo(config, cwd, fetch);
  const read = result.registries.filter((registry) => !('error' in registry));
  progress.stop(
    `Read ${read.length} of ${plural(result.registries.length, 'catalog')}`,
  );
  for (const registry of result.registries) logRegistry(registry);
  outro('Add an item with nitro-ui-kit add <item>.');
}

/** The config and the registries of the app in `cwd`, with their items. The catalogs are fetched in parallel. */
export async function readInfo(
  config: Config,
  cwd: string,
  fetch: Fetch,
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<Info> {
  const registries: [string | null, string][] = [
    [null, config.registry],
    ...Object.entries(config.registries ?? {}),
  ];
  return {
    version: packageJson.version,
    config: {
      registry: config.registry,
      folders: config.folders,
      registries: config.registries ?? {},
    },
    registries: await Promise.all(
      registries.map(([name, url]) =>
        readRegistry(name, url, config.folders, cwd, fetch, timeoutMs),
      ),
    ),
  };
}

/** A registry of the app with the items of its catalog, or the error of its catalog. */
export async function readRegistry(
  name: string | null,
  registryUrl: string,
  folders: Config['folders'],
  cwd: string,
  fetch: Fetch,
  timeoutMs: number,
): Promise<RegistryInfo> {
  const registry = normalizeRegistry(registryUrl);
  const url = shownRegistry(registry);
  const catalogUrl = `${registry}/${CATALOG_FILE}`;
  let catalog;
  try {
    catalog = parseCatalog(
      await fetchJson(catalogUrl, fetch, timeoutMs),
      catalogUrl,
    );
  } catch (error) {
    if (!(error instanceof CliError)) throw error;
    return { name, url, error: error.message, items: [] };
  }

  // A bare name is an item of the same registry: it gets the name of `add`.
  const addName = (item: string) =>
    name === null || isHttpUrl(item) ? item : `${name}/${item}`;
  return {
    name,
    url,
    title: catalog.name,
    homepage: catalog.homepage ?? null,
    items: catalog.items.map((item) => {
      const files = item.files.map((file) =>
        targetPath(file, folders, name ?? undefined),
      );
      return {
        name: addName(item.name),
        type: item.type,
        title: item.title,
        description: item.description,
        installed: files.every(
          (file) =>
            statSync(join(cwd, file), { throwIfNoEntry: false })?.isFile() ===
            true,
        ),
        files,
        registryDependencies: (item.registryDependencies ?? []).map(addName),
      };
    }),
  };
}

function logRegistry(registry: RegistryInfo) {
  const heading =
    registry.name === null
      ? `${registry.url}, the registry of the config`
      : `${registry.name}: ${registry.url}`;
  if ('error' in registry) {
    log.warn(`${heading}\n${registry.error}`);
    return;
  }
  const names = (installed: boolean) =>
    registry.items
      .filter((item) => item.installed === installed)
      .map((item) => item.name);
  log.step(
    [
      heading,
      list('Installed', names(true)),
      list('Not installed', names(false)),
    ].join('\n'),
  );
}

/** `Installed: a, b, c`, wrapped so that a long list stays inside the guide of the output. */
function list(label: string, names: string[]): string {
  if (names.length === 0) return `${label}: none`;
  const lines = [`${label}:`];
  for (const name of names) {
    const last = lines.length - 1;
    const line = `${lines[last]} ${name},`;
    if (line.length > 72 && lines[last] !== `${label}:`) {
      lines.push(`  ${name},`);
    } else {
      lines[last] = line;
    }
  }
  return lines.join('\n').slice(0, -1);
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
