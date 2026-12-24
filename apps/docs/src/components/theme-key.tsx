import { useTheme } from 'fumadocs-ui/provider/base';
import { useEffect, useEffectEvent } from 'react';
import { flushSync } from 'react-dom';
import { isChristmasSeason, setChristmas, useChristmas } from '@/lib/season';

/** Where a letter has another use: a field, or an open list, which goes to the item it starts. */
const typing = 'input, textarea, select, [contenteditable], [role="listbox"]';

/**
 * The `D` key goes to the next theme: Light, Dark, Christmas in its season, and Light again. It takes
 * the place of the shortcut of Fumadocs, which only knows light and dark.
 */
export function ThemeKey() {
  const { resolvedTheme, setTheme } = useTheme();
  const christmas = useChristmas();

  function next() {
    if (christmas) {
      setChristmas(false);
      setTheme('light');
    } else if (resolvedTheme !== 'dark') setTheme('dark');
    else if (isChristmasSeason()) setChristmas(true);
    else setTheme('light');
  }

  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.key.toLowerCase() !== 'd') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.defaultPrevented || event.isComposing || event.repeat) return;
    if (event.target instanceof Element && event.target.closest(typing)) return;
    event.preventDefault();
    // A select with the focus also reads letters: `D` would pick Dark in the theme select.
    event.stopPropagation();
    if (document.startViewTransition)
      document.startViewTransition(() => flushSync(next));
    else next();
  });

  useEffect(() => {
    // In the capture phase, to come before the select.
    window.addEventListener('keydown', press, { capture: true });
    return () =>
      window.removeEventListener('keydown', press, { capture: true });
  }, []);

  return null;
}
