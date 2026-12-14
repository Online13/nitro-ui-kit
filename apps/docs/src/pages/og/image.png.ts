import type { APIRoute } from 'astro';
import { renderSiteOgImage } from '@/lib/og';

export const prerender = true;

// The image of the pages that have none of their own: the home page and the 404 page.
export const GET: APIRoute = () => renderSiteOgImage();
