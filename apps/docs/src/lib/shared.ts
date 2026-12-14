import { createGetUrl } from 'fumadocs-core/source';
// The version of the CLI, read at build time: the docs document the kit of this release.
import { version } from '../../../../packages/registry/package.json';

export const appName = 'nitro-ui-kit';
export const appVersion = version;
export const docsRoute = '/docs';
export const docsImageRoute = '/og/docs';

export const gitConfig = {
  user: 'Online13',
  repo: 'nitro-ui-kit',
  branch: 'main',
};

export const githubUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, 'image.webp'];

  return { segments, url: getImageUrl(segments, page.locale) };
}
