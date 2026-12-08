import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, posix } from 'node:path';
import type { Config } from './config.ts';
import { CliError } from './errors.ts';
import { rewriteKitImports } from './imports.ts';
import type { Prompter } from './prompts.ts';
import type { ResolvedItem } from './resolve.ts';
import { TYPE_FOLDERS, type BuiltFile } from './schema.ts';

export interface PlannedFile {
  /** Name of the item the file belongs to. */
  item: string;
  file: BuiltFile;
  /** Target path, relative to the app root, with `/` separators. */
  target: string;
  /** Content to write: the file's source with `@kit/*` imports made relative. */
  content: string;
}

/**
 * Target of a file: `folders[file.type]`, followed by the path after the type
 * folder. `components/button.tsx` goes to `src/components/ui/button.tsx`.
 */
export function targetPath(
  file: BuiltFile,
  folders: Config['folders'],
): string {
  const rest = file.path.slice(TYPE_FOLDERS[file.type].length + 1);
  return posix.join(folders[file.type], rest);
}

/**
 * The files of every resolved item, with their target and rewritten imports. Two
 * files with the same target stop the command. Targets are compared without case:
 * on macOS and Windows, `Card.tsx` and `card.tsx` are the same file.
 */
export function planFiles(
  resolved: ResolvedItem[],
  folders: Config['folders'],
): PlannedFile[] {
  const planned = resolved.flatMap(({ item }) =>
    item.files.map((file) => {
      const target = targetPath(file, folders);
      return {
        item: item.name,
        file,
        target,
        content: rewriteKitImports(file.content, target, folders),
      };
    }),
  );

  const owners = new Map<string, PlannedFile[]>();
  for (const file of planned) {
    const key = file.target.toLowerCase();
    owners.set(key, [...(owners.get(key) ?? []), file]);
  }
  const conflicts = [...owners.values()].filter((files) => files.length > 1);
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
  return planned;
}

export interface WriteResult {
  written: string[];
  /** Existing files the user chose to keep. */
  skipped: string[];
  /** Existing files that already have the content. */
  unchanged: string[];
}

/**
 * Writes the planned files in `cwd`. An existing file with other content is
 * overwritten with `yes`, or when the user agrees. Every question is asked before
 * the first write.
 */
export async function writeFiles(
  planned: PlannedFile[],
  { cwd, yes, prompter }: { cwd: string; yes: boolean; prompter: Prompter },
): Promise<WriteResult> {
  const result: WriteResult = { written: [], skipped: [], unchanged: [] };
  const toWrite: PlannedFile[] = [];
  const conflicting: PlannedFile[] = [];

  const blocked = planned.flatMap(({ target }) => blockedReason(cwd, target));
  if (blocked.length > 0) {
    throw new CliError(
      `Cannot write these files:\n${blocked.map((reason) => `- ${reason}`).join('\n')}\nNothing was written.`,
    );
  }

  for (const file of planned) {
    const path = join(cwd, file.target);
    if (!existsSync(path)) toWrite.push(file);
    else if (readFileSync(path, 'utf8') === file.content) {
      result.unchanged.push(file.target);
    } else conflicting.push(file);
  }

  if (conflicting.length > 0 && !yes && !prompter.interactive) {
    throw new CliError(
      `These files already exist:\n${conflicting
        .map(({ target }) => `- ${target}`)
        .join(
          '\n',
        )}\nThis is not a terminal, so nui-kit cannot ask. Run again with --yes to overwrite them.`,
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
