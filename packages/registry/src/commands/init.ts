import { intro, log, outro } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';
import {
  CONFIG_FILE,
  configExists,
  DEFAULT_FOLDERS,
  DEFAULT_REGISTRY,
  invalidFolderReason,
  normalizeFolder,
  parseRegistryOption,
  readConfig,
  writeConfig,
  type Config,
} from '../config.ts';
import { CliError } from '../errors.ts';
import { addItems } from './add.ts';
import type { Prompter } from '../prompts.ts';
import { FILE_TYPES, type FileType } from '../schema.ts';

const FOLDER_LABELS: Record<FileType, string> = {
  component: 'Folder for components',
  hook: 'Folder for hooks',
  theme: 'Folder for the theme',
};

/** Name of the theme item, fetched from the configured registry. */
export const THEME_ITEM = 'theme';

/**
 * Writes the config, then adds the theme from the registry of the config. A
 * theme file that already exists with other content is kept with `--yes`, and
 * asks before it is overwritten without `--yes`. The config:
 * - no config: the folders asked (defaults with `--yes`);
 * - a valid config with `--yes`: kept as it is;
 * - an invalid config with `--yes`: replaced with the defaults;
 * - an existing config without `--yes`: overwritten with the folders asked, only
 *   when the user agrees.
 * `--registry` sets the `registry` written; without it, the registry of a valid
 * existing config is kept, else the default.
 */
export async function init(context: CommandContext): Promise<void> {
  const { cwd, args, yes, registry: registryOption, prompter } = context;
  if (args.length > 0) {
    throw new CliError('nui-kit init takes no arguments.');
  }
  intro('nui-kit init');
  const registry =
    registryOption === undefined
      ? undefined
      : parseRegistryOption(registryOption);
  if (!yes && !prompter.interactive) {
    throw new CliError(
      'nui-kit init asks questions, but this is not a terminal. Run nui-kit init --yes to use the defaults.',
    );
  }

  const existing = existingConfig(cwd);
  const overwrite =
    existing === undefined ||
    (yes && existing === 'invalid') ||
    (!yes && (await askOverwrite(prompter)));

  if (overwrite) {
    if (existing === 'invalid' && yes) {
      log.warn(`${CONFIG_FILE} is not valid: replacing it (--yes).`);
    }
    const folders = yes ? { ...DEFAULT_FOLDERS } : await askFolders(prompter);
    const kept = existing === 'invalid' ? undefined : existing?.registry;
    writeConfig(cwd, {
      registry: registry ?? kept ?? DEFAULT_REGISTRY,
      folders,
    });
    log.success(`Wrote ${CONFIG_FILE}.`);
  } else if (
    registry !== undefined &&
    (existing === 'invalid' || registry !== existing?.registry)
  ) {
    // An invalid config cannot take the new registry: readConfig throws its error.
    const config = existing === 'invalid' ? readConfig(cwd) : existing!;
    writeConfig(cwd, { ...config, registry });
    log.success(
      `Kept the folders of ${CONFIG_FILE}, set its registry to ${registry}.`,
    );
  } else {
    log.info(`Kept the existing ${CONFIG_FILE}.`);
  }

  // Every component reads the theme, and components do not list it as a
  // dependency: init always adds it. With --yes there is no question to ask, so
  // a theme the app already has is kept: the app may have changed it.
  log.step('Adding the kit theme');
  await addItems(
    [THEME_ITEM],
    readConfig(cwd),
    context,
    yes ? { keepExisting: 'init --yes does not overwrite the theme' } : {},
  );

  outro('Done.');
}

/** The existing config, `'invalid'` when it does not pass validation, `undefined` when there is none. */
function existingConfig(cwd: string): Config | 'invalid' | undefined {
  if (!configExists(cwd)) return undefined;
  try {
    return readConfig(cwd);
  } catch {
    return 'invalid';
  }
}

function askOverwrite(prompter: Prompter): Promise<boolean> {
  return prompter.confirm({
    message: `${CONFIG_FILE} already exists. Overwrite it?`,
    initialValue: false,
  });
}

async function askFolders(prompter: Prompter): Promise<Config['folders']> {
  const folders = { ...DEFAULT_FOLDERS };
  for (const type of FILE_TYPES) {
    const answer = await prompter.text({
      message: FOLDER_LABELS[type],
      initialValue: DEFAULT_FOLDERS[type],
      validate: invalidFolderReason,
    });
    folders[type] = normalizeFolder(answer);
  }
  return folders;
}
