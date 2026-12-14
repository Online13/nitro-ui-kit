import { intro, log, outro, spinner } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';
import {
  CONFIG_FILE,
  readConfig,
  writeConfig,
  type Config,
} from '../config.ts';
import { CliError } from '../errors.ts';
import {
  detectPackageManager,
  installCommand,
  missingDependencies,
  runInstall,
} from '../install.ts';
import { nameRegistries } from '../registries.ts';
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
 * Adds items to the app: resolves them and their dependencies, names the
 * registries the config does not know yet, writes their files with relative
 * imports, then installs their npm dependencies. Used by `add`, and by `init` for
 * the theme.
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
  let fetched;
  try {
    fetched = await resolveItems(
      args,
      config.registry,
      fetch,
      undefined,
      config.registries,
    );
  } catch (error) {
    progress.error('Could not resolve the items');
    throw error;
  }
  progress.stop(
    `Resolved ${plural(fetched.length, 'item')}: ${fetched
      .map(({ item }) => item.name)
      .join(', ')}`,
  );

  const named = await nameRegistries(fetched, config, { yes, prompter, fetch });
  let { resolved } = named;
  for (const [name, url] of Object.entries(named.added)) {
    log.success(
      `Named the registry ${url} "${name}" in ${CONFIG_FILE}. Add its items with nitro-ui-kit add ${name}/<item>.`,
    );
  }
  if (Object.keys(named.added).length > 0) {
    // Written before the files: a file in a registry folder always has its
    // registry in the config.
    writeConfig(cwd, {
      ...config,
      registries: { ...config.registries, ...named.added },
    });
  }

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
