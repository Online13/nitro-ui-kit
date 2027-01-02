import { useSyncExternalStore } from 'react';
import { previewVariables, type Scheme } from '@/components/preview/variables';

/**
 * The color scheme of the previews (`PhonePreview`): one choice for every preview of the site, kept
 * in the browser, and apart from the scheme of the site itself.
 *
 * It is `data-preview-scheme="dark"` on <html>, and no attribute for light, the default. The script
 * of Layout.astro sets it from the storage before the first paint, and the styles read it, so a
 * page built in light does not flash before it turns dark.
 */

/** The key of the browser storage: `light` or `dark`, the last choice of the reader. */
export const previewSchemeKey = 'nitro-ui-kit:preview-scheme';

const declarations = (variables: [string, string][]) =>
  variables.map(([name, value]) => `${name}:${value}`).join(';');

const light = Object.entries(previewVariables('light'));
const dark = Object.entries(previewVariables('dark'));

/**
 * The kit theme of the previews, for a <style> of the page: the variables in light, then those that
 * are different in dark. A `kit-preview` with its own `data-scheme` (the wall of the landing page)
 * does not follow the choice: it sets its variables itself.
 */
export const previewSchemeCss = [
  `.kit-preview:not([data-scheme]){${declarations(light)}}`,
  `html[data-preview-scheme='dark'] .kit-preview:not([data-scheme]){${declarations(
    dark.filter(([, value], index) => value !== light[index][1]),
  )}}`,
].join('\n');

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ['data-preview-scheme'],
  });
  return () => observer.disconnect();
}

/** The scheme of the previews. Light while the page is built and hydrated. */
export function usePreviewScheme() {
  return useSyncExternalStore<Scheme>(
    subscribe,
    () =>
      document.documentElement.dataset.previewScheme === 'dark'
        ? 'dark'
        : 'light',
    () => 'light',
  );
}

/** Changes every preview of the page, and stores the choice for the next pages. */
export function setPreviewScheme(scheme: Scheme) {
  try {
    localStorage.setItem(previewSchemeKey, scheme);
  } catch {
    // Without storage, the choice lasts until the next page.
  }
  if (scheme === 'dark')
    document.documentElement.dataset.previewScheme = 'dark';
  else delete document.documentElement.dataset.previewScheme;
}
