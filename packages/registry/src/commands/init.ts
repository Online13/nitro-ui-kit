import { intro, log, outro } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';
import {
  CONFIG_FILE,
  configExists,
  DEFAULT_FOLDERS,
  DEFAULT_REGISTRY,
  invalidFolderReason,
  normalizeFolder,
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

export async function init(context: CommandContext): Promise<void> {
  const { cwd, args, yes, prompter } = context;
  if (args.length > 0) {
    throw new CliError('nui-kit init takes no arguments.');
  }
  intro('nui-kit init');
  if (!yes && !prompter.interactive) {
    throw new CliError(
      'nui-kit init asks questions, but this is not a terminal. Run nui-kit init --yes to use the defaults.',
    );
  }

  if (await shouldWriteConfig(cwd, yes, prompter)) {
    const folders = yes ? { ...DEFAULT_FOLDERS } : await askFolders(prompter);
    writeConfig(cwd, { registry: existingRegistry(cwd), folders });
    log.success(`Wrote ${CONFIG_FILE}.`);
  } else {
    log.info(`Kept the existing ${CONFIG_FILE}.`);
  }

  // Every component reads the theme, and components do not list it as a
  // dependency: init always adds it.
  log.step('Adding the kit theme');
  await addItems([THEME_ITEM], readConfig(cwd), context);

  outro('Done.');
}

/** An existing config is overwritten with `--yes`, or when the user agrees. */
async function shouldWriteConfig(
  cwd: string,
  yes: boolean,
  prompter: Prompter,
): Promise<boolean> {
  if (!configExists(cwd)) return true;
  if (yes) {
    log.warn(`${CONFIG_FILE} already exists: overwriting it (--yes).`);
    return true;
  }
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

/** Keeps the registry of a valid existing config, so re-running init does not reset it. */
function existingRegistry(cwd: string): string {
  if (!configExists(cwd)) return DEFAULT_REGISTRY;
  try {
    return readConfig(cwd).registry;
  } catch {
    return DEFAULT_REGISTRY;
  }
}
