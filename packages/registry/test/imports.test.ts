import { describe, expect, test } from 'bun:test';
import {
  findKitImports,
  resolveKitImport,
  rewriteKitImports,
} from '../src/imports.ts';

describe('rewriteKitImports', () => {
  const folders = {
    component: 'src/components/ui',
    hook: 'src/hooks',
    theme: 'src/theme',
  };
  const from = 'src/components/ui/button.tsx';

  test('rewrites the example of registry.md', () => {
    expect(
      rewriteKitImports(
        "import { usePress } from '@kit/hooks/use-press';",
        from,
        folders,
      ),
    ).toBe("import { usePress } from '../../hooks/use-press';");
  });

  test('rewrites every import form and keeps the quotes', () => {
    const source = [
      "import { Pressable } from '@kit/components/pressable';",
      'import type { Text } from "@kit/components/text";',
      "import '@kit/theme/global';",
      "export { colors } from '@kit/theme/colors';",
      "export * from '@kit/hooks/use-press';",
      "const lazy = import('@kit/components/sheet');",
    ].join('\n');
    expect(rewriteKitImports(source, from, folders)).toBe(
      [
        "import { Pressable } from './pressable';",
        'import type { Text } from "./text";',
        "import '../../theme/global';",
        "export { colors } from '../../theme/colors';",
        "export * from '../../hooks/use-press';",
        "const lazy = import('./sheet');",
      ].join('\n'),
    );
  });

  test('maps each type folder to its target folder', () => {
    const custom = {
      component: 'app/ui',
      hook: 'app/ui/hooks',
      theme: 'theme',
    };
    expect(
      rewriteKitImports(
        [
          "import { A } from '@kit/components/card/header';",
          "import { B } from '@kit/hooks/use-b';",
          "import { C } from '@kit/theme/colors';",
        ].join('\n'),
        'app/ui/card/index.tsx',
        custom,
      ),
    ).toBe(
      [
        "import { A } from './header';",
        "import { B } from '../hooks/use-b';",
        "import { C } from '../../../theme/colors';",
      ].join('\n'),
    );
  });

  test('leaves other specifiers as they are', () => {
    const source = [
      "import React from 'react';",
      "import { View } from 'nitro-ui-core';",
      "import { x } from '@kitten/core';",
      "import { y } from '@kit/pages/home';",
      "import { z } from '@kit/components';",
      "const path = '@kit/components/button';",
    ].join('\n');
    expect(rewriteKitImports(source, from, folders)).toBe(source);
  });

  test('a target in a dot-named folder gets a ./ prefix', () => {
    expect(
      rewriteKitImports(
        "import { usePress } from '@kit/hooks/use-press';",
        'src/ui/button.tsx',
        { ...folders, component: 'src/ui', hook: 'src/ui/.hooks' },
      ),
    ).toBe("import { usePress } from './.hooks/use-press';");
    expect(
      rewriteKitImports(
        'import { Base } from "@kit/components/.internal/base";',
        'src/components/ui/button.tsx',
        folders,
      ),
    ).toBe('import { Base } from "./.internal/base";');
  });

  test('a file in the same folder as its target gets a ./ prefix', () => {
    expect(
      rewriteKitImports("import { t } from '@kit/theme/colors';", 'index.ts', {
        ...folders,
        theme: '.',
      }),
    ).toBe("import { t } from './colors';");
  });
});

describe('findKitImports', () => {
  test('finds @kit specifiers in every import form', () => {
    const source = [
      "import { A } from '@kit/components/a';",
      'import type { B } from "@kit/components/b";',
      "import '@kit/theme/global';",
      "export { C } from '@kit/components/c';",
      "export * from '@kit/hooks/use-d';",
      "const e = await import('@kit/components/e');",
      'import {',
      '  F,',
      "} from '@kit/components/f';",
      "import React from 'react';",
      "import { View } from 'nitro-ui-core';",
    ].join('\n');
    expect(findKitImports(source)).toEqual([
      '@kit/components/a',
      '@kit/components/b',
      '@kit/theme/global',
      '@kit/components/c',
      '@kit/hooks/use-d',
      '@kit/components/e',
      '@kit/components/f',
    ]);
  });

  test('ignores strings that are not specifiers', () => {
    expect(findKitImports("const path = '@kit/components/a';")).toEqual([]);
  });
});

describe('resolveKitImport', () => {
  const paths = [
    'components/button.tsx',
    'components/card/index.tsx',
    'hooks/use-press.ts',
  ];

  test.each([
    ['@kit/components/button', 'components/button.tsx'],
    ['@kit/components/card', 'components/card/index.tsx'],
    ['@kit/hooks/use-press', 'hooks/use-press.ts'],
    ['@kit/components/chip', undefined],
    ['@kit/components/button.tsx', undefined],
  ])('%p resolves to %p', (specifier, expected) => {
    expect(resolveKitImport(specifier, paths)).toBe(expected);
  });
});
