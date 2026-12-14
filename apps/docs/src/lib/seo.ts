import { appName } from './shared';

// The metadata of the site: every SEO tag of every page is built here, and written by
// src/components/seo.astro. A page passes only what is its own (see PageSeo).

export const siteTagline = 'Building blocks for NitroUI apps';

export const siteDescription =
  'Building blocks for NitroUI apps: components and a theme. The nitro-ui-kit CLI copies their source code into your app, like shadcn/ui.';

/** The text of the image of the site, under the tagline: shorter than the description. */
export const siteImageText =
  'Components and a theme. A CLI copies their source code into your app.';

/** The generated images (src/lib/og.ts) all have this size and format. */
export const ogImage = { width: 1200, height: 630, type: 'image/png' };

/** The image of the pages that have none of their own. */
export const siteImageRoute = '/og/image.png';

export interface Breadcrumb {
  name: string;
  /** Path of the page, from the root of the site. */
  path: string;
}

/** What a page says about itself. Everything else comes from the site values. */
export interface PageSeo {
  /** Title of the page, without the site name. Leave it out on the home page. */
  title?: string;
  /** Defaults to the description of the site. */
  description?: string;
  /** Path of the image of the page. Defaults to the image of the site. */
  image?: string;
  /** `article` for a page of content, `website` (default) otherwise. */
  type?: 'website' | 'article';
  /** Keeps the page out of search engines. */
  noindex?: boolean;
  /** The pages above this one and this one, for the structured data. */
  breadcrumbs?: Breadcrumb[];
}

/** The absolute URL of a path of the site. Needs `site` in astro.config.mjs. */
export function absoluteUrl(path: string): string {
  return new URL(path, import.meta.env.SITE).href;
}

/**
 * The canonical URL of a page: absolute, and without a trailing slash, as Cloudflare serves the
 * pages (`html_handling` in wrangler.json). The home page keeps its slash.
 */
export function canonicalUrl(pathname: string): string {
  return absoluteUrl(pathname.replace(/(.)\/+$/, '$1'));
}

export function buildSeo(page: PageSeo, pathname: string) {
  const title = page.title
    ? `${page.title} - ${appName}`
    : `${appName} - ${siteTagline}`;
  const description = page.description ?? siteDescription;
  const url = canonicalUrl(pathname);

  const jsonLd: Record<string, unknown>[] = [];
  if (pathname === '/')
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: appName,
      description: siteDescription,
      url,
    });
  if (page.breadcrumbs && page.breadcrumbs.length > 1)
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: page.breadcrumbs.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: canonicalUrl(item.path),
      })),
    });

  return {
    title,
    description,
    url,
    type: page.type ?? 'website',
    siteName: appName,
    locale: 'en_US',
    noindex: page.noindex ?? false,
    image: {
      ...ogImage,
      url: absoluteUrl(page.image ?? siteImageRoute),
      alt: page.image
        ? `${page.title}: ${description}`
        : `${siteTagline}: ${siteImageText}`,
    },
    jsonLd,
  };
}
