import { intro, log, outro, spinner } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';
import { readConfig, type Config } from '../config.ts';
import { CliError } from '../errors.ts';
import {
  detectPackageManager,
  installCommand,
  missingDependencies,
  runInstall,
} from '../install.ts';
import { resolveItems, type ResolvedItem } from '../resolve.ts';
import { planFiles, writeFiles, type WriteResult } from '../write.ts';

export async function add(context: CommandContext): Promise<void> {
  intro('nitro-ui-kit add');
  if (context.args.length === 0) {
    throw new CliError('Name at least one item: nitro-ui-kit add <item...>');
  }
  const config = readConfig(context.cwd);
  await addItems(context.args, config, context);
  outro('Done.');
}

/**
 * Adds items to the app: resolves them and their dependencies, writes their files
 * with relative imports, then installs their npm dependencies. Used by `add`, and
 * by `init` for the theme.
 *
 * With `keepExisting`, the named items are written like dependency items: a file
 * that already exists is kept as it is, also with `--yes`. `keepExisting` is the
 * reason, shown with the kept files.
 */
export async function addItems(
  args: string[],
  config: Config,
  { cwd, yes, prompter, fetch }: CommandContext,
  { keepExisting }: { keepExisting?: string } = {},
): Promise<void> {
  const progress = spinner();
  progress.start('Resolving items');
  let resolved;
  try {
    resolved = await resolveItems(args, config.registry, fetch);
  } catch (error) {
    progress.error('Could not resolve the items');
    throw error;
  }
  progress.stop(
    `Resolved ${plural(resolved.length, 'item')}: ${resolved
      .map(({ item }) => item.name)
      .join(', ')}`,
  );

  if (keepExisting !== undefined) {
    resolved = resolved.map((item) => ({ ...item, requested: false }));
  }
  const planned = planFiles(resolved, config.folders);
  const result = await writeFiles(planned, { cwd, yes, prompter });
  logWriteResult(result, keepExisting ?? 'added as dependencies');
  await installDependencies(resolved, cwd);
}

function logWriteResult(
  { written, skipped, unchanged, kept }: WriteResult,
  keptReason: string,
) {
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
      `Kept as they are (already in the app, ${keptReason}):\n${list(
        kept.map(({ target, item }) => `${target} (${item})`),
      )}\nTo update one, add its item by name: nitro-ui-kit add <item>`,
    );
  }
}

/** Installs the npm dependencies of the resolved items that the app does not list yet, in one command. */
async function installDependencies(
  resolved: ResolvedItem[],
  cwd: string,
): Promise<void> {
  const packages = missingDependencies(resolved, cwd);
  if (packages.length === 0) return;
  const command = installCommand(detectPackageManager(cwd), packages);
  log.step(
    `Installing dependencies: ${[command.command, ...command.args].join(' ')}`,
  );
  await runInstall(command, cwd);
  log.success(`Installed ${packages.join(', ')}`);
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
