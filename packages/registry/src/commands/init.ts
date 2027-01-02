import { intro, log, outro } from '@clack/prompts';
import { checkAlias } from '../alias.ts';
import {
  AGENTS_FILE,
  CLAUDE_FILE,
  planAgents,
  writeAgentsPlan,
  type AgentsPlan,
} from '../agents.ts';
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
  readRegistryField,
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
 * - a valid config without `--yes`: overwritten with the folders asked, only when
 *   the user agrees;
 * - an invalid config with `--yes`: replaced with the default folders;
 * - an invalid config without `--yes`: replaced with the folders asked when the
 *   user agrees, else the command stops.
 * The `alias` of a valid config is kept, also when it is overwritten.
 * `--registry` sets the `registry` written; without it, the registry of the
 * existing config is kept when that field is valid, else the default.
 *
 * Last, the instructions for coding agents: see `addAgentInstructions`.
 */
export async function init(context: CommandContext): Promise<void> {
  const { cwd, args, yes, registry: registryOption, prompter } = context;
  if (args.length > 0) {
    throw new CliError('nitro-ui-kit init takes no arguments.');
  }
  intro('nitro-ui-kit init');
  const registry =
    registryOption === undefined
      ? undefined
      : parseRegistryOption(registryOption);
  if (!yes && !prompter.interactive) {
    throw new CliError(
      'nitro-ui-kit init asks questions, but this is not a terminal. Run nitro-ui-kit init --yes to use the defaults.',
    );
  }

  const existing = existingConfig(cwd);
  // Before any write: the theme below is added with the alias of the config.
  if (existing !== undefined && !('error' in existing)) {
    checkAlias(existing, cwd);
  }
  let overwrite: boolean;
  if (existing === undefined) {
    overwrite = true;
  } else if ('error' in existing) {
    if (yes) {
      log.warn(`${CONFIG_FILE} is not valid: replacing it (--yes).`);
    } else {
      log.warn(existing.error);
      if (!(await askReplace(prompter))) {
        throw new CliError(
          `Kept ${CONFIG_FILE}, which is not valid. Correct it, or run nitro-ui-kit init again to replace it.`,
        );
      }
    }
    overwrite = true;
  } else {
    overwrite = !yes && (await askOverwrite(prompter));
  }

  if (overwrite) {
    const folders = yes ? { ...DEFAULT_FOLDERS } : await askFolders(prompter);
    writeConfig(cwd, {
      registry: registry ?? existing?.registry ?? DEFAULT_REGISTRY,
      folders,
      // Not asked, and the files already in the app use it.
      ...(existing !== undefined &&
        'alias' in existing && { alias: existing.alias }),
    });
    log.success(`Wrote ${CONFIG_FILE}.`);
  } else if (registry !== undefined && registry !== existing?.registry) {
    // Not overwritten: the config exists and is valid.
    writeConfig(cwd, { ...(existing as Config), registry });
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

  if (context.agents) await addAgentInstructions(context);

  outro('Done.');
}

/**
 * Writes the kit instructions for coding agents in `AGENTS.md`, and makes a
 * `CLAUDE.md` that exists import it: see `planAgents`. Asks first, unless
 * `--yes`. An existing file is never replaced: only the block between the
 * markers is.
 */
async function addAgentInstructions(context: CommandContext): Promise<void> {
  const { cwd, yes, prompter } = context;
  const plan = planAgents(cwd, readConfig(cwd).folders);
  for (const file of plan.unclosed) {
    log.warn(
      `${file} has a nitro-ui-kit:start marker without its end marker: left as it is.`,
    );
  }
  if (plan.changes.length === 0) {
    if (plan.unclosed.length === 0) {
      log.info(`${AGENTS_FILE} already has the kit instructions.`);
    }
    return;
  }
  if (!yes) {
    const agreed = await prompter.confirm({
      message: agentsQuestion(plan),
      initialValue: true,
    });
    if (!agreed) {
      log.info('Wrote no instructions for coding agents.');
      return;
    }
  }
  writeAgentsPlan(cwd, plan);
  for (const { file, action } of plan.changes) {
    log.success(AGENTS_DONE[action](file));
  }
}

const AGENTS_DONE: Record<
  AgentsPlan['changes'][number]['action'],
  (file: string) => string
> = {
  create: (file) =>
    `Wrote ${file}, with the kit instructions for coding agents.`,
  add: (file) =>
    file === CLAUDE_FILE
      ? `Added the import of ${AGENTS_FILE} to ${file}.`
      : `Added the kit instructions for coding agents to ${file}.`,
  update: (file) => `Updated the nitro-ui-kit block of ${file}.`,
};

function agentsQuestion(plan: AgentsPlan): string {
  const files = plan.changes.map((change) => change.file);
  const claude = `import ${AGENTS_FILE} from ${CLAUDE_FILE}, so Claude Code reads it`;
  if (!files.includes(AGENTS_FILE)) {
    return `${claude[0]!.toUpperCase()}${claude.slice(1)}?`;
  }
  const agents = `Write the kit instructions for coding agents in ${AGENTS_FILE}`;
  return files.includes(CLAUDE_FILE)
    ? `${agents}, and ${claude}?`
    : `${agents}?`;
}

/** A config file that does not pass validation: why, and its `registry` when that field is valid. */
interface InvalidConfig {
  error: string;
  registry: string | undefined;
}

/** The existing config, or why it is not valid. `undefined` when there is none. */
function existingConfig(cwd: string): Config | InvalidConfig | undefined {
  if (!configExists(cwd)) return undefined;
  try {
    return readConfig(cwd);
  } catch (error) {
    if (!(error instanceof CliError)) throw error;
    return { error: error.message, registry: readRegistryField(cwd) };
  }
}

function askReplace(prompter: Prompter): Promise<boolean> {
  return prompter.confirm({
    message: `${CONFIG_FILE} is not valid. Replace it?`,
    initialValue: false,
  });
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
