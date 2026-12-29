import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, normalize } from 'node:path';
import { buildRegistry } from '../src/build.ts';
import { CONFIG_FILE } from '../src/config.ts';
import type { Choice, Prompter } from '../src/prompts.ts';

export const ENTRY = join(import.meta.dir, '..', 'src', 'index.ts');
export const FIXTURES = join(import.meta.dir, 'fixtures');

export interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
  /** stdout and stderr together. */
  output: string;
}

/**
 * Runs the CLI on Node, as users run it, in `cwd`. `entry` defaults to the source
 * entry, `src/index.ts`. Asynchronous, so a registry
 * served by the test process keeps answering.
 */
export function runCli(
  args: string[],
  options: { cwd?: string; env?: Record<string, string>; entry?: string } = {},
): Promise<CliResult> {
  return new Promise((resolve, reject) => {
    const child = spawn('node', [options.entry ?? ENTRY, ...args], {
      cwd: options.cwd ?? tmpdir(),
      env: { ...process.env, ...options.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('close', (status) =>
      resolve({ status, stdout, stderr, output: stdout + stderr }),
    );
  });
}

/**
 * A prompter that gives `answers` in order and records the questions. A text
 * answer of `undefined` keeps the initial value. A multiselect answer is the
 * array of the checked values; the choices it was given are in `choices`.
 */
export function scriptedPrompter(
  answers: (string | boolean | string[] | undefined)[],
): Prompter & { asked: string[]; choices: Choice[][] } {
  const queue = [...answers];
  const asked: string[] = [];
  const choices: Choice[][] = [];
  const next = (message: string) => {
    asked.push(message);
    if (queue.length === 0) throw new Error(`Unexpected prompt: ${message}`);
    return queue.shift();
  };
  return {
    interactive: true,
    asked,
    choices,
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
    async multiselect({ message, choices: given }) {
      choices.push(given);
      const answer = next(message);
      if (!Array.isArray(answer) || answer.length === 0) {
        throw new Error(`Expected checked values for: ${message}`);
      }
      const values = given.map(({ value }) => value);
      const unknown = answer.find((value) => !values.includes(value));
      if (unknown) throw new Error(`"${unknown}" is not a choice: ${message}`);
      return answer;
    },
  };
}

export function tempDir(prefix = 'nitro-ui-kit-'): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

/** Builds the fixture registry `test/fixtures/<name>` into a temp folder and returns it. */
export function buildFixture(name: string): string {
  const out = tempDir(`nitro-ui-kit-${name}-`);
  buildRegistry({ index: join(FIXTURES, name, 'registry.json'), out });
  return out;
}

/**
 * Serves folders of built items over HTTP: `routes` maps a path prefix (`/r`) to a
 * folder. Stop the server with `server.stop()`.
 */
export function serveRegistries(routes: Record<string, string>) {
  return Bun.serve({
    port: 0,
    fetch(request) {
      const { pathname } = new URL(request.url);
      for (const [prefix, folder] of Object.entries(routes)) {
        if (!pathname.startsWith(`${prefix}/`)) continue;
        const file = normalize(join(folder, pathname.slice(prefix.length)));
        if (!file.startsWith(folder)) break;
        try {
          return new Response(readFileSync(file), {
            headers: { 'content-type': 'application/json' },
          });
        } catch {
          break;
        }
      }
      return new Response('Not found', { status: 404 });
    },
  });
}

/**
 * A fetch that answers `<base>/<name>.json` with the built items of `folder`, for
 * tests that run the CLI in-process.
 */
export function folderFetch(folder: string, base: string) {
  return async (url: string): Promise<Response> => {
    const prefix = `${base}/`;
    if (!url.startsWith(prefix)) {
      return new Response('Not found', { status: 404 });
    }
    try {
      return new Response(readFileSync(join(folder, url.slice(prefix.length))));
    } catch {
      return new Response('Not found', { status: 404 });
    }
  };
}

export const DEFAULT_FOLDERS = {
  component: 'src/components/ui',
  hook: 'src/hooks',
  theme: 'src/theme',
};

/**
 * A temp app with a `package.json` and a config that points at `registry`. The
 * `package.json` lists the npm dependency of the fixture kit by default, so `add`
 * installs nothing.
 */
export function createApp(
  registry: string,
  folders: Record<string, string> = DEFAULT_FOLDERS,
  dependencies: Record<string, string> = { 'fixture-color': '1.0.0' },
): string {
  const app = tempDir('nitro-ui-kit-app-');
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify({ name: 'app', dependencies }, null, 2),
  );
  writeFileSync(
    join(app, CONFIG_FILE),
    JSON.stringify({ registry, folders }, null, 2),
  );
  return app;
}
