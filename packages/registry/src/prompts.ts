import { confirm, isCancel, text } from '@clack/prompts';
import { CliError } from './errors.ts';

/** The questions a command can ask. Tests replace it with scripted answers. */
export interface Prompter {
  /** Whether the user can answer: stdin and stdout are terminals. */
  interactive: boolean;
  text(options: {
    message: string;
    initialValue: string;
    validate?: (value: string) => string | undefined;
  }): Promise<string>;
  confirm(options: {
    message: string;
    initialValue?: boolean;
  }): Promise<boolean>;
}

function answered<T>(value: T | symbol): T {
  if (isCancel(value)) throw new CliError('Cancelled.');
  return value as T;
}

/** Prompts in the terminal with `@clack/prompts`. Ctrl+C stops the command. */
export const terminalPrompter: Prompter = {
  interactive: Boolean(process.stdin.isTTY && process.stdout.isTTY),
  async text({ message, initialValue, validate }) {
    return answered<string>(
      await text({
        message,
        initialValue,
        defaultValue: initialValue,
        validate: validate && ((value) => validate(value ?? '')),
      }),
    );
  },
  async confirm({ message, initialValue }) {
    return answered<boolean>(await confirm({ message, initialValue }));
  },
};
