import { Platform } from 'nitro-ui-core';
import chevronBackSvg from './chevron-back.svg';
import chevronForwardSvg from './chevron-forward.svg';
import closeSvg from './close.svg';
import heartFilledSvg from './heart-filled.svg';
import heartSvg from './heart.svg';
import searchSvg from './search.svg';
import starSvg from './star.svg';
import wifiOffSvg from './wifi-off.svg';
import type { IconSource } from '../../lib/theme/types';

/** A checked SF Symbol name. */
type SFSymbol = Extract<IconSource, { sfSymbol: unknown }>['sfSymbol'];

/** The same icon on both platforms: an SF Symbol on iOS, a bundled SVG on Android. */
function icon(sfSymbol: SFSymbol, svg: IconSource): IconSource {
  return Platform.select<IconSource, IconSource>({
    ios: { sfSymbol },
    android: svg,
  });
}

/** Icons for `Icon`, `IconButton`, `ButtonIcon`, `Chip` `removeIcon` and `AppBarBackButton` `icon`. */
export const icons = {
  back: icon('chevron.backward', chevronBackSvg),
  chevronForward: icon('chevron.forward', chevronForwardSvg),
  close: icon('xmark', closeSvg),
  heart: icon('heart', heartSvg),
  heartFilled: icon('heart.fill', heartFilledSvg),
  noNetwork: icon('wifi.slash', wifiOffSvg),
  search: icon('magnifyingglass', searchSvg),
  star: icon('star.fill', starSvg),
};

/** The bundled SVGs, the same image on both platforms. */
export const svgIcons = {
  heart: heartSvg,
  star: starSvg,
};
