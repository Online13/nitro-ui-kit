import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run } from '../src/cli.ts';
import {
  CONFIG_FILE,
  invalidFolderReason,
  normalizeFolder,
  readConfig,
} from '../src/config.ts';
import { runCli, scriptedPrompter, tempDir } from './helpers.ts';

const DEFAULT_CONFIG = {
  registry: 'https://nitro-ui-kit.dev/r',
  folders: {
    component: 'src/components/ui',
    hook: 'src/hooks',
    theme: 'src/theme',
  },
};

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

describe('nui-kit init', () => {
  test('--yes writes the config with the default folders', async () => {
    const app = tempDir();
    const result = await runCli(['init', '--yes'], { cwd: app });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`Wrote ${CONFIG_FILE}`);
    expect(readJson(join(app, CONFIG_FILE))).toEqual(DEFAULT_CONFIG);
  });

  test('stops without a terminal and without --yes, and writes nothing', async () => {
    const app = tempDir();
    const result = await runCli(['init'], { cwd: app });
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain(
      'Run nui-kit init --yes to use the defaults.',
    );
    expect(existsSync(join(app, CONFIG_FILE))).toBe(false);
  });

  test('asks for each target folder', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter(['./app/ui/', undefined, 'app\\theme']);
    expect(await run(['init'], { cwd: app, prompter })).toBe(0);
    expect(prompter.asked).toEqual([
      'Folder for components',
      'Folder for hooks',
      'Folder for the theme',
    ]);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      ...DEFAULT_CONFIG,
      folders: { component: 'app/ui', hook: 'src/hooks', theme: 'app/theme' },
    });
  });

  test('the folder prompts refuse a folder outside the app root', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter([]);
    const refusals: (string | undefined)[] = [];
    prompter.text = async ({ initialValue, validate }) => {
      refusals.push(validate?.('../ui'));
      return initialValue;
    };
    expect(await run(['init'], { cwd: app, prompter })).toBe(0);
    expect(refusals).toEqual(
      Array(3).fill('Use a folder inside the app root, without ".."'),
    );
  });

  test('keeps an existing config when the user declines', async () => {
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), '{"custom": true}\n');
    const prompter = scriptedPrompter([false]);
    expect(await run(['init'], { cwd: app, prompter })).toBe(0);
    expect(prompter.asked).toEqual([
      `${CONFIG_FILE} already exists. Overwrite it?`,
    ]);
    expect(readFileSync(join(app, CONFIG_FILE), 'utf8')).toBe(
      '{"custom": true}\n',
    );
  });

  test('overwrites an existing config when the user agrees, keeping its registry', async () => {
    const app = tempDir();
    const registry = 'http://localhost:4321/r';
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({ ...DEFAULT_CONFIG, registry }),
    );
    const prompter = scriptedPrompter([true, 'ui', 'hooks', 'theme']);
    expect(await run(['init'], { cwd: app, prompter })).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      registry,
      folders: { component: 'ui', hook: 'hooks', theme: 'theme' },
    });
  });

  test('--yes overwrites an existing config without asking', async () => {
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), '{}');
    const result = await runCli(['init', '-y'], { cwd: app });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('overwriting it (--yes)');
    expect(readJson(join(app, CONFIG_FILE))).toEqual(DEFAULT_CONFIG);
  });

  test('rejects arguments', async () => {
    const result = await runCli(['init', 'button'], { cwd: tempDir() });
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain('takes no arguments');
  });
});

describe('folders', () => {
  test.each([
    '',
    '  ',
    '/abs/ui',
    'C:/ui',
    '..',
    '../outside',
    'src/../../outside',
    'src\\..\\..\\outside',
  ])('rejects %p', (folder) => {
    expect(invalidFolderReason(folder)).toBeString();
  });

  test.each([
    ['src/ui', 'src/ui'],
    ['./src/ui/', 'src/ui'],
    ['src\\ui', 'src/ui'],
    ['.', '.'],
  ])('normalizes %p to %p', (folder, expected) => {
    expect(invalidFolderReason(folder)).toBeUndefined();
    expect(normalizeFolder(folder)).toBe(expected);
  });
});

describe('readConfig', () => {
  test('reads a config, with the default registry when it is left out', async () => {
    const app = tempDir();
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({ folders: DEFAULT_CONFIG.folders }),
    );
    expect(readConfig(app)).toEqual(DEFAULT_CONFIG);
  });

  test('tells the user to run init when there is no config', async () => {
    expect(() => readConfig(tempDir())).toThrow('Run nui-kit init first.');
  });

  test('rejects a folder outside the app root', () => {
    const app = tempDir();
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({
        folders: { ...DEFAULT_CONFIG.folders, component: '../outside' },
      }),
    );
    expect(() => readConfig(app)).toThrow('at folders.component');
  });

  test('names the invalid field', () => {
    const app = tempDir();
    writeFileSync(
      join(app, CONFIG_FILE),
      JSON.stringify({ folders: { component: 'ui', hook: 'hooks' } }),
    );
    expect(() => readConfig(app)).toThrow('folders.theme');
  });
});
