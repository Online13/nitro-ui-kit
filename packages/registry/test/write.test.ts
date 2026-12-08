import { afterAll, describe, expect, test } from 'bun:test';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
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
): ResolvedItem {
  return {
    url: `https://kit.dev/r/${name}.json`,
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

  test('two items that write the same target path stop the command', () => {
    expect(() =>
      planFiles(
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
    ).toThrow('- src/components/ui/button.tsx: "button", "button"');
  });

  test('targets that differ only by case stop the command', () => {
    expect(() =>
      planFiles(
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
    ).toThrow(
      '- src/components/ui/Card.tsx and src/components/ui/card.tsx: "a", "b"',
    );
  });

  test('files of different types that meet in one folder stop the command', () => {
    expect(() =>
      planFiles(
        [
          resolvedItem('a', [{ path: 'components/x.ts', type: 'component' }]),
          resolvedItem('b', [{ path: 'hooks/x.ts', type: 'hook' }]),
        ],
        { component: 'src', hook: 'src', theme: 'src/theme' },
      ),
    ).toThrow(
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

describe('nui-kit add (write)', () => {
  const server = serveRegistries({ '/r': buildFixture('kit') });
  const registry = `${server.url.origin}/r`;
  afterAll(() => server.stop());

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
