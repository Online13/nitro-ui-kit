import { intro, log, outro, spinner } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';
import { checkPeerDependencies, keptVersions } from '../compatibility.ts';
import {
  CONFIG_FILE,
  readConfig,
  writeConfig,
  type Config,
} from '../config.ts';
import { CliError } from '../errors.ts';
import { checkGitHubImports } from '../github.ts';
import {
  detectPackageManager,
  installCommand,
  missingDependencies,
  runInstall,
} from '../install.ts';
import { lineDiff } from '../compare.ts';
import { nameRegistries } from '../registries.ts';
import { resolveItems, type ResolvedItem } from '../resolve.ts';
import {
  decideFiles,
  planFiles,
  writeFiles,
  type FileDecision,
  type WriteResult,
} from '../write.ts';

export async function add(context: CommandContext): Promise<void> {
  const option = context.diff ? ' --diff' : context.dryRun ? ' --dry-run' : '';
  intro(`nitro-ui-kit add${option}`);
  if (context.args.length === 0) {
    throw new CliError('Name at least one item: nitro-ui-kit add <item...>');
  }
  const config = readConfig(context.cwd);
  await addItems(context.args, config, context);
  outro(option ? 'Nothing was written.' : 'Done.');
}

/**
 * Adds items to the app: resolves them and their dependencies, names the
 * registries the config does not know yet, writes their files with relative
 * imports, then installs their npm dependencies. Used by `add`, and by `init` for
 * the theme. Stops before it writes anything when the app has a version of a
 * package that the items do not support.
 *
 * With `keepExisting`, the named items are written like dependency items: a file
 * that already exists is kept as it is, also with `--yes`. `keepExisting` is the
 * reason, shown with the kept files.
 *
 * With `dryRun` or `diff`, it says what it would do and writes nothing: no file,
 * no config, no install, no question. `diff` also shows the lines that would
 * change in each existing file.
 */
export async function addItems(
  args: string[],
  config: Config,
  { cwd, yes, prompter, fetch, dryRun: dryRunOption, diff }: CommandContext,
  { keepExisting }: { keepExisting?: string } = {},
): Promise<void> {
  const dryRun = Boolean(dryRunOption || diff);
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
    await checkGitHubImports(fetched, fetch);
  } catch (error) {
    progress.error('Could not resolve the items');
    throw error;
  }
  progress.stop(
    `Resolved ${plural(fetched.length, 'item')}: ${fetched
      .map(({ item }) => item.name)
      .join(', ')}`,
  );

  checkPeerDependencies(fetched, cwd);

  const named = await nameRegistries(fetched, config, {
    yes,
    prompter,
    fetch,
    dryRun,
  });
  let { resolved } = named;
  for (const [name, url] of Object.entries(named.added)) {
    if (dryRun) {
      log.info(
        `The registry ${url} has no name in ${CONFIG_FILE}. add would propose "${name}" and write it there. This dry run uses "${name}" and does not change ${CONFIG_FILE}.`,
      );
    } else {
      log.success(
        `Named the registry ${url} "${name}" in ${CONFIG_FILE}. Add its items with nitro-ui-kit add ${name}/<item>.`,
      );
    }
  }
  if (!dryRun && Object.keys(named.added).length > 0) {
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
  if (dryRun) {
    logDryRun(decideFiles(planned, cwd), { diff: Boolean(diff) });
    logKeptVersions(resolved, cwd);
    logPlannedInstall(resolved, cwd);
    return;
  }
  const result = await writeFiles(planned, { cwd, yes, prompter });
  logWriteResult(result, keepExisting ?? 'added as dependencies');
  logKeptVersions(resolved, cwd);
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

/**
 * What a dry run shows for each file: what `add` would do with it. With `diff`,
 * the lines that differ in each existing file that is not up to date, of a
 * requested item or of a dependency item.
 */
function logDryRun(decisions: FileDecision[], { diff }: { diff: boolean }) {
  const list = (status: FileDecision['status']) =>
    decisions
      .filter((file) => file.status === status)
      .map(({ target, item }) => `  ${target} (${item})`)
      .join('\n');
  const groups: [FileDecision['status'], string, string?][] = [
    ['new', 'New, add would write them:'],
    ['up-to-date', 'Already up to date:'],
    [
      'changed',
      'Changed in the app, add would ask before it overwrites them (--yes overwrites them):',
    ],
    [
      'kept',
      'Changed in the app, of items added as dependencies, add would keep them:',
      'To update one, add its item by name: nitro-ui-kit add <item>',
    ],
  ];
  for (const [status, title, hint] of groups) {
    const files = list(status);
    if (files) log.info([title, files, ...(hint ? [hint] : [])].join('\n'));
  }
  if (!diff) return;
  const color = process.stdout.isTTY === true && process.stdout.hasColors();
  for (const file of decisions) {
    if (file.current === undefined || file.status === 'up-to-date') continue;
    log.message(lineDiff(file.target, file.current, file.content, { color }));
  }
}

/** The install command for the npm dependencies the app does not list yet, with those packages. `undefined` when there are none. */
function plannedInstall(resolved: ResolvedItem[], cwd: string) {
  const packages = missingDependencies(resolved, cwd);
  if (packages.length === 0) return undefined;
  const command = installCommand(detectPackageManager(cwd), packages);
  return {
    packages,
    command,
    shown: [command.command, ...command.args].join(' '),
  };
}

function logKeptVersions(resolved: ResolvedItem[], cwd: string) {
  const versions = keptVersions(resolved, cwd);
  if (versions.length === 0) return;
  log.warn(
    `The app has another version of these packages, add keeps it:\n${versions
      .map((line) => `  ${line}`)
      .join('\n')}`,
  );
}

function logPlannedInstall(resolved: ResolvedItem[], cwd: string) {
  const install = plannedInstall(resolved, cwd);
  if (install === undefined) log.info('No npm package to install.');
  else {
    log.info(
      `add would install ${install.packages.join(', ')}:\n  ${install.shown}`,
    );
  }
}

/** Installs the npm dependencies of the resolved items that the app does not list yet, in one command. */
async function installDependencies(
  resolved: ResolvedItem[],
  cwd: string,
): Promise<void> {
  const install = plannedInstall(resolved, cwd);
  if (install === undefined) return;
  log.step(`Installing dependencies: ${install.shown}`);
  await runInstall(install.command, cwd);
  log.success(`Installed ${install.packages.join(', ')}`);
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
