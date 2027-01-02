import { posix } from 'node:path';
import { normalizeFolder, type ImportAlias } from './config.ts';
import { FILE_TYPES, TYPE_FOLDERS, type FileType } from './schema.ts';

/** Prefix of registry imports: `@kit/<type folder>/<file>`. */
export const KIT_PREFIX = '@kit/';

/**
 * A module specifier in `import ... from`, `export ... from`, a side-effect `import`
 * or `import()`. Group 1 is the text before the quote, 2 the quote, 3 the specifier.
 */
const SPECIFIER =
  /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(@kit\/[^'"\s]*)\2/g;

/** The `@kit/...` specifiers of a source file, in order of appearance. */
export function findKitImports(content: string): string[] {
  return Array.from(content.matchAll(SPECIFIER), (match) => match[3] ?? '');
}

/** A file path without its script extension: `components/button.tsx` gives `components/button`. */
export function stripScriptExtension(path: string): string {
  return path.replace(/\.(?:tsx?|jsx?|mts|cts)$/, '');
}

/**
 * The file a `@kit/...` specifier points to among `paths` (registry file paths), or
 * `undefined`. `@kit/components/button` matches `components/button.tsx` and
 * `components/button/index.tsx`.
 */
export function resolveKitImport(
  specifier: string,
  paths: Iterable<string>,
): string | undefined {
  const target = specifier.slice(KIT_PREFIX.length);
  for (const path of paths) {
    const bare = stripScriptExtension(path);
    if (bare === target || bare === `${target}/index`) return path;
  }
  return undefined;
}

/**
 * Replaces every `@kit/<type folder>/<file>` specifier of `content` with the
 * relative path from `from` (the written file) to the file in its target folder.
 * `@kit/hooks/use-press` in `src/components/ui/button.tsx`, with hooks in
 * `src/hooks`, becomes `../../hooks/use-press`. Other specifiers, and `@kit/...`
 * specifiers with an unknown type folder, stay as they are.
 *
 * `registryOf` gives the name of the registry that holds the file of a specifier,
 * when it is not the default one: its files are in a subfolder of that name, so
 * `@kit/components/card` becomes a path to `src/components/ui/acme/card`.
 *
 * With `alias`, a specifier whose target folder is not the one of the written file
 * (`alias.fromType`) uses the alias: `@kit/theme/theme` becomes `@/theme/theme`. A
 * file outside the folder of the alias keeps its relative path.
 *
 * `from` and `folders` are relative to the app root, with `/` separators.
 */
export function rewriteKitImports(
  content: string,
  from: string,
  folders: Record<FileType, string>,
  registryOf: (specifier: string) => string | undefined = () => undefined,
  alias?: ImportAlias & { fromType: FileType },
): string {
  return content.replace(
    SPECIFIER,
    (match, before: string, quote: string, specifier: string) => {
      const [typeFolder, ...rest] = specifier
        .slice(KIT_PREFIX.length)
        .split('/');
      const type = FILE_TYPES.find((type) => TYPE_FOLDERS[type] === typeFolder);
      if (!type || rest.length === 0) return match;

      const target = posix.join(
        folders[type],
        registryOf(specifier) ?? '',
        ...rest,
      );
      if (
        alias &&
        normalizeFolder(folders[type]) !==
          normalizeFolder(folders[alias.fromType])
      ) {
        const inAlias = posix.relative(alias.folder, target);
        if (!inAlias.startsWith('../')) {
          return `${before}${quote}${alias.name}/${inAlias}${quote}`;
        }
      }
      let relative = posix.relative(posix.dirname(from), target);
      // `posix.relative` never starts with `./`. A path that does not climb out
      // with `..` gets `./`, even if it starts with a dot-named folder (`.hooks`).
      if (relative !== '..' && !relative.startsWith('../')) {
        relative = `./${relative}`;
      }
      return `${before}${quote}${relative}${quote}`;
    },
  );
}
