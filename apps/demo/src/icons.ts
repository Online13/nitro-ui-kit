import { Platform } from 'nitro-ui-core';
import addSvg from './assets/icons/add.svg';
import arrowBackSvg from './assets/icons/arrow-back.svg';
import bookSvg from './assets/icons/book.svg';
import checkSvg from './assets/icons/check.svg';
import chevronForwardSvg from './assets/icons/chevron-forward.svg';
import refreshSvg from './assets/icons/refresh.svg';
import shareSvg from './assets/icons/share.svg';
import type { IconSource } from './theme/types';

/** The same icon on both platforms: an SF Symbol on iOS, a bundled SVG on Android. */
function icon(sfSymbol: string, svg: IconSource): IconSource {
  return Platform.select<IconSource, IconSource>({
    ios: { sfSymbol },
    android: svg,
  });
}

export const icons = {
  add: icon('plus', addSvg),
  back: icon('chevron.backward', arrowBackSvg),
  book: icon('book.closed', bookSvg),
  check: icon('checkmark', checkSvg),
  chevronForward: icon('chevron.forward', chevronForwardSvg),
  refresh: icon('arrow.clockwise', refreshSvg),
  share: icon('square.and.arrow.up', shareSvg),
};
