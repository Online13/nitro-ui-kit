import semver from 'semver';
import { z } from 'zod';
import { CliError } from './errors.ts';

/** File types, and item types. Each one has a target folder in the config. */
export const FILE_TYPES = ['component', 'hook', 'theme'] as const;
export type FileType = (typeof FILE_TYPES)[number];

/** Folder of each file type in a registry, used by file paths and `@kit/<type folder>/<file>` imports. */
export const TYPE_FOLDERS: Record<FileType, string> = {
  component: 'components',
  hook: 'hooks',
  theme: 'theme',
};

export const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The catalog of a registry, written by the build next to the built items. No item can have its name. */
export const CATALOG_FILE = 'index.json';
export const CATALOG_NAME = 'index';
/**
 * npm package name, with an optional version after `@`: an exact version, a `^`, `~`
 * or `x` range, or a dist-tag (`1.0.2`, `^1.2.0`, `~1.2`, `1.x`, `latest`,
 * `2.0.0-beta.1`). Comparison ranges (`>=1`), `||`, aliases and URLs are not
 * accepted: the version must not contain shell metacharacters, since a third-party
 * registry controls it and it ends up on the package manager's command line.
 */
const NPM_DEPENDENCY =
  /^(?:@[a-z0-9~][a-z0-9-._~]*\/)?[a-z0-9~][a-z0-9-._~]*(?:@[A-Za-z0-9.^~*+_-]+)?$/;

/** npm package name, without a version. */
const NPM_NAME = /^(?:@[a-z0-9~][a-z0-9-._~]*\/)?[a-z0-9~][a-z0-9-._~]*$/;

/**
 * Packages the app must have, each with the semver range of the versions that work.
 * They are compared with the `package.json` of the app, never installed, so any
 * semver range is accepted.
 */
const peerDependencies = z
  .record(
    z.string().regex(NPM_NAME, 'Must be an npm package name'),
    z
      .string()
      .refine(
        (range) => range.trim() !== '' && semver.validRange(range) !== null,
        'Must be a semver range (0.8.x, ^1.2.0, >=19)',
      ),
  )
  .optional();

const itemName = z.string().regex(KEBAB_CASE, 'Must be kebab-case');
const fileType = z.enum(FILE_TYPES);

/**
 * Why a file path is unsafe, or `undefined` when it is safe. A path must be relative,
 * with `/` separators, and must not climb out of its folder: a registry must not be
 * able to write outside the target folders.
 */
export function unsafePathReason(path: string): string | undefined {
  if (path.includes('\\')) return 'Must use "/" separators';
  if (path.includes('\0')) return 'Must not contain a null byte';
  if (path.startsWith('/') || /^[a-zA-Z]:/.test(path)) {
    return 'Must be relative, not absolute';
  }
  const segments = path.split('/');
  if (segments.includes('..')) return 'Must not contain ".."';
  if (segments.some((segment) => segment === '' || segment === '.')) {
    return 'Must not contain empty or "." segments';
  }
  return undefined;
}

const filePath = z.string().check((ctx) => {
  const reason = unsafePathReason(ctx.value);
  if (reason) {
    ctx.issues.push({
      code: 'custom',
      message: `Unsafe path "${ctx.value}": ${reason}`,
      input: ctx.value,
    });
  }
});

/** A file path starts with the folder of its type, followed by at least one segment: `components/button.tsx`. */
function checkTypeFolder(
  ctx: z.core.ParsePayload<{ path: string; type: FileType }>,
) {
  const { path, type } = ctx.value;
  const folder = TYPE_FOLDERS[type];
  if (!path.startsWith(`${folder}/`)) {
    ctx.issues.push({
      code: 'custom',
      message: `A file of type "${type}" must be in "${folder}/"`,
      input: path,
      path: ['path'],
    });
  }
}

const sourceFile = z
  .object({ path: filePath, type: fileType })
  .check(checkTypeFolder);

const builtFile = z
  .object({ path: filePath, type: fileType, content: z.string() })
  .check(checkTypeFolder);

const registryDependency = z.string().check((ctx) => {
  if (KEBAB_CASE.test(ctx.value) || isHttpUrl(ctx.value)) return;
  ctx.issues.push({
    code: 'custom',
    message: 'Must be a kebab-case item name or an http(s) URL',
    input: ctx.value,
  });
});

const itemFields = {
  name: itemName,
  type: fileType,
  title: z.string().min(1),
  description: z.string().min(1),
  dependencies: z
    .array(
      z
        .string()
        .regex(
          NPM_DEPENDENCY,
          'Must be an npm package name, with an optional version, range (^, ~, x) or tag (name@1.0.2)',
        ),
    )
    .optional(),
  peerDependencies,
  registryDependencies: z.array(registryDependency).optional(),
};

/** Item of the source index: files are paths, without content. */
export const sourceItemSchema = z.object({
  ...itemFields,
  files: z.array(sourceFile).min(1),
});

/** Built item, as served by a registry: each file has its source in `content`. */
export const builtItemSchema = z.object({
  ...itemFields,
  files: z.array(builtFile).min(1),
});

/** Source index, with items left unchecked: each item is validated on its own, so its error names it. */
const sourceIndexShape = z.object({
  name: z.string().min(1),
  homepage: z.string().optional(),
  /** Of every item, see `parseSourceIndex`. */
  peerDependencies,
  items: z.array(z.unknown()),
});

/**
 * The catalog of a registry, `index.json`: its name, and its items with the paths
 * of their files, without their source.
 */
export const catalogSchema = z.object({
  name: z.string().min(1),
  homepage: z.string().optional(),
  items: z.array(sourceItemSchema),
});

export type Catalog = z.infer<typeof catalogSchema>;
export type SourceItem = z.infer<typeof sourceItemSchema>;
export type BuiltItem = z.infer<typeof builtItemSchema>;
export type BuiltFile = BuiltItem['files'][number];
export interface SourceIndex {
  name: string;
  homepage?: string;
  items: SourceItem[];
}

export function isHttpUrl(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const { protocol } = new URL(value);
  return protocol === 'http:' || protocol === 'https:';
}

function invalid(what: string, error: z.ZodError): CliError {
  return new CliError(`Invalid ${what}:\n${z.prettifyError(error)}`);
}

/** Validates a built item. `source` (its URL or name) is named in the error. */
export function parseBuiltItem(data: unknown, source: string): BuiltItem {
  const result = builtItemSchema.safeParse(data);
  if (!result.success) throw invalid(`item ${source}`, result.error);
  return result.data;
}

/** Validates the catalog of a registry. `source` (its URL) is named in the error. */
export function parseCatalog(data: unknown, source: string): Catalog {
  const result = catalogSchema.safeParse(data);
  if (!result.success) throw invalid(`catalog ${source}`, result.error);
  return result.data;
}

/** Validates a source item. `source` (its name) is named in the error. */
export function parseSourceItem(data: unknown, source: string): SourceItem {
  const result = sourceItemSchema.safeParse(data);
  if (!result.success) throw invalid(`item ${source}`, result.error);
  return result.data;
}

/**
 * Validates a source index (`registry.json`) and each of its items. `source` is its
 * path. The `peerDependencies` of the index are copied into each item: an item is
 * fetched alone, so it carries them. The range of an item wins over the one of the
 * index.
 */
export function parseSourceIndex(data: unknown, source: string): SourceIndex {
  const result = sourceIndexShape.safeParse(data);
  if (!result.success) throw invalid(`registry index ${source}`, result.error);
  const { peerDependencies: shared, ...registry } = result.data;
  const items = registry.items.map((item, index) => {
    const name =
      typeof item === 'object' &&
      item !== null &&
      'name' in item &&
      typeof item.name === 'string'
        ? `"${item.name}"`
        : `items[${index}]`;
    const parsed = parseSourceItem(item, `${name} in ${source}`);
    if (!shared) return parsed;
    return {
      ...parsed,
      peerDependencies: { ...shared, ...parsed.peerDependencies },
    };
  });
  return { ...registry, items };
}
