import { intro, log, outro, spinner } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';
import { readConfig } from '../config.ts';
import { CliError } from '../errors.ts';
import { resolveItems } from '../resolve.ts';
import { planFiles, writeFiles, type WriteResult } from '../write.ts';

export async function add({
  cwd,
  args,
  yes,
  prompter,
}: CommandContext): Promise<void> {
  intro('nui-kit add');
  if (args.length === 0) {
    throw new CliError('Name at least one item: nui-kit add <item...>');
  }
  const config = readConfig(cwd);

  const progress = spinner();
  progress.start('Resolving items');
  let resolved;
  try {
    resolved = await resolveItems(args, config.registry);
  } catch (error) {
    progress.error('Could not resolve the items');
    throw error;
  }
  progress.stop(
    `Resolved ${plural(resolved.length, 'item')}: ${resolved
      .map(({ item }) => item.name)
      .join(', ')}`,
  );

  const planned = planFiles(resolved, config.folders);
  const result = await writeFiles(planned, { cwd, yes, prompter });
  logWriteResult(result);

  outro('Done.');
}

export function logWriteResult({
  written,
  skipped,
  unchanged,
  kept,
}: WriteResult) {
  const list = (paths: string[]) => paths.map((path) => `  ${path}`).join('\n');
  if (written.length > 0) {
    log.success(`Wrote ${plural(written.length, 'file')}:\n${list(written)}`);
  }
  if (unchanged.length > 0) {
    log.info(`Already up to date:\n${list(unchanged)}`);
  }
  if (skipped.length > 0) {
    log.warn(`Skipped (kept your version):\n${list(skipped)}`);
  }
  if (kept.length > 0) {
    log.info(
      `Kept as they are (already in the app, added as dependencies):\n${list(
        kept.map(({ target, item }) => `${target} (${item})`),
      )}\nTo update one, add its item by name: nui-kit add <item>`,
    );
  }
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
