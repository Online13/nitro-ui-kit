import { afterAll, describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildRegistry } from '../src/build.ts';
import { rangesConflict } from '../src/compatibility.ts';
import { CONFIG_FILE } from '../src/config.ts';
import { withGitHub } from '../src/github.ts';
import { createApp, runCli, serveRegistries, tempDir } from './helpers.ts';

const SDK = 'nitro-ui-renderer';

/**
 * A registry as the kit: made for NitroUI 0.8, with a `button` built on a
 * `pressable` that installs a package.
 */
function writeKit(index: Record<string, unknown> = {}): string {
  const root = tempDir();
  mkdirSync(join(root, 'components'));
  mkdirSync(join(root, 'theme'));
  const item = (name: string, extra: Record<string, unknown> = {}) => {
    const path = `components/${name}.tsx`;
    writeFileSync(join(root, path), `export const name = '${name}';\n`);
    return {
      name,
      type: 'component',
      title: name,
      description: name,
      files: [{ path, type: 'component' }],
      ...extra,
    };
  };
  writeFileSync(join(root, 'theme/theme.ts'), 'export const theme = {};\n');
  const items = [
    {
      name: 'theme',
      type: 'theme',
      title: 'Theme',
      description: 'Theme.',
      files: [{ path: 'theme/theme.ts', type: 'theme' }],
    },
    item('pressable', { dependencies: ['fixture-press@0.8.0'] }),
    item('button', { registryDependencies: ['pressable'] }),
    item('chart', { peerDependencies: { react: '>=19', [SDK]: '0.9.x' } }),
  ];
  writeFileSync(
    join(root, 'registry.json'),
    JSON.stringify({ name: 'kit', ...index, items }),
  );
  return root;
}

function build(root: string): string {
  const out = join(root, 'r');
  buildRegistry({ index: join(root, 'registry.json'), out });
  return out;
}

const kitRoot = writeKit({ peerDependencies: { [SDK]: '0.8.x' } });
const kit = build(kitRoot);
const server = serveRegistries({ '/r': kit, '/free': build(writeKit()) });
afterAll(() => server.stop());
const registry = `${server.url.origin}/r`;

const builtItem = (name: string) =>
  JSON.parse(readFileSync(join(kit, `${name}.json`), 'utf8'));

describe('rangesConflict', () => {
  test.each([
    ['0.7.0', '0.8.x', true],
    ['^0.7.0', '0.8.x', true],
    ['~0.7.1', '0.8.x', true],
    ['0.9.0-beta.1', '0.8.x', true],
    ['0.8.0', '0.8.x', false],
    ['0.8.3', '0.8.x', false],
    ['^0.8.0', '0.8.x', false],
    ['>=0.7', '0.8.x', false],
    ['0.8.0-beta.1', '0.8.x', false],
    ['0.8.1', '0.8.0', true],
    ['latest', '0.8.x', false],
    ['workspace:*', '0.8.x', false],
    ['github:acme/renderer', '0.8.x', false],
    ['0.7.0', '', false],
  ])('%p with %p: %p', (version, range, conflict) => {
    expect(rangesConflict(version, range)).toBe(conflict);
  });
});

describe('the build', () => {
  test('copies the peerDependencies of the index into each item', () => {
    for (const name of ['theme', 'pressable', 'button']) {
      expect(builtItem(name).peerDependencies).toEqual({ [SDK]: '0.8.x' });
    }
  });

  test('the range of an item wins over the one of the index', () => {
    expect(builtItem('chart').peerDependencies).toEqual({
      [SDK]: '0.9.x',
      react: '>=19',
    });
  });

  test('a GitHub repository gives the same items as the build', async () => {
    const fetch = withGitHub(
      async (url) =>
        new Response(
          readFileSync(join(kitRoot, url.split('/').slice(6).join('/'))),
        ),
      async () => 'a'.repeat(40),
    );
    const response = await fetch('github://acme/ui/button.json');
    expect(await response.json()).toEqual(builtItem('button'));
  });

  test.each<[Record<string, string>]>([
    [{ [SDK]: 'latest' }],
    [{ [SDK]: '' }],
    [{ 'Not a package': '1.x' }],
  ])('refuses %p', (peerDependencies) => {
    expect(() => build(writeKit({ peerDependencies }))).toThrow(
      'peerDependencies',
    );
  });

  test('the kit asks for the NitroUI version it is developed with', () => {
    const folder = join(import.meta.dir, '../../kit');
    const read = (file: string) =>
      JSON.parse(readFileSync(join(folder, file), 'utf8'));
    const { peerDependencies } = read('registry.json');
    const { devDependencies } = read('package.json');
    for (const name of ['nitro-ui-core', SDK]) {
      const [major, minor] = devDependencies[name].split('.');
      expect(peerDependencies[name]).toBe(`${major}.${minor}.x`);
    }
  });
});

describe('add', () => {
  test.each([[[]], [['--yes']], [['--dry-run']], [['--diff']]])(
    'stops before any write when the app has another NitroUI version, with %p',
    async (options: string[]) => {
      const app = createApp(registry, undefined, { [SDK]: '0.7.0' });
      const read = (file: string) => readFileSync(join(app, file), 'utf8');
      const before = [read('package.json'), read(CONFIG_FILE)];
      const result = await runCli(['add', 'button', ...options], { cwd: app });
      expect(result.status).toBe(1);
      expect(result.output).toContain(
        `${SDK}: the app has 0.7.0, ${registry} needs 0.8.x (button, pressable)`,
      );
      expect(result.output).not.toContain('install fixture-press');
      expect(existsSync(join(app, 'src'))).toBe(false);
      expect([read('package.json'), read(CONFIG_FILE)]).toEqual(before);
    },
  );

  test('stops before it names a new registry in the config', async () => {
    const app = createApp('https://kit.example/r', undefined, {
      [SDK]: '0.7.0',
    });
    const before = readFileSync(join(app, CONFIG_FILE), 'utf8');
    const result = await runCli(['add', `${registry}/button.json`, '--yes'], {
      cwd: app,
    });
    expect(result.status).toBe(1);
    expect(readFileSync(join(app, CONFIG_FILE), 'utf8')).toBe(before);
  });

  test('adds the items, and plans their packages, when the versions match', async () => {
    const app = createApp(registry, undefined, { [SDK]: '^0.8.0' });
    const plan = await runCli(['add', 'button', '--dry-run'], { cwd: app });
    expect(plan.status).toBe(0);
    expect(plan.output).toContain('add would install fixture-press@0.8.0');
    expect(plan.output).not.toContain('another version');

    const ready = createApp(registry, undefined, {
      [SDK]: '^0.8.0',
      'fixture-press': '0.8.0',
    });
    const added = await runCli(['add', 'button'], { cwd: ready });
    expect(added.status).toBe(0);
    expect(added.output).not.toContain('another version');
    expect(existsSync(join(ready, 'src/components/ui/button.tsx'))).toBe(true);
  });

  test.each([
    ['the app does not list the package', registry, {}],
    ['the version is not a range', registry, { [SDK]: 'latest' }],
    [
      'the items have no peerDependencies',
      `${server.url.origin}/free`,
      { [SDK]: '0.7.0' },
    ],
  ])('is not stopped when %s', async (_, from, dependencies) => {
    const app = createApp(from, undefined, {
      ...(dependencies as Record<string, string>),
      'fixture-press': '0.8.0',
    });
    const result = await runCli(['add', 'button'], { cwd: app });
    expect(result.status).toBe(0);
    expect(existsSync(join(app, 'src/components/ui/button.tsx'))).toBe(true);
  });

  test.each([[[]], [['--dry-run']]])(
    'warns when the app has another version of a dependency, and keeps it, with %p',
    async (options: string[]) => {
      const app = createApp(registry, undefined, {
        [SDK]: '0.8.0',
        'fixture-press': '0.7.0',
      });
      const before = readFileSync(join(app, 'package.json'), 'utf8');
      const result = await runCli(['add', 'button', ...options], { cwd: app });
      expect(result.status).toBe(0);
      expect(result.output).toContain(
        'fixture-press: the app has 0.7.0, the registry uses 0.8.0',
      );
      expect(readFileSync(join(app, 'package.json'), 'utf8')).toBe(before);
    },
  );
});

test('init stops before it writes the theme, and keeps the config', async () => {
  const app = tempDir();
  writeFileSync(
    join(app, 'package.json'),
    JSON.stringify({ devDependencies: { [SDK]: '0.7.0' } }),
  );
  const result = await runCli(['init', '--yes', '--registry', registry], {
    cwd: app,
  });
  expect(result.status).toBe(1);
  expect(result.output).toContain('the app has 0.7.0');
  expect(existsSync(join(app, CONFIG_FILE))).toBe(true);
  expect(existsSync(join(app, 'src'))).toBe(false);
  expect(existsSync(join(app, 'AGENTS.md'))).toBe(false);
});
