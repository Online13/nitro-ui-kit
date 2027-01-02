import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { posix } from 'node:path';
import { z } from 'zod';
import { isRegistryAddress } from './address.ts';
import { CliError } from './errors.ts';
import { FILE_TYPES, KEBAB_CASE, type FileType } from './schema.ts';

export const CONFIG_FILE = 'nitro-ui-kit.config.json';
export const DEFAULT_REGISTRY = 'https://nitro-ui-kit.dev/r';
export const DEFAULT_FOLDERS: Record<FileType, string> = {
  component: 'src/components/ui',
  hook: 'src/hooks',
  theme: 'src/theme',
};

/** Why a target folder is invalid, or `undefined`. A folder is a relative path from the app root. */
export function invalidFolderReason(folder: string): string | undefined {
  if (folder.trim() === '') return 'Enter a folder';
  if (
    isAbsolute(folder) ||
    posix.isAbsolute(folder) ||
    /^[a-zA-Z]:/.test(folder)
  ) {
    return 'Use a path relative to the app root';
  }
  if (folder.split(/[\\/]/).includes('..')) {
    return 'Use a folder inside the app root, without ".."';
  }
  return undefined;
}

/** `./src/hooks/` and `src\hooks` give `src/hooks`. */
export function normalizeFolder(folder: string): string {
  const normalized = posix.normalize(folder.trim().replaceAll('\\', '/'));
  return normalized.replace(/\/+$/, '') || '.';
}

const folder = z.string().check((ctx) => {
  const reason = invalidFolderReason(ctx.value);
  if (reason) {
    ctx.issues.push({ code: 'custom', message: reason, input: ctx.value });
  }
});

/** The `registry` field, also used for `init --registry`. */
const registrySchema = z
  .string()
  .refine(
    isRegistryAddress,
    'Must be an http(s) URL or a GitHub repository (owner/repo)',
  );

/** `@`, `~`, `@app`, `src`. */
const ALIAS_NAME = /^[@~#$\w][\w$-]*$/;

export const configSchema = z.object({
  registry: registrySchema.default(DEFAULT_REGISTRY),
  folders: z.object(
    Object.fromEntries(FILE_TYPES.map((type) => [type, folder])) as Record<
      FileType,
      typeof folder
    >,
  ),
  /**
   * The other registries the app uses: a name, chosen in the app, for each URL or
   * GitHub repository.
   * The files of their items go to a subfolder of that name. `add` writes it.
   */
  registries: z
    .record(
      z.string().regex(KEBAB_CASE, 'A registry name must be kebab-case'),
      registrySchema,
    )
    .optional(),
  /**
   * The import alias of the app, and the folder it stands for: `{ "@": "src" }`.
   * Without it, the imports between kit files are relative.
   */
  alias: z
    .record(z.string(), folder)
    .refine(
      (alias) => Object.keys(alias).length === 1,
      'Must have exactly one alias',
    )
    .refine(
      // Not in the key schema: zod would only say that the key is invalid.
      (alias) => Object.keys(alias).every((name) => ALIAS_NAME.test(name)),
      'An alias is a name without "/" or "*", such as "@"',
    )
    .optional(),
});

export type Config = z.infer<typeof configSchema>;

/** An import alias: `name/theme/theme` is the file `theme/theme` of `folder`. */
export interface ImportAlias {
  name: string;
  /** Relative to the app root, with `/` separators. */
  folder: string;
}

/** The alias of the config, or `undefined` when its imports are relative. */
export function importAlias({
  alias,
}: Pick<Config, 'alias'>): ImportAlias | undefined {
  const [entry] = Object.entries(alias ?? {});
  return entry && { name: entry[0], folder: normalizeFolder(entry[1]) };
}

export function configPath(cwd: string): string {
  return join(cwd, CONFIG_FILE);
}

export function configExists(cwd: string): boolean {
  return existsSync(configPath(cwd));
}

/** Reads and validates the config of the app in `cwd`. */
export function readConfig(cwd: string): Config {
  const path = configPath(cwd);
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    throw new CliError(
      `No ${CONFIG_FILE} in ${cwd}. Run nitro-ui-kit init first.`,
    );
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new CliError(
      `${CONFIG_FILE} is not valid JSON: ${(error as Error).message}`,
    );
  }
  const result = configSchema.safeParse(data);
  if (!result.success) {
    throw new CliError(
      `Invalid ${CONFIG_FILE}:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

/**
 * The `registry` of the config file in `cwd`, when that field is a valid URL. For a
 * file that does not pass validation as a whole: `init` keeps its registry when it
 * replaces it.
 */
export function readRegistryField(cwd: string): string | undefined {
  try {
    const data: unknown = JSON.parse(readFileSync(configPath(cwd), 'utf8'));
    const field = (data as { registry?: unknown } | null)?.registry;
    const result = registrySchema.safeParse(field);
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
}

export function writeConfig(cwd: string, config: Config): void {
  writeFileSync(configPath(cwd), `${JSON.stringify(config, null, 2)}\n`);
}

/** Validates a registry given on the command line, like the config's `registry` field. */
export function parseRegistryOption(value: string): string {
  const result = registrySchema.safeParse(value);
  if (!result.success) {
    throw new CliError(
      `Invalid --registry "${value}":\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
