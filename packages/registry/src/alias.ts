import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { CONFIG_FILE, importAlias, type Config } from './config.ts';
import { CliError } from './errors.ts';

export const TSCONFIG_FILE = 'tsconfig.json';

/** The `paths` of a config, each target as an absolute path. */
type Paths = Record<string, string[]>;

interface TsConfig {
  paths?: Paths;
  baseUrl?: string;
  /** Files of the projects named in `references`. */
  references: string[];
}

/**
 * Stops when the config has an alias that the `tsconfig.json` of the app does not
 * map to its folder: TypeScript and the bundler of NitroUI would not find the
 * files it imports. The app owns `tsconfig.json`, so the CLI only says what to add.
 */
export function checkAlias(config: Pick<Config, 'alias'>, cwd: string): void {
  const alias = importAlias(config);
  if (alias === undefined) return;
  const key = `${alias.name}/*`;
  const folder = resolve(cwd, alias.folder);
  const maps = ({ paths }: TsConfig) =>
    (paths?.[key] ?? []).some(
      (target) =>
        target.endsWith('*') && resolve(target.slice(0, -1)) === folder,
    );

  const root = readTsConfig(join(cwd, TSCONFIG_FILE), cwd);
  if (
    root !== undefined &&
    (maps(root) ||
      root.references.some((file) => {
        const project = readTsConfig(file, dirname(file));
        return project !== undefined && maps(project);
      }))
  ) {
    return;
  }

  const target = alias.folder === '.' ? './*' : `./${alias.folder}/*`;
  throw new CliError(
    `${CONFIG_FILE} has the alias "${alias.name}" for ${alias.folder}, but ${
      root === undefined
        ? `there is no ${TSCONFIG_FILE} in ${cwd}`
        : `${TSCONFIG_FILE} does not map it`
    }. Add it to the paths of ${TSCONFIG_FILE}, then run the command again:\n\n"compilerOptions": {\n  "paths": { ${JSON.stringify(key)}: [${JSON.stringify(target)}] }\n}\n\nNothing was written.`,
  );
}

/**
 * Reads a config with the ones it extends. As in TypeScript, `paths` is not merged:
 * the last config that has it wins. `root` is the folder `${configDir}` stands for.
 * `undefined` when the file does not exist.
 */
function readTsConfig(
  file: string,
  root: string,
  seen: string[] = [],
): TsConfig | undefined {
  if (seen.includes(file)) return undefined;
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    return undefined;
  }
  let data: {
    extends?: string | string[];
    compilerOptions?: { baseUrl?: string; paths?: Paths };
    references?: { path: string }[];
  };
  try {
    data = JSON.parse(stripJsonComments(text)) ?? {};
  } catch (error) {
    throw new CliError(
      `${file} is not valid JSON: ${(error as Error).message}\nNothing was written.`,
    );
  }

  const folder = dirname(file);
  const result: TsConfig = { references: [] };
  for (const specifier of [data.extends ?? []].flat()) {
    const base = resolveExtends(specifier, file);
    const inherited =
      base === undefined
        ? undefined
        : readTsConfig(base, root, [...seen, file]);
    result.paths = inherited?.paths ?? result.paths;
    result.baseUrl = inherited?.baseUrl ?? result.baseUrl;
  }

  const absolute = (path: string, from: string) =>
    resolve(from, path.replace('${configDir}', root));
  const { baseUrl, paths } = data.compilerOptions ?? {};
  if (baseUrl !== undefined) result.baseUrl = absolute(baseUrl, folder);
  if (paths !== undefined) {
    const from = result.baseUrl ?? folder;
    result.paths = Object.fromEntries(
      Object.entries(paths).map(([key, targets]) => [
        key,
        targets.map((target) => absolute(target, from)),
      ]),
    );
  }
  result.references = (data.references ?? []).map(({ path }) => {
    const target = resolve(folder, path);
    return target.endsWith('.json') ? target : join(target, TSCONFIG_FILE);
  });
  return result;
}

/** The file an `extends` names: a path, or a file of a package. `undefined` when it is not there. */
function resolveExtends(specifier: string, from: string): string | undefined {
  if (specifier.startsWith('.') || isAbsolute(specifier)) {
    const path = resolve(dirname(from), specifier);
    return path.endsWith('.json') ? path : `${path}.json`;
  }
  const require = createRequire(from);
  for (const name of [
    specifier,
    `${specifier}.json`,
    `${specifier}/${TSCONFIG_FILE}`,
  ]) {
    try {
      const path = require.resolve(name);
      if (path.endsWith('.json')) return path;
    } catch {
      // Try the next name.
    }
  }
  return undefined;
}

/** `tsconfig.json` accepts comments and trailing commas, `JSON.parse` does not. */
export function stripJsonComments(text: string): string {
  const string = '"(?:\\\\.|[^"\\\\])*"';
  return text
    .replace(/^\uFEFF/, '')
    .replace(
      new RegExp(`(${string})|//[^\\n]*|/\\*[\\s\\S]*?\\*/`, 'g'),
      (_, kept?: string) => kept ?? '',
    )
    .replace(
      new RegExp(`(${string})|,(?=\\s*[}\\]])`, 'g'),
      (_, kept?: string) => kept ?? '',
    );
}
