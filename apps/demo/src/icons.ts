import { Platform } from 'nitro-ui-core';
import bookSvg from './assets/icons/book.svg';
import chevronForwardSvg from './assets/icons/chevron-forward.svg';
import refreshSvg from './assets/icons/refresh.svg';
import type { IconSource } from './theme/types';

/** The same icon on both platforms: an SF Symbol on iOS, a bundled SVG on Android. */
function icon(sfSymbol: string, svg: IconSource): IconSource {
  return Platform.select<IconSource, IconSource>({
    ios: { sfSymbol },
    android: svg,
  });
}

export const icons = {
  book: icon('book.closed', bookSvg),
  chevronForward: icon('chevron.forward', chevronForwardSvg),
  refresh: icon('arrow.clockwise', refreshSvg),
};
