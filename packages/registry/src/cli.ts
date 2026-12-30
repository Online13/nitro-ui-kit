import { parseArgs } from 'node:util';
import { cancel } from '@clack/prompts';
import packageJson from '../package.json' with { type: 'json' };
import { add } from './commands/add.ts';
import { diff } from './commands/diff.ts';
import { info } from './commands/info.ts';
import { init } from './commands/init.ts';
import { CliError } from './errors.ts';
import { withGitHub, type HeadCommit } from './github.ts';
import { terminalPrompter, type Prompter } from './prompts.ts';
import type { Fetch } from './resolve.ts';

export const HELP = `nitro-ui-kit ${packageJson.version}

Copy NitroUI kit components into your app.

Usage:
  nitro-ui-kit init           Write nitro-ui-kit.config.json, add the kit theme and
                              the instructions for coding agents in AGENTS.md
  nitro-ui-kit add <item...>  Add items by name, <registry>/<name>, URL or
                              <owner>/<repo>/<name> (a public GitHub
                              repository), with their dependencies
  nitro-ui-kit add            Check the components and hooks to add in a list
                              of the registry of the config
  nitro-ui-kit info           List the registries of the app, their items and
                              which are installed
  nitro-ui-kit diff           List the installed items that differ from their
                              registry

Options:
  -y, --yes         Skip prompts: init keeps a valid existing config (or uses
                    the defaults) and the theme files the app already has; add
                    overwrites the existing files of the items you name
  --registry <url>  init: registry to write in the config, a URL or a GitHub
                    repository (<owner>/<repo>)
  --no-agents       init: do not write the instructions for coding agents
  --dry-run         add: list what add would do with each file and package,
                    without writing anything
  --diff            add: as --dry-run, and show the lines that would change
  --json            info, diff: print JSON only, for scripts and agents
  -h, --help        Show this help
  -v, --version     Show the version
`;

export interface CommandContext {
  /** App root: the folder the command runs in. */
  cwd: string;
  /** Positional arguments after the command name. */
  args: string[];
  /**
   * `--yes`: no prompts. `init` keeps a valid existing config (or uses the
   * defaults); `add` overwrites the existing files of the items you name. Existing
   * files of dependency items are kept, with or without it.
   */
  yes: boolean;
  /** `--registry <url or owner/repo>`, an option of `init`. */
  registry?: string;
  /** `false` with `--no-agents`, an option of `init`: no instructions for coding agents. */
  agents: boolean;
  /** `--dry-run`, an option of `add`: say what `add` would do, write nothing. */
  dryRun?: boolean;
  /** `--diff`, an option of `add`: as `--dry-run`, and show the lines that would change. */
  diff?: boolean;
  /** `--json`, an option of `info` and `diff`. */
  json?: boolean;
  prompter: Prompter;
  /** Fetches registry items, also those of a GitHub repository (see `withGitHub`). */
  fetch: Fetch;
}

const commands: Record<string, (context: CommandContext) => Promise<void>> = {
  init,
  add,
  info,
  diff,
};

/** Runs the CLI with the given arguments (without `node` and the script path). Returns the exit code. */
export async function run(
  argv: string[],
  {
    cwd = process.cwd(),
    prompter = terminalPrompter,
    fetch = globalThis.fetch,
    headCommit,
  }: {
    cwd?: string;
    prompter?: Prompter;
    /** Tests replace it, and `headCommit`. */
    fetch?: Fetch;
    headCommit?: HeadCommit;
  } = {},
): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        yes: { type: 'boolean', short: 'y' },
        registry: { type: 'string' },
        'no-agents': { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        diff: { type: 'boolean' },
        json: { type: 'boolean' },
      },
      allowPositionals: true,
    });

    if (values.version) {
      process.stdout.write(`${packageJson.version}\n`);
      return 0;
    }

    const [name, ...args] = positionals;
    if (values.help || name === undefined) {
      process.stdout.write(HELP);
      return 0;
    }

    const command = commands[name];
    if (!command) {
      throw new CliError(
        `Unknown command "${name}". Run nitro-ui-kit --help to see the commands.`,
      );
    }

    if (values.registry !== undefined && name !== 'init') {
      throw new CliError('--registry is an option of nitro-ui-kit init.');
    }
    if (values['no-agents'] && name !== 'init') {
      throw new CliError('--no-agents is an option of nitro-ui-kit init.');
    }
    for (const option of ['dry-run', 'diff'] as const) {
      if (values[option] && name !== 'add') {
        throw new CliError(`--${option} is an option of nitro-ui-kit add.`);
      }
    }
    if (values.json && name !== 'info' && name !== 'diff') {
      throw new CliError(
        '--json is an option of nitro-ui-kit info and nitro-ui-kit diff.',
      );
    }

    await command({
      cwd,
      args,
      yes: values.yes ?? false,
      registry: values.registry,
      agents: !values['no-agents'],
      dryRun: values['dry-run'],
      diff: values.diff,
      json: values.json ?? false,
      prompter,
      fetch: withGitHub(fetch, headCommit),
    });
    return 0;
  } catch (error) {
    cancel(errorMessage(error));
    return 1;
  }
}

function errorMessage(error: unknown): string {
  if (error instanceof CliError) return error.message;
  if (error instanceof Error && 'code' in error) {
    // Errors of `parseArgs` (unknown option, missing value).
    if (String(error.code).startsWith('ERR_PARSE_ARGS')) return error.message;
  }
  if (error instanceof Error) return error.stack ?? error.message;
  return String(error);
}
