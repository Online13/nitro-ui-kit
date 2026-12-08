import defaultMdxComponents from 'fumadocs-ui/mdx';
import { DocsBody } from 'fumadocs-ui/layouts/notebook/page';
import type { MDXComponents } from 'mdx/types';
import { ColorTokens, PaletteGrid } from '@/components/theme/color-tokens';
import {
  MotionPreview,
  RadiusScale,
  SizesScale,
  SpacingScale,
  TypographyScale,
} from '@/components/theme/token-scales';

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    PaletteGrid,
    ColorTokens,
    TypographyScale,
    SpacingScale,
    RadiusScale,
    SizesScale,
    MotionPreview,
    ...components,
  } satisfies MDXComponents;
}

// for the Fumadocs integration, `wrapper` gives the content its prose styles
export default getMDXComponents({ wrapper: DocsBody });
