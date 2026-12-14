import { generateOGImage } from 'fumadocs-ui/og/takumi';
import { appName } from './shared';

/**
 * The image of a link preview. PNG, as some crawlers do not read WebP. Its size and format are
 * `ogImage` in src/lib/seo.ts.
 */
export function renderOgImage(page: { title: string; description?: string }) {
  return generateOGImage({
    title: page.title,
    description: page.description,
    site: appName,
    format: 'png',
  });
}
