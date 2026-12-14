import { afterAll, describe, expect, test } from 'bun:test';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { run } from '../src/cli.ts';
import type { ResolvedItem } from '../src/resolve.ts';
import type { BuiltItem } from '../src/schema.ts';
import { planFiles, targetPath, writeFiles } from '../src/write.ts';
import {
  buildFixture,
  createApp,
  DEFAULT_FOLDERS,
  runCli,
  scriptedPrompter,
  serveRegistries,
  tempDir,
} from './helpers.ts';

function resolvedItem(
  name: string,
  files: { path: string; type: BuiltItem['type']; content?: string }[],
  requested = true,
): ResolvedItem {
  return {
    url: `https://kit.dev/r/${name}.json`,
    requested,
    item: {
      name,
      type: 'component',
      title: name,
      description: name,
      files: files.map((file) => ({ content: `// ${file.path}\n`, ...file })),
    },
  };
}

function writeAppFile(app: string, path: string, content: string) {
  mkdirSync(dirname(join(app, path)), { recursive: true });
  writeFileSync(join(app, path), content);
}

const read = (app: string, path: string) =>
  readFileSync(join(app, path), 'utf8');

describe('targetPath', () => {
  test('keeps the path that follows the type folder', () => {
    const folders = { component: 'ui', hook: 'src/hooks', theme: 'theme' };
    expect(
      targetPath(
        { path: 'components/button.tsx', type: 'component', content: '' },
        folders,
      ),
    ).toBe('ui/button.tsx');
    expect(
      targetPath(
        { path: 'components/card/header.tsx', type: 'component', content: '' },
        folders,
      ),
    ).toBe('ui/card/header.tsx');
    expect(
      targetPath(
        { path: 'hooks/use-press.ts', type: 'hook', content: '' },
        folders,
      ),
    ).toBe('src/hooks/use-press.ts');
    expect(
      targetPath(
        { path: 'theme/colors.ts', type: 'theme', content: '' },
        folders,
      ),
    ).toBe('theme/colors.ts');
  });
});

/** Plans `resolved` and writes it in `app` with `--yes`. */
function planAndWrite(
  resolved: ResolvedItem[],
  folders: typeof DEFAULT_FOLDERS = DEFAULT_FOLDERS,
  app = tempDir(),
) {
  return writeFiles(planFiles(resolved, folders), {
    cwd: app,
    yes: true,
    prompter: scriptedPrompter([]),
  });
}

describe('planFiles', () => {
  test('plans every file of every item', () => {
    const planned = planFiles(
      [
        resolvedItem('button', [
          { path: 'components/button.tsx', type: 'component' },
          { path: 'hooks/use-button.ts', type: 'hook' },
        ]),
        resolvedItem('text', [
          { path: 'components/text.tsx', type: 'component' },
        ]),
      ],
      DEFAULT_FOLDERS,
    );
    expect(planned.map(({ item, target }) => [item, target])).toEqual([
      ['button', 'src/components/ui/button.tsx'],
      ['button', 'src/hooks/use-button.ts'],
      ['text', 'src/components/ui/text.tsx'],
    ]);
  });

  test('two items that write the same target path stop the command', async () => {
    await expect(
      planAndWrite(
        [
          resolvedItem('button', [
            { path: 'components/button.tsx', type: 'component' },
          ]),
          {
            ...resolvedItem('button', [
              { path: 'components/button.tsx', type: 'component' },
            ]),
            url: 'https://other.dev/r/button.json',
          },
        ],
        DEFAULT_FOLDERS,
      ),
    ).rejects.toThrow('- src/components/ui/button.tsx: "button", "button"');
  });

  test('targets that differ only by case stop the command', async () => {
    await expect(
      planAndWrite(
        [
          resolvedItem('a', [
            { path: 'components/Card.tsx', type: 'component' },
          ]),
          resolvedItem('b', [
            { path: 'components/card.tsx', type: 'component' },
          ]),
        ],
        DEFAULT_FOLDERS,
      ),
    ).rejects.toThrow(
      '- src/components/ui/Card.tsx and src/components/ui/card.tsx: "a", "b"',
    );
  });

  test('files of different types that meet in one folder stop the command', async () => {
    await expect(
      planAndWrite(
        [
          resolvedItem('a', [{ path: 'components/x.ts', type: 'component' }]),
          resolvedItem('b', [{ path: 'hooks/x.ts', type: 'hook' }]),
        ],
        { component: 'src', hook: 'src', theme: 'src/theme' },
      ),
    ).rejects.toThrow(
      'Several files would be written to the same path:\n- src/x.ts: "a", "b"',
    );
  });
});

describe('writeFiles', () => {
  const planned = () =>
    planFiles(
      [
        resolvedItem('button', [
          { path: 'components/button.tsx', type: 'component' },
        ]),
        resolvedItem('text', [
          { path: 'components/text.tsx', type: 'component' },
        ]),
      ],
      DEFAULT_FOLDERS,
    );

  test('writes new files and creates their folders', async () => {
    const app = tempDir();
    const result = await writeFiles(planned(), {
      cwd: app,
      yes: false,
      prompter: scriptedPrompter([]),
    });
    expect(result.written).toEqual([
      'src/components/ui/button.tsx',
      'src/components/ui/text.tsx',
    ]);
    expect(read(app, 'src/components/ui/button.tsx')).toBe(
      '// components/button.tsx\n',
    );
  });

  test('asks before overwriting, and skips when the user declines', async () => {
    const app = tempDir();
    writeAppFile(app, 'src/components/ui/button.tsx', 'mine');
    writeAppFile(app, 'src/components/ui/text.tsx', 'mine too');
    const prompter = scriptedPrompter([false, true]);
    const result = await writeFiles(planned(), {
      cwd: app,
      yes: false,
      prompter,
    });
    expect(prompter.asked).toEqual([
      'src/components/ui/button.tsx already exists. Overwrite it?',
      'src/components/ui/text.tsx already exists. Overwrite it?',
    ]);
    expect(result).toEqual({
      written: ['src/components/ui/text.tsx'],
      skipped: ['src/components/ui/button.tsx'],
      unchanged: [],
      kept: [],
    });
    expect(read(app, 'src/components/ui/button.tsx')).toBe('mine');
    expect(read(app, 'src/components/ui/text.tsx')).toBe(
      '// components/text.tsx\n',
    );
  });

  test('asks every question before the first write', async () => {
    const app = tempDir();
    writeAppFile(app, 'src/components/ui/text.tsx', 'mine');
    const prompter = scriptedPrompter([true]);
    const confirm = prompter.confirm;
    prompter.confirm = async (options) => {
      expect(existsSync(join(app, 'src/components/ui/button.tsx'))).toBe(false);
      return confirm(options);
    };
    await writeFiles(planned(), { cwd: app, yes: false, prompter });
    expect(existsSync(join(app, 'src/components/ui/button.tsx'))).toBe(true);
  });

  test('--yes overwrites without asking', async () => {
    const app = tempDir();
    writeAppFile(app, 'src/components/ui/button.tsx', 'mine');
    const result = await writeFiles(planned(), {
      cwd: app,
      yes: true,
      prompter: scriptedPrompter([]),
    });
    expect(result.written).toHaveLength(2);
    expect(read(app, 'src/components/ui/button.tsx')).toBe(
      '// components/button.tsx\n',
    );
  });

  test('a file that already has the content is left alone, without a question', async () => {
    const app = tempDir();
    writeAppFile(
      app,
      'src/components/ui/button.tsx',
      '// components/button.tsx\n',
    );
    const result = await writeFiles(planned(), {
      cwd: app,
      yes: false,
      prompter: scriptedPrompter([]),
    });
    expect(result.unchanged).toEqual(['src/components/ui/button.tsx']);
    expect(result.written).toEqual(['src/components/ui/text.tsx']);
  });

  test('a folder of a target that is a file stops the command before any write', async () => {
    const app = tempDir();
    mkdirSync(join(app, 'src'));
    writeFileSync(join(app, 'src/hooks'), 'a file');
    const files = planFiles(
      [
        resolvedItem('button', [
          { path: 'components/button.tsx', type: 'component' },
          { path: 'hooks/use-button.ts', type: 'hook' },
        ]),
      ],
      DEFAULT_FOLDERS,
    );
    await expect(
      writeFiles(files, {
        cwd: app,
        yes: true,
        prompter: scriptedPrompter([]),
      }),
    ).rejects.toThrow(
      'Cannot write these files:\n- src/hooks/use-button.ts: src/hooks is a file, not a folder\nNothing was written.',
    );
    expect(existsSync(join(app, 'src/components'))).toBe(false);
  });

  test('a target that is a folder stops the command before any write', async () => {
    const app = tempDir();
    mkdirSync(join(app, 'src/components/ui/text.tsx'), { recursive: true });
    await expect(
      writeFiles(planned(), {
        cwd: app,
        yes: true,
        prompter: scriptedPrompter([]),
      }),
    ).rejects.toThrow('- src/components/ui/text.tsx is a folder');
    expect(existsSync(join(app, 'src/components/ui/button.tsx'))).toBe(false);
  });

  test.skipIf(process.getuid?.() === 0)(
    'an error while writing lists the files already written',
    async () => {
      const app = tempDir();
      const hooks = join(app, 'src/hooks');
      mkdirSync(hooks, { recursive: true });
      chmodSync(hooks, 0o555);
      const files = planFiles(
        [
          resolvedItem('button', [
            { path: 'components/button.tsx', type: 'component' },
            { path: 'hooks/use-button.ts', type: 'hook' },
          ]),
        ],
        DEFAULT_FOLDERS,
      );
      try {
        await expect(
          writeFiles(files, {
            cwd: app,
            yes: false,
            prompter: scriptedPrompter([]),
          }),
        ).rejects.toThrow(
          /^Could not write src\/hooks\/use-button\.ts: EACCES[^\n]*\nFiles already written:\n- src\/components\/ui\/button\.tsx$/,
        );
      } finally {
        chmodSync(hooks, 0o755);
      }
    },
  );

  test('without a terminal and without --yes, an existing file stops the command before any write', async () => {
    const app = tempDir();
    writeAppFile(app, 'src/components/ui/button.tsx', 'mine');
    const prompter = { ...scriptedPrompter([]), interactive: false };
    await expect(
      writeFiles(planned(), { cwd: app, yes: false, prompter }),
    ).rejects.toThrow(
      'These files already exist:\n- src/components/ui/button.tsx\nThis is not a terminal',
    );
    expect(existsSync(join(app, 'src/components/ui/text.tsx'))).toBe(false);
  });
});

describe('writeFiles: dependency items', () => {
  // `button` is requested; `text` is a dependency item.
  const planned = () =>
    planFiles(
      [
        resolvedItem('button', [
          { path: 'components/button.tsx', type: 'component' },
        ]),
        resolvedItem(
          'text',
          [{ path: 'components/text.tsx', type: 'component' }],
          false,
        ),
      ],
      DEFAULT_FOLDERS,
    );
  const TEXT = 'src/components/ui/text.tsx';

  test.each([
    ['in a terminal', true, false],
    ['in a terminal, with --yes', true, true],
    ['without a terminal', false, false],
    ['without a terminal, with --yes', false, true],
  ])(
    'an existing file with other content is kept, without a question (%s)',
    async (_, interactive, yes) => {
      const app = tempDir();
      writeAppFile(app, TEXT, 'formatted by the app');
      // A scripted prompter with no answers fails on any question.
      const prompter = { ...scriptedPrompter([]), interactive };
      const result = await writeFiles(planned(), { cwd: app, yes, prompter });
      expect(result).toEqual({
        written: ['src/components/ui/button.tsx'],
        skipped: [],
        unchanged: [],
        kept: [{ target: TEXT, item: 'text' }],
      });
      expect(read(app, TEXT)).toBe('formatted by the app');
    },
  );

  test('a file that does not exist is written', async () => {
    const app = tempDir();
    const result = await writeFiles(planned(), {
      cwd: app,
      yes: false,
      prompter: scriptedPrompter([]),
    });
    expect(result.written).toEqual(['src/components/ui/button.tsx', TEXT]);
    expect(read(app, TEXT)).toBe('// components/text.tsx\n');
  });

  test('a file that already has the content is up to date, not kept', async () => {
    const app = tempDir();
    writeAppFile(app, TEXT, '// components/text.tsx\n');
    const result = await writeFiles(planned(), {
      cwd: app,
      yes: false,
      prompter: scriptedPrompter([]),
    });
    expect(result.unchanged).toEqual([TEXT]);
    expect(result.kept).toEqual([]);
  });

  test('a file of a requested item still asks before overwriting', async () => {
    const app = tempDir();
    writeAppFile(app, 'src/components/ui/button.tsx', 'mine');
    writeAppFile(app, TEXT, 'mine too');
    const prompter = scriptedPrompter([false]);
    const result = await writeFiles(planned(), {
      cwd: app,
      yes: false,
      prompter,
    });
    expect(prompter.asked).toEqual([
      'src/components/ui/button.tsx already exists. Overwrite it?',
    ]);
    expect(result.skipped).toEqual(['src/components/ui/button.tsx']);
    expect(result.kept).toEqual([{ target: TEXT, item: 'text' }]);
  });

  test('kept files do not fail the checks that only concern writing', async () => {
    const app = tempDir();
    // Two dependency items claim the same existing file: nothing is written there.
    writeAppFile(app, TEXT, 'mine');
    const both = planFiles(
      [
        resolvedItem(
          'text',
          [{ path: 'components/text.tsx', type: 'component' }],
          false,
        ),
        {
          ...resolvedItem(
            'text',
            [{ path: 'components/text.tsx', type: 'component' }],
            false,
          ),
          url: 'https://other.dev/r/text.json',
        },
      ],
      DEFAULT_FOLDERS,
    );
    const result = await writeFiles(both, {
      cwd: app,
      yes: false,
      prompter: { ...scriptedPrompter([]), interactive: false },
    });
    expect(result.kept).toHaveLength(2);
    expect(result.written).toEqual([]);
  });

  test('a kept file and a file that will be written on the same path stop the command', async () => {
    const app = tempDir();
    writeAppFile(app, TEXT, 'mine');
    const clash = planFiles(
      [
        resolvedItem('text', [
          { path: 'components/text.tsx', type: 'component' },
        ]),
        {
          ...resolvedItem(
            'text',
            [{ path: 'components/Text.tsx', type: 'component' }],
            false,
          ),
          url: 'https://other.dev/r/text.json',
        },
      ],
      DEFAULT_FOLDERS,
    );
    await expect(
      writeFiles(clash, {
        cwd: app,
        yes: true,
        prompter: scriptedPrompter([]),
      }),
    ).rejects.toThrow('Several files would be written to the same path');
  });

  test('two dependency files on the same path that does not exist stop the command', async () => {
    const twice = planFiles(
      [
        resolvedItem(
          'a',
          [{ path: 'components/x.tsx', type: 'component' }],
          false,
        ),
        resolvedItem(
          'b',
          [{ path: 'components/X.tsx', type: 'component' }],
          false,
        ),
      ],
      DEFAULT_FOLDERS,
    );
    await expect(
      writeFiles(twice, {
        cwd: tempDir(),
        yes: true,
        prompter: scriptedPrompter([]),
      }),
    ).rejects.toThrow(
      '- src/components/ui/x.tsx and src/components/ui/X.tsx: "a", "b"',
    );
  });

  test('a dependency target that is a folder is not kept: it stops the command', async () => {
    const app = tempDir();
    mkdirSync(join(app, TEXT), { recursive: true });
    await expect(
      writeFiles(planned(), {
        cwd: app,
        yes: true,
        prompter: scriptedPrompter([]),
      }),
    ).rejects.toThrow(`- ${TEXT} is a folder`);
  });
});

describe('nitro-ui-kit add (write)', () => {
  const server = serveRegistries({
    '/r': buildFixture('kit'),
    '/other/r': buildFixture('third-party'),
  });
  const registry = `${server.url.origin}/r`;
  afterAll(() => server.stop());

  /** An app that added `button` once, then reformatted every copied file. */
  async function formattedApp() {
    const app = createApp(registry);
    expect((await runCli(['add', 'button'], { cwd: app })).status).toBe(0);
    for (const path of [
      'src/components/ui/button.tsx',
      'src/components/ui/pressable.tsx',
      'src/components/ui/text.tsx',
      'src/hooks/use-press.ts',
    ]) {
      writeFileSync(join(app, path), `${read(app, path)}// formatted\n`);
    }
    return app;
  }

  test('keeps the existing files of dependency items, direct and transitive, without a terminal', async () => {
    const app = await formattedApp();
    rmSync(join(app, 'src/components/ui/button.tsx'));
    const result = await runCli(['add', 'button'], { cwd: app });
    expect(result.status).toBe(0);
    expect(result.output).toContain(
      'Wrote 1 file:\n│    src/components/ui/button.tsx',
    );
    expect(result.output).toContain(
      [
        'Kept as they are (already in the app, added as dependencies):',
        '│    src/components/ui/pressable.tsx (pressable)',
        '│    src/components/ui/text.tsx (text)',
        '│    src/hooks/use-press.ts (use-press)',
        '│  To update one, add its item by name: nitro-ui-kit add <item>',
      ].join('\n'),
    );
    expect(read(app, 'src/hooks/use-press.ts')).toEndWith('// formatted\n');
  });

  test('keeps them with --yes too', async () => {
    const app = await formattedApp();
    const result = await runCli(['add', 'button', '--yes'], { cwd: app });
    expect(result.status).toBe(0);
    expect(read(app, 'src/components/ui/button.tsx')).not.toContain(
      '// formatted',
    );
    expect(read(app, 'src/components/ui/text.tsx')).toEndWith('// formatted\n');
  });

  test('keeps them in a terminal, without a question', async () => {
    const app = await formattedApp();
    rmSync(join(app, 'src/components/ui/button.tsx'));
    const prompter = scriptedPrompter([]);
    expect(await run(['add', 'button'], { cwd: app, prompter })).toBe(0);
    expect(prompter.asked).toEqual([]);
    expect(read(app, 'src/components/ui/text.tsx')).toEndWith('// formatted\n');
  });

  test('an item both named and depended on is requested: it asks', async () => {
    const app = await formattedApp();
    const prompter = scriptedPrompter([false, true]);
    expect(await run(['add', 'button', 'text'], { cwd: app, prompter })).toBe(
      0,
    );
    expect(prompter.asked).toEqual([
      'src/components/ui/button.tsx already exists. Overwrite it?',
      'src/components/ui/text.tsx already exists. Overwrite it?',
    ]);
    expect(read(app, 'src/components/ui/text.tsx')).not.toContain(
      '// formatted',
    );
    expect(read(app, 'src/components/ui/pressable.tsx')).toEndWith(
      '// formatted\n',
    );
  });

  test('keeps a dependency file of an item named by a third-party URL', async () => {
    const app = createApp(registry);
    const badge = 'src/components/ui/fixture-third-party/badge.tsx';
    writeFileSync(join(app, 'package.json'), '{}');
    mkdirSync(join(app, 'src/components/ui/fixture-third-party'), {
      recursive: true,
    });
    writeFileSync(join(app, badge), 'my badge');
    const result = await runCli(
      ['add', `${server.url.origin}/other/r/card.json`],
      { cwd: app },
    );
    expect(result.status).toBe(0);
    expect(result.output).toContain(`${badge} (fixture-third-party/badge)`);
    expect(read(app, badge)).toBe('my badge');
    expect(
      existsSync(join(app, 'src/components/ui/fixture-third-party/card.tsx')),
    ).toBe(true);
  });

  test('writes the files of an item and its dependencies to their folders', async () => {
    const app = createApp(registry);
    const result = await runCli(['add', 'button'], { cwd: app });
    expect(result.status).toBe(0);
    expect(result.output).toContain('Wrote 4 files');
    for (const path of [
      'src/components/ui/button.tsx',
      'src/components/ui/pressable.tsx',
      'src/components/ui/text.tsx',
      'src/hooks/use-press.ts',
    ]) {
      expect(existsSync(join(app, path))).toBe(true);
    }
  });

  test('rewrites @kit imports to relative paths', async () => {
    const app = createApp(registry, {
      component: 'app/ui',
      hook: 'app/hooks',
      theme: 'theme',
    });
    const result = await runCli(['add', 'button'], { cwd: app });
    expect(result.status).toBe(0);
    const button = read(app, 'app/ui/button.tsx');
    expect(button).toContain("import { Pressable } from './pressable';");
    expect(button).toContain("import { colors } from '../../theme/theme';");
    expect(button).toContain(
      "export type { Pressable as Base } from './pressable';",
    );
    expect(button).not.toContain('@kit/');
    expect(read(app, 'app/ui/pressable.tsx')).toContain(
      "import { usePress } from '../hooks/use-press';",
    );
  });

  test('a blocked target stops with a message, not a stack trace', async () => {
    const app = createApp(registry);
    writeFileSync(join(app, 'src'), 'a file');
    const result = await runCli(['add', 'button'], { cwd: app });
    expect(result.status).toBe(1);
    expect(result.output).toContain('src is a file, not a folder');
    expect(result.output).toContain('Nothing was written.');
    expect(result.output).not.toMatch(/\n\s+at /);
  });

  test('a second run without a terminal stops on changed files; --yes overwrites them', async () => {
    const app = createApp(registry);
    await runCli(['add', 'text'], { cwd: app });
    writeFileSync(join(app, 'src/components/ui/text.tsx'), 'mine');

    const stopped = await runCli(['add', 'text'], { cwd: app });
    expect(stopped.status).toBe(1);
    expect(stopped.output).toContain('Run again with --yes to overwrite them.');
    expect(read(app, 'src/components/ui/text.tsx')).toBe('mine');

    const forced = await runCli(['add', 'text', '--yes'], { cwd: app });
    expect(forced.status).toBe(0);
    expect(read(app, 'src/components/ui/text.tsx')).not.toBe('mine');
  });
});
