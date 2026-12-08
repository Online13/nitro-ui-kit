import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import packageJson from '../package.json' with { type: 'json' };
import { runCli } from './helpers.ts';

describe('nui-kit', () => {
  test('--version prints the package version', async () => {
    const result = await runCli(['--version']);
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe(packageJson.version);
  });

  test('--help lists the commands', async () => {
    const result = await runCli(['--help']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('nui-kit init');
    expect(result.stdout).toContain('nui-kit add <item...>');
  });

  test('no argument prints the help', async () => {
    const result = await runCli([]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Usage:');
  });

  test('dispatches init and add', async () => {
    expect((await runCli(['init'])).stdout).toContain('nui-kit init');
    expect((await runCli(['add'])).stdout).toContain('nui-kit add');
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
