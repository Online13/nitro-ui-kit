import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, posix } from 'node:path';
import type { Config, ImportAlias } from './config.ts';
import { sameContent } from './compare.ts';
import { CliError } from './errors.ts';
import { resolveKitImport, rewriteKitImports } from './imports.ts';
import type { Prompter } from './prompts.ts';
import { fullName } from './registries.ts';
import { dependencyUrl, type ResolvedItem } from './resolve.ts';
import { TYPE_FOLDERS, type BuiltFile } from './schema.ts';

export interface PlannedFile {
  /** Name of the item the file belongs to, with its registry: `button`, `acme/button`. */
  item: string;
  /** Whether the item was named on the command line (see `ResolvedItem`). */
  requested: boolean;
  file: BuiltFile;
  /** Target path, relative to the app root, with `/` separators. */
  target: string;
  /** Content to write: the file's source with its `@kit/*` imports rewritten. */
  content: string;
}

/**
 * Target of a file: `folders[file.type]`, followed by the path after the type
 * folder. `components/button.tsx` goes to `src/components/ui/button.tsx`. A file
 * of a registry with a name goes to a subfolder of that name:
 * `src/components/ui/acme/button.tsx`.
 */
export function targetPath(
  file: Pick<BuiltFile, 'path' | 'type'>,
  folders: Config['folders'],
  registry?: string,
): string {
  const rest = file.path.slice(TYPE_FOLDERS[file.type].length + 1);
  return posix.join(folders[file.type], registry ?? '', rest);
}

/**
 * The files of every resolved item, with their target and rewritten imports.
 *
 * An import points to the folder of the registry that holds the imported file:
 * the item itself, then the items it lists in `registryDependencies`, in that
 * order. An import that none of them holds, such as the theme, points to the
 * folders of the default registry. With `alias`, the imports between two target
 * folders use it: see `rewriteKitImports`.
 */
export function planFiles(
  resolved: ResolvedItem[],
  folders: Config['folders'],
  alias?: ImportAlias,
): PlannedFile[] {
  const byUrl = new Map(resolved.map((entry) => [entry.url, entry]));
  return resolved.flatMap((entry) => {
    const { item, requested, registry, url } = entry;
    const reachable = [
      entry,
      ...(item.registryDependencies ?? []).flatMap(
        (dependency) => byUrl.get(dependencyUrl(dependency, url)) ?? [],
      ),
    ];
    const registryOf = (specifier: string) =>
      reachable.find((other) =>
        resolveKitImport(
          specifier,
          other.item.files.map((file) => file.path),
        ),
      )?.registry;
    return item.files.map((file) => {
      const target = targetPath(file, folders, registry);
      return {
        item: fullName(entry),
        requested,
        file,
        target,
        content: rewriteKitImports(
          file.content,
          target,
          folders,
          registryOf,
          alias && { ...alias, fromType: file.type },
        ),
      };
    });
  });
}

/**
 * What `add` does with a planned file, decided before any write:
 * - `new`: the file does not exist, `add` writes it;
 * - `up-to-date`: the file has the content of the registry, `add` leaves it;
 * - `changed`: a file of a requested item with other content, `add` asks before it
 *   overwrites it, and `--yes` overwrites it;
 * - `kept`: a file of a dependency item with other content, `add` keeps it.
 */
export type FileStatus = 'new' | 'up-to-date' | 'changed' | 'kept';

export interface FileDecision extends PlannedFile {
  status: FileStatus;
  /** Content of the file in the app, when it exists. */
  current?: string;
}

/**
 * Decides what `add` does with each planned file, in `cwd`, without writing.
 * `writeFiles` and the dry run of `add` both use it.
 *
 * A file of a dependency item that already exists is kept as it is, whatever its
 * content. The checks that stop `add` before any write stop this function too:
 * two files with the same path, a target whose folder is a file, a target that is
 * a folder. They concern the files that will be written; a kept file only fails
 * them when a file that will be written claims the same path.
 */
export function decideFiles(
  planned: PlannedFile[],
  cwd: string,
): FileDecision[] {
  const keeps = (file: PlannedFile) =>
    !file.requested &&
    statSync(join(cwd, file.target), { throwIfNoEntry: false })?.isFile() ===
      true;
  const kept = new Set(planned.filter(keeps));

  checkSamePath(planned, kept);
  const blocked = planned
    .filter((file) => !kept.has(file))
    .flatMap(({ target }) => blockedReason(cwd, target));
  if (blocked.length > 0) {
    throw new CliError(
      `Cannot write these files:\n${blocked.map((reason) => `- ${reason}`).join('\n')}\nNothing was written.`,
    );
  }

  return planned.map((file) => {
    const path = join(cwd, file.target);
    if (!existsSync(path)) return { ...file, status: 'new' };
    const current = readFileSync(path, 'utf8');
    const status: FileStatus = sameContent(current, file.content)
      ? 'up-to-date'
      : kept.has(file)
        ? 'kept'
        : 'changed';
    return { ...file, status, current };
  });
}

export interface WriteResult {
  written: string[];
  /** Existing files of requested items the user chose to keep. */
  skipped: string[];
  /** Existing files that already have the content. */
  unchanged: string[];
  /** Existing files of dependency items, kept whatever their content, with their item. */
  kept: { target: string; item: string }[];
}

/**
 * Writes the planned files in `cwd`, as `decideFiles` decides.
 *
 * - A file of a dependency item that already exists is kept as it is, whatever
 *   its content: no question, also with `yes` or without a terminal. The app owns
 *   the code it copied; adding the item by name updates it.
 * - A file of a requested item that exists with other content is overwritten with
 *   `yes`, or when the user agrees. Without a terminal and without `yes`, it stops
 *   the command.
 *
 * Every check and question comes before the first write.
 */
export async function writeFiles(
  planned: PlannedFile[],
  { cwd, yes, prompter }: { cwd: string; yes: boolean; prompter: Prompter },
): Promise<WriteResult> {
  const result: WriteResult = {
    written: [],
    skipped: [],
    unchanged: [],
    kept: [],
  };
  const toWrite: PlannedFile[] = [];
  const conflicting: PlannedFile[] = [];
  for (const file of decideFiles(planned, cwd)) {
    if (file.status === 'new') toWrite.push(file);
    else if (file.status === 'up-to-date') result.unchanged.push(file.target);
    else if (file.status === 'kept') {
      result.kept.push({ target: file.target, item: file.item });
    } else conflicting.push(file);
  }

  if (conflicting.length > 0 && !yes && !prompter.interactive) {
    throw new CliError(
      `These files already exist:\n${conflicting
        .map(({ target }) => `- ${target}`)
        .join(
          '\n',
        )}\nThis is not a terminal, so nitro-ui-kit cannot ask. Run again with --yes to overwrite them.`,
    );
  }

  for (const file of conflicting) {
    const overwrite =
      yes ||
      (await prompter.confirm({
        message: `${file.target} already exists. Overwrite it?`,
        initialValue: false,
      }));
    if (overwrite) toWrite.push(file);
    else result.skipped.push(file.target);
  }

  for (const file of toWrite) {
    const path = join(cwd, file.target);
    try {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, file.content);
    } catch (error) {
      const written =
        result.written.length > 0
          ? `Files already written:\n${result.written.map((target) => `- ${target}`).join('\n')}`
          : 'No file was written.';
      throw new CliError(
        `Could not write ${file.target}: ${(error as Error).message}\n${written}`,
      );
    }
    result.written.push(file.target);
  }
  return result;
}

/**
 * Two planned files with the same target stop the command, unless both are kept
 * (nothing is written there). Targets are compared without case: on macOS and
 * Windows, `Card.tsx` and `card.tsx` are the same file.
 */
function checkSamePath(planned: PlannedFile[], kept: Set<PlannedFile>) {
  const owners = new Map<string, PlannedFile[]>();
  for (const file of planned) {
    const key = file.target.toLowerCase();
    owners.set(key, [...(owners.get(key) ?? []), file]);
  }
  const conflicts = [...owners.values()].filter(
    (files) => files.length > 1 && files.some((file) => !kept.has(file)),
  );
  if (conflicts.length > 0) {
    throw new CliError(
      `Several files would be written to the same path:\n${conflicts
        .map((files) => {
          const targets = [...new Set(files.map(({ target }) => target))];
          const items = files.map(({ item }) => `"${item}"`).join(', ');
          return `- ${targets.join(' and ')}: ${items}`;
        })
        .join('\n')}`,
    );
  }
}

/**
 * Why `target` cannot be written, found before any write: one of its folders is a
 * file, or the target itself is a folder. Empty when it can be written.
 */
function blockedReason(cwd: string, target: string): string[] {
  const segments = target.split('/');
  for (let index = 1; index < segments.length; index++) {
    const folder = segments.slice(0, index).join('/');
    const stats = statSync(join(cwd, folder), { throwIfNoEntry: false });
    if (stats && !stats.isDirectory()) {
      return [`${target}: ${folder} is a file, not a folder`];
    }
    if (!stats) return [];
  }
  if (statSync(join(cwd, target), { throwIfNoEntry: false })?.isDirectory()) {
    return [`${target} is a folder`];
  }
  return [];
}
