import type { APIRoute } from 'astro';
import { absoluteUrl } from '@/lib/seo';

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(`User-agent: *
Allow: /

Sitemap: ${absoluteUrl('/sitemap-index.xml')}
`);
