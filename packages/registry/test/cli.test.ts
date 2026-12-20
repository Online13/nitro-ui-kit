import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import packageJson from '../package.json' with { type: 'json' };
import { runCli, tempDir } from './helpers.ts';

describe('nitro-ui-kit', () => {
  test('--version prints the package version', async () => {
    const result = await runCli(['--version']);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(packageJson.version);
  });

  test('--help lists the commands', async () => {
    const result = await runCli(['--help']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('nitro-ui-kit init');
    expect(result.stdout).toContain('nitro-ui-kit add <item...>');
    expect(result.stdout).toContain('nitro-ui-kit info');
    expect(result.stdout).toContain(
      '  --json            info, diff: print JSON only, for scripts and agents',
    );
    expect(result.stdout).toContain(
      [
        '  -y, --yes         Skip prompts: init keeps a valid existing config (or uses',
        '                    the defaults) and the theme files the app already has; add',
        '                    overwrites the existing files of the items you name',
        '  --registry <url>  init: registry to write in the config, a URL or a GitHub',
        '                    repository (<owner>/<repo>)',
        '  --no-agents       init: do not write the instructions for coding agents',
        '  --dry-run         add: list what add would do with each file and package,',
        '                    without writing anything',
        '  --diff            add: as --dry-run, and show the lines that would change',
      ].join('\n'),
    );
    expect(result.stdout).not.toContain('overwrite existing files');
  });

  test('no argument prints the help', async () => {
    const result = await runCli([]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Usage:');
  });

  test('dispatches init and add', async () => {
    // Without a terminal, init stops with a message of its own.
    const init = await runCli(['init'], { cwd: tempDir() });
    expect(init.status).toBe(1);
    expect(init.output).toContain('nitro-ui-kit init asks questions');

    // Without an item, add stops with a message of its own.
    const add = await runCli(['add']);
    expect(add.status).toBe(1);
    expect(add.output).toContain('Name at least one item');
  });

  test('an unknown command fails', async () => {
    const result = await runCli(['remove']);
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain('Unknown command "remove"');
  });

  test('an unknown option fails', async () => {
    const result = await runCli(['--nope']);
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain("Unknown option '--nope'");
  });
});

describe('runtime', () => {
  test('the CLI source uses no Bun-only APIs', async () => {
    const src = join(import.meta.dir, '..', 'src');
    const files = readdirSync(src, { recursive: true, encoding: 'utf8' });
    for (const file of files.filter((name) => name.endsWith('.ts'))) {
      const source = readFileSync(join(src, file), 'utf8');
      expect({
        file,
        bun: /\bBun\.|from ['"]bun(:[\w-]+)?['"]/.test(source),
      }).toEqual({
        file,
        bun: false,
      });
    }
  });
});
