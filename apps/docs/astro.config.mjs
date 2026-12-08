// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import fumadocs from '@fumadocs/astro';

export default defineConfig({
  integrations: [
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
