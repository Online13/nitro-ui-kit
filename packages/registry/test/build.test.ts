import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { buildRegistry } from '../src/build.ts';
import { parseBuiltItem } from '../src/schema.ts';
import { FIXTURES, tempDir } from './helpers.ts';

const KIT_INDEX = join(FIXTURES, 'kit', 'registry.json');

/** Writes a throwaway registry: `items` for the index, `files` for the sources. */
function writeRegistry(items: unknown[], files: Record<string, string> = {}) {
  const root = tempDir();
  writeFileSync(
    join(root, 'registry.json'),
    JSON.stringify({ name: 'test', items }),
  );
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return { index: join(root, 'registry.json'), out: join(root, 'r') };
}

function component(name: string, extra: Record<string, unknown> = {}) {
  return {
    name,
    type: 'component',
    title: name,
    description: `The ${name} component.`,
    files: [{ path: `components/${name}.tsx`, type: 'component' }],
    ...extra,
  };
}

function buildError(options: { index: string; out: string }): string {
  try {
    buildRegistry(options);
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('Expected the build to fail');
}

describe('buildRegistry', () => {
  test('builds the fixture kit, one JSON per item with content inlined', () => {
    const out = join(tempDir(), 'r');
    const items = buildRegistry({ index: KIT_INDEX, out });

    expect(items.map((item) => item.name)).toEqual([
      'theme',
      'use-press',
      'pressable',
      'text',
      'button',
    ]);
    expect(readdirSync(out).sort()).toEqual([
      'button.json',
      'index.json',
      'pressable.json',
      'text.json',
      'theme.json',
      'use-press.json',
    ]);

    const button = JSON.parse(readFileSync(join(out, 'button.json'), 'utf8'));
    expect(parseBuiltItem(button, 'button.json')).toEqual(button);
    expect(button).toEqual({
      name: 'button',
      type: 'component',
      title: 'Button',
      description: 'Fixture button.',
      files: [
        {
          path: 'components/button.tsx',
          type: 'component',
          content: readFileSync(
            join(FIXTURES, 'kit', 'components', 'button.tsx'),
            'utf8',
          ),
        },
      ],
      dependencies: ['fixture-color@1.0.0'],
      registryDependencies: ['pressable', 'text'],
    });
  });

  test('leaves out optional fields the source item does not have', () => {
    const out = join(tempDir(), 'r');
    buildRegistry({ index: KIT_INDEX, out });
    const text = JSON.parse(readFileSync(join(out, 'text.json'), 'utf8'));
    expect(Object.keys(text)).toEqual([
      'name',
      'type',
      'title',
      'description',
      'files',
    ]);
  });

  test('stops when an item does not match the schema', () => {
    const registry = writeRegistry([component('Card')], {
      'components/Card.tsx': '',
    });
    const message = buildError(registry);
    expect(message).toContain('Invalid item "Card"');
    expect(message).toContain('Must be kebab-case');
  });

  test('stops when the index does not exist', () => {
    const root = tempDir();
    expect(
      buildError({ index: join(root, 'registry.json'), out: root }),
    ).toContain('Cannot read the registry index');
  });

  test('stops when registryDependencies form a cycle', () => {
    const registry = writeRegistry(
      [
        component('a', { registryDependencies: ['b'] }),
        component('b', { registryDependencies: ['c'] }),
        component('c', { registryDependencies: ['a'] }),
      ],
      {
        'components/a.tsx': '',
        'components/b.tsx': '',
        'components/c.tsx': '',
      },
    );
    expect(buildError(registry)).toContain(
      'registryDependencies form a cycle: a -> b -> c -> a.',
    );
  });

  test('stops when an item depends on itself', () => {
    const registry = writeRegistry(
      [component('a', { registryDependencies: ['a'] })],
      { 'components/a.tsx': '' },
    );
    expect(buildError(registry)).toContain('form a cycle: a -> a.');
  });

  test('stops when a dependency is not in the registry', () => {
    const registry = writeRegistry(
      [component('a', { registryDependencies: ['missing'] })],
      { 'components/a.tsx': '' },
    );
    expect(buildError(registry)).toContain(
      'Item "a" depends on "missing", which is not in the registry.',
    );
  });

  test('stops when a file does not exist', () => {
    const registry = writeRegistry([component('a')]);
    expect(buildError(registry)).toContain(
      'Item "a": file components/a.tsx does not exist.',
    );
  });

  test('stops when a @kit import is not a file of the item or its dependencies', () => {
    const registry = writeRegistry([component('a'), component('b')], {
      'components/a.tsx': "import { B } from '@kit/components/b';\n",
      'components/b.tsx': '',
    });
    expect(buildError(registry)).toContain(
      'Item "a": components/a.tsx imports "@kit/components/b", which is not a file of the item, of its registryDependencies or of the theme.',
    );
  });

  test('does not follow transitive dependencies for @kit imports', () => {
    const registry = writeRegistry(
      [
        component('a', { registryDependencies: ['b'] }),
        component('b', { registryDependencies: ['c'] }),
        component('c'),
      ],
      {
        'components/a.tsx': "import { C } from '@kit/components/c';\n",
        'components/b.tsx': '',
        'components/c.tsx': '',
      },
    );
    expect(buildError(registry)).toContain('imports "@kit/components/c"');
  });

  test('accepts @kit imports of the item itself, a dependency and the theme', () => {
    const registry = writeRegistry(
      [
        {
          name: 'theme',
          type: 'theme',
          title: 'Theme',
          description: 'Theme.',
          files: [{ path: 'theme/colors.ts', type: 'theme' }],
        },
        component('b'),
        {
          ...component('a', { registryDependencies: ['b'] }),
          files: [
            { path: 'components/a.tsx', type: 'component' },
            { path: 'components/a/part.tsx', type: 'component' },
          ],
        },
      ],
      {
        'theme/colors.ts': '',
        'components/b/index.tsx': '',
        'components/b.tsx': '',
        'components/a.tsx': [
          "import { colors } from '@kit/theme/colors';",
          "import { B } from '@kit/components/b';",
          "import { Part } from '@kit/components/a/part';",
        ].join('\n'),
        'components/a/part.tsx': '',
      },
    );
    expect(buildRegistry(registry)).toHaveLength(3);
  });

  test('lists every problem and writes nothing', () => {
    const registry = writeRegistry(
      [component('a', { registryDependencies: ['missing'] }), component('b')],
      { 'components/b.tsx': "import '@kit/hooks/nope';\n" },
    );
    const message = buildError(registry);
    expect(message).toContain('depends on "missing"');
    expect(message).toContain('file components/a.tsx does not exist');
    expect(message).toContain('imports "@kit/hooks/nope"');
    expect(existsSync(registry.out)).toBe(false);
  });

  test('rejects two items with the same name', () => {
    const registry = writeRegistry([component('a'), component('a')], {
      'components/a.tsx': '',
    });
    expect(buildError(registry)).toContain('Two items are named "a".');
  });
});

describe('build script', () => {
  const script = join(import.meta.dir, '..', 'src', 'build-registry.ts');

  test('builds a registry on Node', () => {
    const out = join(tempDir(), 'r');
    const result = spawnSync(
      'node',
      [script, '--index', KIT_INDEX, '--out', out],
      { encoding: 'utf8' },
    );
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`Built 5 items into ${out}`);
  });

  test('exits with code 1 and the error on failure', () => {
    const registry = writeRegistry([component('a')]);
    const result = spawnSync(
      'node',
      [script, '--index', registry.index, '--out', registry.out],
      { encoding: 'utf8' },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('The registry build failed');
  });
});
