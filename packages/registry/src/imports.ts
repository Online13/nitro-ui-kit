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
