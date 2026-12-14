/**
 * The comparison of a file of the app with a file of a registry, used by
 * everything that compares them: the "already up to date" check of `add`,
 * `add --dry-run` and `add --diff`. Its implementation can change without
 * changing its callers.
 */
import { styleText } from 'node:util';
import { structuredPatch } from 'diff';

/** Whether two file contents are the same: the same text. */
export function sameContent(current: string, next: string): boolean {
  return current === next;
}

/** Lines of context around each change. */
const CONTEXT_LINES = 3;

/**
 * The lines that differ between `current`, the file of the app, and `next`, the
 * file of the registry, as a unified diff: a header with the path, then each
 * block of changes, with lines of `current` marked `-`, lines of `next` marked `+`,
 * and a few lines of context. Empty when the contents are the same. With `color`,
 * the lines are coloured for a terminal.
 */
export function lineDiff(
  path: string,
  current: string,
  next: string,
  { color = false }: { color?: boolean } = {},
): string {
  if (sameContent(current, next)) return '';
  const { hunks } = structuredPatch(path, path, current, next, '', '', {
    context: CONTEXT_LINES,
  });
  const paint = (format: Parameters<typeof styleText>[0], text: string) =>
    color ? styleText(format, text, { validateStream: false }) : text;
  const lines = [
    paint('bold', `--- ${path} (app)`),
    paint('bold', `+++ ${path} (registry)`),
  ];
  for (const hunk of hunks) {
    lines.push(
      paint(
        'cyan',
        `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`,
      ),
    );
    for (const line of hunk.lines) {
      if (line.startsWith('-')) lines.push(paint('red', line));
      else if (line.startsWith('+')) lines.push(paint('green', line));
      else if (line.startsWith('\\')) lines.push(paint('dim', line));
      else lines.push(line);
    }
  }
  return lines.join('\n');
}
