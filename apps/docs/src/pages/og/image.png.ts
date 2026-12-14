import type { APIRoute } from 'astro';
import { renderOgImage } from '@/lib/og';
import { siteImageText, siteTagline } from '@/lib/seo';

export const prerender = true;

// The image of the pages that have none of their own: the home page and the 404 page.
export const GET: APIRoute = () =>
  renderOgImage({ title: siteTagline, description: siteImageText });
