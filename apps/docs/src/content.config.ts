import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { metaLoader, pageLoader } from '@fumadocs/astro/loaders';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';

/** `new`: a "New" tag in the navigation, see `src/lib/status.tsx`. */
const status = z.enum(['new']).optional();

export const collections = {
  docs: defineCollection({
    loader: pageLoader(),
    schema: pageSchema.extend({
      /** The npm package the page depends on: its name in the description links to npm. */
      npm: pageSchema.shape.description,
      /** On the link of the page in the sidebar. */
      status,
    }),
  }),
  meta: defineCollection({
    loader: metaLoader(),
    schema: metaSchema.extend({
      /** On the tab, for a root folder, or on the name of the folder in the sidebar. */
      status,
    }),
  }),
};
