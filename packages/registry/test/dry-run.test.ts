import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import {
  appendFileSync,
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { run } from '../src/cli.ts';
import * as compare from '../src/compare.ts';
import { lineDiff, sameContent } from '../src/compare.ts';
import { CONFIG_FILE } from '../src/config.ts';
import type { ResolvedItem } from '../src/resolve.ts';
import { decideFiles, planFiles, writeFiles } from '../src/write.ts';
import {
  buildFixture,
  createApp,
  DEFAULT_FOLDERS,
  FIXTURES,
  folderFetch,
  runCli,
  scriptedPrompter,
  serveRegistries,
  tempDir,
} from './helpers.ts';

/** Every file of `folder`, with its content: to check that nothing changed. */
function snapshot(folder: string): Record<string, string> {
  const paths = readdirSync(folder, { recursive: true, encoding: 'utf8' });
  return Object.fromEntries(
    paths
      .filter((path) => statSync(join(folder, path)).isFile())
      .sort()
      .map((path) => [path, readFileSync(join(folder, path), 'utf8')]),
  );
}

/** Fake package managers that record their calls, first on the PATH. */
function fakePackageManagers() {
  const bin = tempDir();
  const log = join(bin, 'calls.log');
  for (const manager of ['bun', 'pnpm', 'yarn', 'npm']) {
    const script = join(bin, manager);
    writeFileSync(script, `#!/bin/sh\necho "${manager} $*" >> "${log}"\n`);
    chmodSync(script, 0o755);
  }
  const env = { PATH: `${bin}:${process.env.PATH}` };
  const calls = () => (existsSync(log) ? readFileSync(log, 'utf8') : '');
  return { env, calls };
}

const kit = buildFixture('kit');
const server = serveRegistries({
  '/r': kit,
  '/t': buildFixture('third-party'),
});
const registry = `${server.url.origin}/r`;
const thirdParty = `${server.url.origin}/t`;
afterAll(() => server.stop());

const kitSource = (path: string) =>
  readFileSync(join(FIXTURES, 'kit', path), 'utf8');

/**
 * An app where `add button` finds a file of each status: `use-press.ts` is new,
 * `text.tsx` is up to date, `button.tsx` (requested) and `pressable.tsx`
 * (dependency) were changed by the app. It does not list `fixture-color`, so
 * `add button` would install it.
 */
async function appWithEveryStatus(): Promise<string> {
  const app = createApp(registry, undefined, {});
  writeFileSync(join(app, 'package-lock.json'), '{}');
  const { env } = fakePackageManagers();
  const added = await runCli(['add', 'button', '--yes'], { cwd: app, env });
  expect(added.status).toBe(0);
  appendFileSync(join(app, 'src/components/ui/button.tsx'), '// my change\n');
  const pressable = join(app, 'src/components/ui/pressable.tsx');
  writeFileSync(
    pressable,
    readFileSync(pressable, 'utf8').replace('0.5', '0.7'),
  );
  rmSync(join(app, 'src/hooks/use-press.ts'));
  return app;
}

describe('sameContent', () => {
  test('two contents are the same when their text is the same', () => {
    expect(sameContent('a\nb\n', 'a\nb\n')).toBe(true);
    expect(sameContent('', '')).toBe(true);
  });

  test('any other text is different, line endings and final newline included', () => {
    expect(sameContent('a\n', 'b\n')).toBe(false);
    expect(sameContent('a', 'a\n')).toBe(false);
    expect(sameContent('a\r\n', 'a\n')).toBe(false);
    expect(sameContent('a \n', 'a\n')).toBe(false);
  });
});

describe('lineDiff', () => {
  const current = ['one', 'two', 'three', 'four', 'five', 'six', ''].join('\n');
  const next = ['one', 'two', 'three', 'FOUR', 'five', 'six', 'seven', ''].join(
    '\n',
  );

  test('is empty when the contents are the same', () => {
    expect(lineDiff('a.ts', current, current)).toBe('');
  });

  test('shows the path, the lines of the app with -, those of the registry with +, and context', () => {
    expect(lineDiff('src/a.ts', current, next)).toBe(
      [
        '--- src/a.ts (app)',
        '+++ src/a.ts (registry)',
        '@@ -1,6 +1,7 @@',
        ' one',
        ' two',
        ' three',
        '-four',
        '+FOUR',
        ' five',
        ' six',
        '+seven',
      ].join('\n'),
    );
  });

  test('keeps only a few lines of context around each change', () => {
    const lines = Array.from({ length: 20 }, (_, index) => `line ${index}`);
    const changed = lines.map((line, index) =>
      index === 1 || index === 18 ? `${line} changed` : line,
    );
    const diff = lineDiff('a.ts', lines.join('\n'), changed.join('\n'));
    expect(diff.match(/^@@/gm)).toHaveLength(2);
    expect(diff).not.toContain('line 9');
  });

  test('a text that differs only by its final newline or line endings has a diff', () => {
    for (const [a, b] of [
      ['a', 'a\n'],
      ['a\r\n', 'a\n'],
    ] as const) {
      expect(sameContent(a, b)).toBe(false);
      expect(lineDiff('a.ts', a, b)).toContain('@@');
    }
  });

  test('colours the lines only when asked', () => {
    expect(lineDiff('a.ts', current, next)).not.toContain('\x1b[');
    const colored = lineDiff('a.ts', current, next, { color: true });
    expect(colored).toContain('\x1b[');
    expect(Bun.stripANSI(colored)).toBe(lineDiff('a.ts', current, next));
  });
});

function resolvedItem(
  name: string,
  content: string,
  requested: boolean,
): ResolvedItem {
  return {
    url: `https://kit.dev/r/${name}.json`,
    requested,
    item: {
      name,
      type: 'component',
      title: name,
      description: name,
      files: [{ path: `components/${name}.tsx`, type: 'component', content }],
    },
  };
}

describe('decideFiles', () => {
  test('gives each file what add would do with it', () => {
    const app = tempDir();
    mkdirSync(join(app, 'ui'));
    writeFileSync(join(app, 'ui/same.tsx'), 'same\n');
    writeFileSync(join(app, 'ui/mine.tsx'), 'my version\n');
    writeFileSync(join(app, 'ui/dependency.tsx'), 'my version\n');
    const planned = planFiles(
      [
        resolvedItem('new', 'new\n', true),
        resolvedItem('same', 'same\n', false),
        resolvedItem('mine', 'registry\n', true),
        resolvedItem('dependency', 'registry\n', false),
      ],
      { ...DEFAULT_FOLDERS, component: 'ui' },
    );
    expect(
      decideFiles(planned, app).map(({ target, status, current }) => ({
        target,
        status,
        current,
      })),
    ).toEqual([
      { target: 'ui/new.tsx', status: 'new', current: undefined },
      { target: 'ui/same.tsx', status: 'up-to-date', current: 'same\n' },
      { target: 'ui/mine.tsx', status: 'changed', current: 'my version\n' },
      { target: 'ui/dependency.tsx', status: 'kept', current: 'my version\n' },
    ]);
  });

  test('stops on two files with the same path, as add does', () => {
    const planned = planFiles(
      [resolvedItem('card', 'a\n', true), resolvedItem('Card', 'b\n', true)],
      DEFAULT_FOLDERS,
    );
    expect(() => decideFiles(planned, tempDir())).toThrow(
      'Several files would be written to the same path',
    );
  });

  test('add and the dry run decide that a file is up to date with the same function', async () => {
    const app = tempDir();
    mkdirSync(join(app, 'ui'));
    writeFileSync(join(app, 'ui/same.tsx'), 'same\n');
    const planned = planFiles([resolvedItem('same', 'same\n', true)], {
      ...DEFAULT_FOLDERS,
      component: 'ui',
    });
    const spy = spyOn(compare, 'sameContent');
    try {
      expect(decideFiles(planned, app)[0]!.status).toBe('up-to-date');
      expect(spy).toHaveBeenCalledTimes(1);
      const prompter = scriptedPrompter([]);
      const result = await writeFiles(planned, {
        cwd: app,
        yes: false,
        prompter,
      });
      expect(result.unchanged).toEqual(['ui/same.tsx']);
      expect(spy).toHaveBeenCalledTimes(2);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('nitro-ui-kit add --dry-run', () => {
  test('writes no file, does not change the config and installs nothing', async () => {
    const app = await appWithEveryStatus();
    const before = snapshot(app);
    const { env, calls } = fakePackageManagers();
    const result = await runCli(['add', 'button', '--dry-run'], {
      cwd: app,
      env,
    });
    expect(result.status).toBe(0);
    expect(snapshot(app)).toEqual(before);
    expect(calls()).toBe('');
    expect(result.output).toContain('Nothing was written.');
  });

  test('lists each file with what add would do, and the packages with the command', async () => {
    const app = await appWithEveryStatus();
    const result = await runCli(['add', 'button', '--dry-run'], { cwd: app });
    expect(result.status).toBe(0);
    const output = result.output;
    expect(output).toContain(
      'New, add would write them:\n│    src/hooks/use-press.ts (use-press)',
    );
    expect(output).toContain(
      'Already up to date:\n│    src/components/ui/text.tsx (text)',
    );
    expect(output).toContain(
      'Changed in the app, add would ask before it overwrites them (--yes overwrites them):\n│    src/components/ui/button.tsx (button)',
    );
    expect(output).toContain(
      'Changed in the app, of items added as dependencies, add would keep them:\n│    src/components/ui/pressable.tsx (pressable)',
    );
    expect(output).toContain(
      'add would install fixture-color@1.0.0:\n│    npm install fixture-color@1.0.0',
    );
    // --dry-run shows no lines.
    expect(output).not.toContain('@@');
  });

  test('says when there is no npm package to install', async () => {
    const app = createApp(registry);
    const result = await runCli(['add', 'text', '--dry-run'], { cwd: app });
    expect(result.output).toContain('No npm package to install.');
  });

  test('--yes changes nothing', async () => {
    const app = await appWithEveryStatus();
    const before = snapshot(app);
    const without = await runCli(['add', 'button', '--dry-run'], { cwd: app });
    const withYes = await runCli(['add', 'button', '--dry-run', '--yes'], {
      cwd: app,
    });
    expect(withYes.status).toBe(0);
    expect(withYes.output).toBe(without.output);
    expect(snapshot(app)).toEqual(before);
  });

  test('asks no question, also in a terminal', async () => {
    const app = await appWithEveryStatus();
    const before = snapshot(app);
    // Any question fails the command: the prompter has no answer.
    const prompter = scriptedPrompter([]);
    const code = await run(['add', 'button', '--dry-run'], {
      cwd: app,
      prompter,
      fetch: folderFetch(kit, registry),
    });
    expect(code).toBe(0);
    expect(prompter.asked).toEqual([]);
    expect(snapshot(app)).toEqual(before);
  });

  test('stops on a blocked target, as add does', async () => {
    const app = createApp(registry);
    mkdirSync(join(app, 'src/components/ui/button.tsx'), { recursive: true });
    const result = await runCli(['add', 'button', '--dry-run'], { cwd: app });
    expect(result.status).toBe(1);
    expect(result.output).toContain(
      'Cannot write these files:\n- src/components/ui/button.tsx is a folder',
    );
  });

  test('a registry without a name: uses the name add would propose, and writes nothing in the config', async () => {
    const app = createApp(registry);
    const config = readFileSync(join(app, CONFIG_FILE), 'utf8');
    const result = await runCli(
      ['add', `${thirdParty}/card.json`, '--dry-run'],
      { cwd: app },
    );
    expect(result.status).toBe(0);
    expect(result.output).toContain(
      `The registry ${thirdParty} has no name in ${CONFIG_FILE}. add would propose "fixture-third-party" and write it there.`,
    );
    expect(result.output).toContain(
      'src/components/ui/fixture-third-party/card.tsx (fixture-third-party/card)',
    );
    expect(readFileSync(join(app, CONFIG_FILE), 'utf8')).toBe(config);
    expect(existsSync(join(app, 'src'))).toBe(false);
  });

  test('a registry without a name whose name is taken: uses the next free name', async () => {
    const app = createApp(registry);
    const config = {
      registry,
      folders: DEFAULT_FOLDERS,
      registries: { 'fixture-third-party': 'https://other.test/r' },
    };
    writeFileSync(join(app, CONFIG_FILE), JSON.stringify(config));
    const result = await runCli(
      ['add', `${thirdParty}/card.json`, '--dry-run', '--yes'],
      { cwd: app },
    );
    expect(result.status).toBe(0);
    expect(result.output).toContain(
      'add would propose "fixture-third-party-2"',
    );
    expect(JSON.parse(readFileSync(join(app, CONFIG_FILE), 'utf8'))).toEqual(
      config,
    );
  });
});

describe('nitro-ui-kit add --diff', () => {
  test('writes no file and shows the lines that differ for each changed file, of a requested or a dependency item', async () => {
    const app = await appWithEveryStatus();
    const before = snapshot(app);
    const { env, calls } = fakePackageManagers();
    const result = await runCli(['add', 'button', '--diff'], { cwd: app, env });
    expect(result.status).toBe(0);
    expect(snapshot(app)).toEqual(before);
    expect(calls()).toBe('');
    const output = result.output;
    // The statuses, as with --dry-run.
    expect(output).toContain(
      'Changed in the app, add would ask before it overwrites them (--yes overwrites them):',
    );
    // The requested item.
    expect(output).toContain('--- src/components/ui/button.tsx (app)');
    expect(output).toContain('+++ src/components/ui/button.tsx (registry)');
    expect(output).toContain('│  -// my change');
    // The dependency item.
    expect(output).toContain('--- src/components/ui/pressable.tsx (app)');
    expect(output).toContain(
      '│  -  return <View style={{ opacity: pressed ? 0.7 : 1 }} />;\n│  +  return <View style={{ opacity: pressed ? 0.5 : 1 }} />;',
    );
    // A new file is only listed, an up-to-date file has no diff.
    expect(output).toContain('src/hooks/use-press.ts (use-press)');
    expect(output).not.toContain('--- src/hooks/use-press.ts');
    expect(output).not.toContain('--- src/components/ui/text.tsx');
    // Not a terminal: no colour codes.
    expect(output).not.toMatch(/\x1b\[\d+m/);
  });

  test('compares with the imports already rewritten', async () => {
    const app = createApp(registry);
    mkdirSync(join(app, 'src/components/ui'), { recursive: true });
    // The registry source, with its @kit/* imports.
    writeFileSync(
      join(app, 'src/components/ui/text.tsx'),
      kitSource('components/text.tsx'),
    );
    const result = await runCli(['add', 'text', '--diff'], { cwd: app });
    expect(result.status).toBe(0);
    expect(result.output).toContain(
      "│  -import { colors } from '@kit/theme/theme';\n│  +import { colors } from '../../theme/theme';",
    );
  });
});

describe('nitro-ui-kit init', () => {
  for (const option of ['--dry-run', '--diff']) {
    test(`refuses ${option}`, async () => {
      const app = tempDir();
      const result = await runCli(['init', '--yes', option], { cwd: app });
      expect(result.status).toBe(1);
      expect(result.output).toContain(
        `${option} is an option of nitro-ui-kit add.`,
      );
      expect(readdirSync(app)).toEqual([]);
    });
  }
});
