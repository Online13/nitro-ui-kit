import { describe, expect, test } from 'bun:test';
import { findKitImports, resolveKitImport } from '../src/imports.ts';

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
