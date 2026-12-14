import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { findPath } from 'fumadocs-core/page-tree';
import { renderDocsOgImage } from '@/lib/og';
import { source } from '@/lib/source';

export const prerender = true;

export const getStaticPaths = (() => {
  return source.getPages().map((page) => ({
    params: { slug: decodeURI(page.slugs.join('/')) || undefined },
    props: { page },
  }));
}) satisfies GetStaticPaths;

/** The name of the tab of the docs the page is in: Get Started, Components, Theming... */
function sectionOf(url: string): string | undefined {
  const path = findPath(
    source.getPageTree().children,
    (node) => node.type === 'page' && node.url === url,
  );
  const folder = path?.find((node) => node.type === 'folder');
  return typeof folder?.name === 'string' ? folder.name : undefined;
}

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({
  props: { page },
}) =>
  renderDocsOgImage({
    title: page.data.title,
    description: page.data.description,
    section: sectionOf(page.url),
  });
