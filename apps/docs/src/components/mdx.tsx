import defaultMdxComponents from 'fumadocs-ui/mdx';
import { DocsBody } from 'fumadocs-ui/layouts/notebook/page';
import type { MDXComponents } from 'mdx/types';
import {
  ComponentColumns,
  ComponentSection,
} from '@/components/component-columns';
import { FileTree } from '@/components/file-tree';
import { LayerPlanes } from '@/components/preview/layer-planes';
import { PhonePreview } from '@/components/preview/phone-preview';
import { TypedText } from '@/components/preview/typed-text';
import { TaskGrid } from '@/components/task-grid';
import { ColorTokens, PaletteGrid } from '@/components/theme/color-tokens';
import {
  MotionPreview,
  ShadowPreview,
  RadiusScale,
  SizesScale,
  SpacingScale,
  TypographyScale,
} from '@/components/theme/token-scales';

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    ComponentColumns,
    ComponentSection,
    FileTree,
    TaskGrid,
    PhonePreview,
    LayerPlanes,
    TypedText,
    PaletteGrid,
    ColorTokens,
    TypographyScale,
    SpacingScale,
    RadiusScale,
    SizesScale,
    MotionPreview,
    ShadowPreview,
    ...components,
  } satisfies MDXComponents;
}

// for the Fumadocs integration, `wrapper` gives the content its prose styles
export default getMDXComponents({ wrapper: DocsBody });
