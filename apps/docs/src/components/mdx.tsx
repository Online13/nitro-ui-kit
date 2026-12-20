import defaultMdxComponents from 'fumadocs-ui/mdx';
import { DocsBody } from 'fumadocs-ui/layouts/notebook/page';
import type { MDXComponents } from 'mdx/types';
import { ComponentGrid } from '@/components/component-grid';
import { LayerPlanes } from '@/components/preview/layer-planes';
import { PhonePreview } from '@/components/preview/phone-preview';
import { TaskGrid } from '@/components/task-grid';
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
    ComponentGrid,
    TaskGrid,
    PhonePreview,
    LayerPlanes,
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
