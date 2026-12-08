import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Prompter } from '../src/prompts.ts';

export const ENTRY = join(import.meta.dir, '..', 'src', 'index.ts');
export const FIXTURES = join(import.meta.dir, 'fixtures');

export interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the CLI on Node, as users run it, in `cwd`. */
export function runCli(
  args: string[],
  options: { cwd?: string; env?: Record<string, string> } = {},
): CliResult {
  const result = spawnSync('node', [ENTRY, ...args], {
    cwd: options.cwd ?? tmpdir(),
    env: { ...process.env, ...options.env },
    encoding: 'utf8',
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

/**
 * A prompter that gives `answers` in order and records the questions. A text
 * answer of `undefined` keeps the initial value.
 */
export function scriptedPrompter(
  answers: (string | boolean | undefined)[],
): Prompter & { asked: string[] } {
  const queue = [...answers];
  const asked: string[] = [];
  const next = (message: string) => {
    asked.push(message);
    if (queue.length === 0) throw new Error(`Unexpected prompt: ${message}`);
    return queue.shift();
  };
  return {
    interactive: true,
    asked,
    async text({ message, initialValue, validate }) {
      const answer = next(message);
      const value = typeof answer === 'string' ? answer : initialValue;
      const error = validate?.(value);
      if (error) throw new Error(`Invalid answer "${value}": ${error}`);
      return value;
    },
    async confirm({ message }) {
      const answer = next(message);
      if (typeof answer !== 'boolean') {
        throw new Error(`Expected a yes/no answer for: ${message}`);
      }
      return answer;
    },
  };
}

export function tempDir(prefix = 'nui-kit-'): string {
  return mkdtempSync(join(tmpdir(), prefix));
}
