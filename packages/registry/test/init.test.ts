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

  test('--yes keeps a valid existing config as it is', async () => {
    const app = tempDir();
    const text = `${JSON.stringify({
      registry: 'http://localhost:4321/r',
      folders: { component: 'app/ui', hook: 'app/hooks', theme: 'app/theme' },
    })}\n`;
    writeFileSync(join(app, CONFIG_FILE), text);
    const result = await runCli(['init', '-y'], { cwd: app });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`Kept the existing ${CONFIG_FILE}`);
    expect(readFileSync(join(app, CONFIG_FILE), 'utf8')).toBe(text);
  });

  test('--yes replaces an invalid config with the defaults', async () => {
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), '{}');
    const result = await runCli(['init', '-y'], { cwd: app });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('is not valid: replacing it (--yes)');
    expect(readJson(join(app, CONFIG_FILE))).toEqual(DEFAULT_CONFIG);
  });

  test('rejects arguments', async () => {
    const result = await runCli(['init', 'button'], { cwd: tempDir() });
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain('takes no arguments');
  });
});

describe('nui-kit init --registry', () => {
  const registry = 'http://localhost:4321/r';
  const custom = {
    registry: 'https://other.dev/r',
    folders: { component: 'app/ui', hook: 'app/hooks', theme: 'app/theme' },
  };

  test('sets the registry of a new config', async () => {
    const app = tempDir();
    const result = await runCli(['init', '--yes', '--registry', registry], {
      cwd: app,
    });
    expect(result.status).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      ...DEFAULT_CONFIG,
      registry,
    });
  });

  test('with --yes, replaces the registry of an existing config and keeps its folders', async () => {
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), JSON.stringify(custom));
    const result = await runCli(['init', '-y', '--registry', registry], {
      cwd: app,
    });
    expect(result.status).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({ ...custom, registry });
  });

  test('replaces the registry when the user keeps the existing config', async () => {
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), JSON.stringify(custom));
    const prompter = scriptedPrompter([false]);
    expect(
      await run(['init', '--registry', registry], { cwd: app, prompter }),
    ).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({ ...custom, registry });
  });

  test('is written when the user overwrites the existing config', async () => {
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), JSON.stringify(custom));
    const prompter = scriptedPrompter([true, 'ui', 'hooks', 'theme']);
    expect(
      await run(['init', '--registry', registry], { cwd: app, prompter }),
    ).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      registry,
      folders: { component: 'ui', hook: 'hooks', theme: 'theme' },
    });
  });

  test('without the flag, the existing registry is kept', async () => {
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), JSON.stringify(custom));
    await runCli(['init', '-y'], { cwd: app });
    expect(readJson(join(app, CONFIG_FILE))).toEqual(custom);
  });

  test.each(['localhost:4321/r', 'file:///tmp/r', 'not a url'])(
    'rejects %p like the config field, and writes nothing',
    async (value) => {
      const app = tempDir();
      const result = await runCli(['init', '--yes', '--registry', value], {
        cwd: app,
      });
      expect(result.status).toBe(1);
      expect(result.stdout + result.stderr).toContain(
        `Invalid --registry "${value}"`,
      );
      expect(result.stdout + result.stderr).toContain('Must be an http(s) URL');
      expect(existsSync(join(app, CONFIG_FILE))).toBe(false);
    },
  );

  test('is refused by other commands', async () => {
    const result = await runCli(['add', 'button', '--registry', registry], {
      cwd: tempDir(),
    });
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).toContain(
      '--registry is an option of nui-kit init.',
    );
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
