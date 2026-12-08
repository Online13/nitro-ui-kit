import { parseArgs } from 'node:util';
import { cancel } from '@clack/prompts';
import packageJson from '../package.json' with { type: 'json' };
import { add } from './commands/add.ts';
import { init } from './commands/init.ts';
import { CliError } from './errors.ts';
import { terminalPrompter, type Prompter } from './prompts.ts';
import type { Fetch } from './resolve.ts';

export const HELP = `nui-kit ${packageJson.version}

Copy NitroUI kit components into your app.

Usage:
  nui-kit init           Write nitro-ui-kit.config.json and add the kit theme
  nui-kit add <item...>  Add items by name or URL, with their dependencies

Options:
  -y, --yes      Skip prompts: use the default folders, overwrite existing files
  -h, --help     Show this help
  -v, --version  Show the version
`;

export interface CommandContext {
  /** App root: the folder the command runs in. */
  cwd: string;
  /** Positional arguments after the command name. */
  args: string[];
  /** `--yes`: no prompts, defaults and overwrites. */
  yes: boolean;
  prompter: Prompter;
  /** Fetches registry items. Tests replace it. */
  fetch: Fetch;
}

const commands: Record<string, (context: CommandContext) => Promise<void>> = {
  init,
  add,
};

/** Runs the CLI with the given arguments (without `node` and the script path). Returns the exit code. */
export async function run(
  argv: string[],
  {
    cwd = process.cwd(),
    prompter = terminalPrompter,
    fetch = globalThis.fetch,
  }: { cwd?: string; prompter?: Prompter; fetch?: Fetch } = {},
): Promise<number> {
  try {
    const { values, positionals } = parseArgs({
      args: argv,
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        yes: { type: 'boolean', short: 'y' },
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
        `Unknown command "${name}". Run nui-kit --help to see the commands.`,
      );
    }

    await command({ cwd, args, yes: values.yes ?? false, prompter, fetch });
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
