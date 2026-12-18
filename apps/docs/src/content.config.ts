import { defineCollection } from 'astro:content';
import { metaLoader, pageLoader } from '@fumadocs/astro/loaders';
import { pageSchema } from 'fumadocs-core/source/schema';

export const collections = {
  docs: defineCollection({
    loader: pageLoader(),
    schema: pageSchema.extend({
      /** The npm package the page depends on: its name in the description links to npm. */
      npm: pageSchema.shape.description,
    }),
  }),
  meta: defineCollection({ loader: metaLoader() }),
};
