// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import fumadocs from '@fumadocs/astro';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  // The absolute URLs of the SEO tags (src/lib/seo.ts) and of the sitemap are built from it.
  site: 'https://nitro-ui-kit.dev',
  integrations: [
    // Writes sitemap-index.xml. The URLs have no trailing slash, as the canonical URLs.
    sitemap({
      filter: (page) => !new URL(page).pathname.startsWith('/404'),
      serialize: (item) => ({
        ...item,
        url: item.url.replace(/(?<!^https?:\/\/[^/]+)\/$/, ''),
      }),
    }),
    fumadocs({
      components: './src/components/mdx.tsx',
      includeProcessedMarkdown: true,
      // Code is colored with the default themes of VS Code.
      rehypeCodeOptions: {
        themes: { light: 'light-plus', dark: 'dark-plus' },
      },
      // `npm` code blocks get one tab per package manager. The choice is kept across blocks.
      remarkNpmOptions: { persist: { id: 'package-manager' } },
    }),
  ],
  // Body and mono fonts, downloaded at build time and served by the site.
  // src/styles/global.css maps them to the Tailwind font families.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Geist',
      cssVariable: '--ff-body',
      weights: [400, 500, 600],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Geist Mono',
      cssVariable: '--ff-mono',
      weights: [400, 500],
      fallbacks: ['ui-monospace', 'monospace'],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
