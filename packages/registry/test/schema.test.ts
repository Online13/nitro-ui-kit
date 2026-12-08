import { describe, expect, test } from 'bun:test';
import {
  parseBuiltItem,
  parseSourceIndex,
  parseSourceItem,
  unsafePathReason,
} from '../src/schema.ts';

const sourceItem = {
  name: 'button',
  type: 'component',
  title: 'Button',
  description: 'Action button.',
  files: [{ path: 'components/button.tsx', type: 'component' }],
  dependencies: ['color@4.2.3', '@scope/pkg'],
  registryDependencies: ['pressable', 'https://example.com/r/text.json'],
};

const builtItem = {
  ...sourceItem,
  files: [{ ...sourceItem.files[0], content: 'export {};\n' }],
};

const URL = 'https://example.com/r/button.json';

function errorOf(parse: () => unknown): string {
  try {
    parse();
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error('Expected an error');
}

describe('built item', () => {
  test('accepts a valid item', () => {
    expect<unknown>(parseBuiltItem(builtItem, URL)).toEqual(builtItem);
  });

  test('accepts the optional fields left out', () => {
    const { dependencies, registryDependencies, ...item } = builtItem;
    expect(parseBuiltItem(item, URL).name).toBe('button');
  });

  test('accepts theme items and files', () => {
    const theme = {
      ...builtItem,
      name: 'theme',
      type: 'theme',
      files: [{ path: 'theme/colors.ts', type: 'theme', content: '' }],
    };
    expect(parseBuiltItem(theme, URL).type).toBe('theme');
  });

  test('requires file content', () => {
    const message = errorOf(() => parseBuiltItem(sourceItem, URL));
    expect(message).toContain(`Invalid item ${URL}`);
    expect(message).toContain('files[0].content');
  });

  test('names the item URL and the field in the error', () => {
    const message = errorOf(() =>
      parseBuiltItem({ ...builtItem, name: 'Button' }, URL),
    );
    expect(message).toContain(`Invalid item ${URL}`);
    expect(message).toContain('Must be kebab-case');
    expect(message).toContain('at name');
  });

  test('rejects an unknown type', () => {
    expect(() => parseBuiltItem({ ...builtItem, type: 'page' }, URL)).toThrow(
      'at type',
    );
  });

  test('rejects missing required fields', () => {
    for (const field of ['name', 'type', 'title', 'description', 'files']) {
      const item: Record<string, unknown> = { ...builtItem };
      delete item[field];
      expect(() => parseBuiltItem(item, URL)).toThrow(`at ${field}`);
    }
  });

  test('rejects an item without files', () => {
    expect(() => parseBuiltItem({ ...builtItem, files: [] }, URL)).toThrow(
      'at files',
    );
  });

  test('rejects a file outside the folder of its type', () => {
    const item = {
      ...builtItem,
      files: [{ path: 'hooks/button.tsx', type: 'component', content: '' }],
    };
    expect(errorOf(() => parseBuiltItem(item, URL))).toContain(
      'A file of type "component" must be in "components/"',
    );
  });

  test('rejects invalid npm dependencies', () => {
    for (const dependency of [
      '--global',
      'a b',
      'UPPER',
      '',
      // Shell metacharacters in the version: cmd.exe or sh would interpret them.
      'bar@1|whoami',
      'baz@$(id)',
      'foo@>=1',
      'foo@<2',
      'foo@1&calc',
      'foo@1;ls',
      'foo@"1"',
      "foo@'1'",
      'foo@`id`',
      'foo@%PATH%',
      'foo@1\\',
    ]) {
      expect(() =>
        parseBuiltItem({ ...builtItem, dependencies: [dependency] }, URL),
      ).toThrow('at dependencies[0]');
    }
  });

  test('accepts versions, ranges and tags', () => {
    const dependencies = [
      'react',
      'react@18.3.1',
      'react@^18.0.0',
      'react@~18.2',
      'react@18.x',
      'react@*',
      'react@latest',
      '@scope/pkg@2.0.0-beta.1',
      'pkg@1.0.0+build.5',
    ];
    expect(
      parseBuiltItem({ ...builtItem, dependencies }, URL).dependencies,
    ).toEqual(dependencies);
  });

  test('rejects invalid registry dependencies', () => {
    for (const dependency of ['Text', 'file:///etc/passwd', '../text']) {
      expect(() =>
        parseBuiltItem(
          { ...builtItem, registryDependencies: [dependency] },
          URL,
        ),
      ).toThrow('Must be a kebab-case item name or an http(s) URL');
    }
  });
});

describe('path safety', () => {
  const unsafe = [
    '/etc/passwd',
    'C:/Windows/system32',
    'components/../../secret.ts',
    '../components/button.tsx',
    'components\\button.tsx',
    'components//button.tsx',
    'components/./button.tsx',
    'components/',
  ];

  test.each(unsafe)('rejects %p', (path) => {
    expect(unsafePathReason(path)).toBeString();
    const item = {
      ...builtItem,
      files: [{ path, type: 'component', content: '' }],
    };
    expect(errorOf(() => parseBuiltItem(item, URL))).toContain(
      `Unsafe path "${path}"`,
    );
  });

  test.each(['components/button.tsx', 'components/button/index.tsx'])(
    'accepts %p',
    (path) => {
      expect(unsafePathReason(path)).toBeUndefined();
    },
  );
});

describe('source item', () => {
  test('accepts a file without content', () => {
    expect<unknown>(parseSourceItem(sourceItem, 'button')).toEqual(sourceItem);
  });

  test('names the item in the error', () => {
    expect(() =>
      parseSourceItem({ ...sourceItem, title: '' }, '"button"'),
    ).toThrow('Invalid item "button"');
  });
});

describe('source index', () => {
  const index = { name: 'kit', homepage: 'https://x.dev', items: [sourceItem] };

  test('accepts a valid index', () => {
    expect<unknown>(parseSourceIndex(index, 'registry.json')).toEqual(index);
  });

  test('names the invalid item and the index file', () => {
    const message = errorOf(() =>
      parseSourceIndex(
        {
          ...index,
          items: [sourceItem, { ...sourceItem, name: 'chip', files: [] }],
        },
        'registry.json',
      ),
    );
    expect(message).toContain('Invalid item "chip" in registry.json');
  });

  test('rejects an index without items', () => {
    expect(() => parseSourceIndex({ name: 'kit' }, 'registry.json')).toThrow(
      'Invalid registry index registry.json',
    );
  });
});
