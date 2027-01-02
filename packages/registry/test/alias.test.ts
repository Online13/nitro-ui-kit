import { describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { checkAlias, stripJsonComments } from '../src/alias.ts';
import { run } from '../src/cli.ts';
import { readDiff } from '../src/commands/diff.ts';
import { CONFIG_FILE, readConfig } from '../src/config.ts';
import { rewriteKitImports } from '../src/imports.ts';
import {
  buildFixture,
  createApp,
  DEFAULT_FOLDERS,
  folderFetch,
  scriptedPrompter,
  tempDir,
} from './helpers.ts';

const KIT = 'https://kit.test/r';
const fetch = folderFetch(buildFixture('kit'), KIT);
const PATHS = { compilerOptions: { paths: { '@/*': ['./src/*'] } } };

function write(app: string, files: Record<string, unknown>) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(app, path)), { recursive: true });
    writeFileSync(
      join(app, path),
      typeof content === 'string' ? content : JSON.stringify(content),
    );
  }
}

const read = (app: string, path: string) =>
  readFileSync(join(app, path), 'utf8');

/** An app whose config has `alias`, with `files`. */
function aliasApp(
  files: Record<string, unknown> = { 'tsconfig.json': PATHS },
  alias: unknown = { '@': 'src' },
): string {
  const app = createApp(KIT);
  write(app, {
    [CONFIG_FILE]: { registry: KIT, folders: DEFAULT_FOLDERS, alias },
    ...files,
  });
  return app;
}

const cli = (app: string, ...args: string[]) =>
  run(args, { cwd: app, prompter: scriptedPrompter([]), fetch });

describe('rewriteKitImports, with an alias', () => {
  const source = [
    "import { usePress } from '@kit/hooks/use-press';",
    'import { Text } from "@kit/components/text";',
    "export type { T } from '@kit/theme/theme';",
  ].join('\n');
  const alias = { name: '@', folder: 'src', fromType: 'component' } as const;

  test('uses it between two target folders only', () => {
    expect(
      rewriteKitImports(
        source,
        'src/components/ui/button.tsx',
        DEFAULT_FOLDERS,
        undefined,
        alias,
      ),
    ).toBe(
      [
        "import { usePress } from '@/hooks/use-press';",
        'import { Text } from "./text";',
        "export type { T } from '@/theme/theme';",
      ].join('\n'),
    );
  });

  test('a target outside the folder of the alias keeps its relative path', () => {
    expect(
      rewriteKitImports(
        source,
        'src/components/ui/button.tsx',
        { ...DEFAULT_FOLDERS, theme: 'theme' },
        undefined,
        alias,
      ),
    ).toContain("from '../../../theme/theme'");
  });

  test('a file of a named registry: its folder is the one of its type', () => {
    expect(
      rewriteKitImports(
        [
          "import { Text } from '@kit/components/text';",
          "import { useA } from '@kit/hooks/use-a';",
        ].join('\n'),
        'src/components/ui/acme/card.tsx',
        DEFAULT_FOLDERS,
        (specifier) => (specifier.includes('hooks') ? 'acme' : undefined),
        alias,
      ),
    ).toBe(
      [
        "import { Text } from '../text';",
        "import { useA } from '@/hooks/acme/use-a';",
      ].join('\n'),
    );
  });

  test('two types in the same folder import each other with a relative path', () => {
    expect(
      rewriteKitImports(
        "import { t } from '@kit/theme/theme';",
        'src/ui/button.tsx',
        { component: 'src/ui', hook: 'src/hooks', theme: './src/ui/' },
        undefined,
        alias,
      ),
    ).toBe("import { t } from './theme';");
  });
});

describe('the alias of the config', () => {
  const alias = (value: unknown) => readConfig(aliasApp({}, value)).alias;

  test.each<Record<string, string>>([
    { '@': 'src' },
    { '~': './src/' },
    { '@app': '.' },
  ])('accepts %p', (value) => {
    expect(alias(value)).toEqual(value);
  });

  test.each([
    [{}, 'exactly one alias'],
    [{ '@': 'src', '~': 'src' }, 'exactly one alias'],
    [{ '@/*': 'src' }, 'An alias is a name'],
    [{ '.': 'src' }, 'An alias is a name'],
    [{ '@': '../src' }, 'without ".."'],
    [{ '@': '/src' }, 'relative to the app root'],
  ])('refuses %p', (value, message) => {
    expect(() => alias(value)).toThrow(message);
  });
});

describe('checkAlias', () => {
  const check = (files: Record<string, unknown>, alias?: unknown) => {
    const app = aliasApp(files, alias);
    return () => checkAlias(readConfig(app), app);
  };

  test.each<[string, Record<string, unknown>]>([
    ['declared', { 'tsconfig.json': PATHS }],
    [
      'with comments and trailing commas',
      {
        'tsconfig.json': `{
          // "paths": {}
          "include": ["src/**/*"], /* all */
          "compilerOptions": { "paths": { "@/*": ["./src/*",], }, },
        }`,
      },
    ],
    [
      'in an extended file, relative to that file',
      {
        'tsconfig.json': { extends: './config/base' },
        'config/base.json': {
          compilerOptions: { paths: { '@/*': ['../src/*'] } },
        },
      },
    ],
    [
      'in an extended package',
      {
        'tsconfig.json': { extends: ['shared/tsconfig.json'] },
        'node_modules/shared/tsconfig.json': {
          compilerOptions: { paths: { '@/*': ['${configDir}/src/*'] } },
        },
      },
    ],
    [
      'from baseUrl',
      {
        'tsconfig.json': {
          compilerOptions: { baseUrl: './src', paths: { '@/*': ['*'] } },
        },
      },
    ],
    [
      'in a referenced project',
      {
        'tsconfig.json': {
          files: [],
          references: [{ path: './tsconfig.app.json' }],
        },
        'tsconfig.app.json': PATHS,
      },
    ],
  ])('accepts an alias %s', (_, files) => {
    expect(check(files)).not.toThrow();
  });

  test.each<[string, Record<string, unknown>, string]>([
    ['without tsconfig.json', {}, 'there is no tsconfig.json'],
    ['without paths', { 'tsconfig.json': {} }, 'does not map it'],
    [
      'for another folder',
      {
        'tsconfig.json': { compilerOptions: { paths: { '@/*': ['./app/*'] } } },
      },
      'does not map it',
    ],
    [
      'hidden by the paths of the file that extends',
      {
        'tsconfig.json': {
          extends: './base.json',
          compilerOptions: { paths: { '~/*': ['./src/*'] } },
        },
        'base.json': PATHS,
      },
      'does not map it',
    ],
    ['in a file that is not JSON', { 'tsconfig.json': '{' }, 'not valid JSON'],
  ])('refuses an alias %s', (_, files, message) => {
    expect(check(files)).toThrow(message);
  });

  test('says which lines to add', () => {
    expect(check({ 'tsconfig.json': {} })).toThrow(
      '"paths": { "@/*": ["./src/*"] }',
    );
    expect(check({ 'tsconfig.json': {} }, { '~': '.' })).toThrow(
      '"paths": { "~/*": ["./*"] }',
    );
  });

  test('without an alias, tsconfig.json is not read', () => {
    const app = createApp(KIT);
    write(app, { 'tsconfig.json': '{' });
    expect(() => checkAlias(readConfig(app), app)).not.toThrow();
  });
});

test('stripJsonComments leaves the strings as they are', () => {
  const text = '{"a": "// no, ]", "b": "/* \\" */", /* yes */ "c": [1,],}';
  expect(JSON.parse(stripJsonComments(text))).toEqual({
    a: '// no, ]',
    b: '/* " */',
    c: [1],
  });
});

describe('the commands, in an app with an alias', () => {
  const BUTTON = 'src/components/ui/button.tsx';

  test('add writes the alias, and diff finds no difference', async () => {
    const app = aliasApp();
    expect(await cli(app, 'add', 'button')).toBe(0);
    expect(read(app, BUTTON)).toContain("from '@/theme/theme'");
    expect(read(app, BUTTON)).toContain("from './pressable'");
    const { items } = await readDiff(readConfig(app), app, {
      prompter: scriptedPrompter([]),
      fetch,
    });
    expect(items.length).toBeGreaterThan(0);
    expect(items.filter((item) => item.changed)).toEqual([]);
  });

  test('an app that turns the alias on sees its files as changed', async () => {
    const app = createApp(KIT);
    expect(await cli(app, 'add', 'button')).toBe(0);
    expect(read(app, BUTTON)).toContain("from '../../theme/theme'");
    write(app, {
      [CONFIG_FILE]: {
        registry: KIT,
        folders: DEFAULT_FOLDERS,
        alias: { '@': 'src' },
      },
    });
    const { items } = await readDiff(readConfig(app), app, {
      prompter: scriptedPrompter([]),
      fetch,
    });
    expect(items.find((item) => item.name === 'button')?.changed).toBe(true);
  });

  test.each(['add button --yes', 'add button --dry-run', 'init --yes'])(
    '%s stops before any write when tsconfig.json does not map it',
    async (command) => {
      const app = aliasApp({ 'tsconfig.json': {} });
      const before = read(app, CONFIG_FILE);
      expect(await cli(app, ...command.split(' '))).toBe(1);
      expect(existsSync(join(app, 'src'))).toBe(false);
      expect(read(app, CONFIG_FILE)).toBe(before);
    },
  );

  test('init keeps the alias, also when it overwrites the config', async () => {
    const app = aliasApp();
    const prompter = scriptedPrompter([
      true,
      undefined,
      undefined,
      undefined,
      false,
    ]);
    expect(await run(['init'], { cwd: app, prompter, fetch })).toBe(0);
    expect(readConfig(app).alias).toEqual({ '@': 'src' });
  });
});

test('a new app has no alias in its config', async () => {
  const app = tempDir();
  expect(await cli(app, 'init', '--yes', '--registry', KIT)).toBe(0);
  expect(readConfig(app)).not.toHaveProperty('alias');
});
