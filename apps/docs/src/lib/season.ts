import { useSyncExternalStore } from 'react';

/**
 * The Christmas theme (src/styles/christmas.css). It goes over the light or the dark theme, so it
 * is stored apart from them: a reader gets their own theme back in January.
 *
 * In November the reader can pick it. In December everyone has it, until they pick another theme.
 */

/** The key of the browser storage: `on` when the reader picked Christmas, `off` when they left it. */
export const christmasKey = 'christmas';

/** The months that offer it, from 0: November and December. */
export const christmasMonths = [10, 11];

/** The month where it is on by default: December. */
export const christmasDefaultMonth = 11;

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ['data-season'],
  });
  return () => observer.disconnect();
}

/** Whether the page wears the Christmas theme. */
export function useChristmas() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.season === 'christmas',
    () => false,
  );
}

/** Whether the date of the reader is in the season. */
export function isChristmasSeason() {
  return christmasMonths.includes(new Date().getMonth());
}

/** Stores the choice of the reader. The script of Layout.astro reads it on the next pages. */
export function setChristmas(on: boolean) {
  try {
    if (on) localStorage.setItem(christmasKey, 'on');
    else if (new Date().getMonth() === christmasDefaultMonth)
      localStorage.setItem(christmasKey, 'off');
    // Another theme picked in November does not say no to December.
    else localStorage.removeItem(christmasKey);
  } catch {
    // Without storage, the choice lasts until the next page.
  }
  if (on) document.documentElement.dataset.season = 'christmas';
  else delete document.documentElement.dataset.season;
}
