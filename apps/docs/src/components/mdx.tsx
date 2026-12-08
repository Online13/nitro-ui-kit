import defaultMdxComponents from 'fumadocs-ui/mdx';
import { DocsBody } from 'fumadocs-ui/layouts/notebook/page';
import type { MDXComponents } from 'mdx/types';
import { ColorTokens, PaletteGrid } from '@/components/theme/color-tokens';

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    PaletteGrid,
    ColorTokens,
    ...components,
  } satisfies MDXComponents;
}

// for the Fumadocs integration, `wrapper` gives the content its prose styles
export default getMDXComponents({ wrapper: DocsBody });
