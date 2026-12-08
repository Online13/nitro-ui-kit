import { afterAll, describe, expect, test } from 'bun:test';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { run } from '../src/cli.ts';
import {
  CONFIG_FILE,
  invalidFolderReason,
  normalizeFolder,
  readConfig,
} from '../src/config.ts';
import {
  buildFixture,
  FIXTURES,
  folderFetch,
  runCli,
  scriptedPrompter,
  serveRegistries,
  tempDir,
} from './helpers.ts';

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

const KIT = buildFixture('kit');
const THEME = readFileSync(join(FIXTURES, 'kit', 'theme', 'theme.ts'), 'utf8');
/** Serves the fixture kit at the default registry URL, for in-process runs. */
const fetch = folderFetch(KIT, DEFAULT_CONFIG.registry);

function writeConfigFile(app: string, config: unknown) {
  writeFileSync(join(app, CONFIG_FILE), JSON.stringify(config));
}

describe('nui-kit init', () => {
  test('--yes writes the config with the default folders and adds the theme', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter([]);
    expect(await run(['init', '--yes'], { cwd: app, prompter, fetch })).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual(DEFAULT_CONFIG);
    expect(readFileSync(join(app, 'src/theme/theme.ts'), 'utf8')).toBe(THEME);
  });

  test('stops without a terminal and without --yes, and writes nothing', async () => {
    const app = tempDir();
    const result = await runCli(['init'], { cwd: app });
    expect(result.status).toBe(1);
    expect(result.output).toContain(
      'Run nui-kit init --yes to use the defaults.',
    );
    expect(readdirSync(app)).toEqual([]);
  });

  test('asks for each target folder, and adds the theme to its folder', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter(['./app/ui/', undefined, 'app\\theme']);
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    expect(prompter.asked).toEqual([
      'Folder for components',
      'Folder for hooks',
      'Folder for the theme',
    ]);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      ...DEFAULT_CONFIG,
      folders: { component: 'app/ui', hook: 'src/hooks', theme: 'app/theme' },
    });
    expect(existsSync(join(app, 'app/theme/theme.ts'))).toBe(true);
  });

  test('the folder prompts refuse a folder outside the app root', async () => {
    const app = tempDir();
    const prompter = scriptedPrompter([]);
    const refusals: (string | undefined)[] = [];
    prompter.text = async ({ initialValue, validate }) => {
      refusals.push(validate?.('../ui'));
      return initialValue;
    };
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    expect(refusals).toEqual(
      Array(3).fill('Use a folder inside the app root, without ".."'),
    );
  });

  test('keeps an existing config when the user declines, and adds the theme with it', async () => {
    const app = tempDir();
    const config = {
      ...DEFAULT_CONFIG,
      folders: { ...DEFAULT_CONFIG.folders, theme: 'styles' },
    };
    writeConfigFile(app, config);
    const before = readFileSync(join(app, CONFIG_FILE), 'utf8');
    const prompter = scriptedPrompter([false]);
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    expect(prompter.asked).toEqual([
      `${CONFIG_FILE} already exists. Overwrite it?`,
    ]);
    expect(readFileSync(join(app, CONFIG_FILE), 'utf8')).toBe(before);
    expect(existsSync(join(app, 'styles/theme.ts'))).toBe(true);
  });

  test('overwrites an existing config when the user agrees, keeping its registry', async () => {
    const app = tempDir();
    const registry = 'http://localhost:4321/r';
    writeConfigFile(app, { ...DEFAULT_CONFIG, registry });
    const prompter = scriptedPrompter([true, 'ui', 'hooks', 'theme']);
    expect(
      await run(['init'], {
        cwd: app,
        prompter,
        fetch: folderFetch(KIT, registry),
      }),
    ).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual({
      registry,
      folders: { component: 'ui', hook: 'hooks', theme: 'theme' },
    });
    expect(existsSync(join(app, 'theme/theme.ts'))).toBe(true);
  });

  test('--yes overwrites an existing config without asking', async () => {
    const app = tempDir();
    writeFileSync(join(app, CONFIG_FILE), '{}');
    const prompter = scriptedPrompter([]);
    expect(await run(['init', '-y'], { cwd: app, prompter, fetch })).toBe(0);
    expect(readJson(join(app, CONFIG_FILE))).toEqual(DEFAULT_CONFIG);
  });

  test('asks before overwriting a theme the app has changed', async () => {
    const app = tempDir();
    writeConfigFile(app, DEFAULT_CONFIG);
    mkdirSync(join(app, 'src/theme'), { recursive: true });
    writeFileSync(join(app, 'src/theme/theme.ts'), 'mine');
    const prompter = scriptedPrompter([false, false]);
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    expect(prompter.asked[1]).toBe(
      'src/theme/theme.ts already exists. Overwrite it?',
    );
    expect(readFileSync(join(app, 'src/theme/theme.ts'), 'utf8')).toBe('mine');
  });

  test('rejects arguments', async () => {
    const result = await runCli(['init', 'button'], { cwd: tempDir() });
    expect(result.status).toBe(1);
    expect(result.output).toContain('takes no arguments');
  });

  describe('on Node, against a served registry', () => {
    const server = serveRegistries({ '/r': KIT, '/empty/r': tempDir() });
    afterAll(() => server.stop());

    test('init --yes adds the theme from the registry of the config', async () => {
      const app = tempDir();
      const registry = `${server.url.origin}/r`;
      writeConfigFile(app, { ...DEFAULT_CONFIG, registry });
      const result = await runCli(['init', '--yes'], { cwd: app });
      expect(result.status).toBe(0);
      expect(result.output).toContain('Adding the kit theme');
      expect(result.output).toContain('src/theme/theme.ts');
      expect(readFileSync(join(app, 'src/theme/theme.ts'), 'utf8')).toBe(THEME);
    });

    test('a registry without a theme stops init after writing the config', async () => {
      const app = tempDir();
      const registry = `${server.url.origin}/empty/r`;
      writeConfigFile(app, { ...DEFAULT_CONFIG, registry });
      const result = await runCli(['init', '--yes'], { cwd: app });
      expect(result.status).toBe(1);
      expect(result.output).toContain(`Cannot fetch ${registry}/theme.json`);
      expect(readJson(join(app, CONFIG_FILE))).toEqual({
        ...DEFAULT_CONFIG,
        registry,
      });
    });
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
