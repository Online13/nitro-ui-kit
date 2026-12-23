import { Platform } from 'nitro-ui-core';
import chevronBackSvg from './chevron-back.svg';
import chevronForwardSvg from './chevron-forward.svg';
import closeSvg from './close.svg';
import editSvg from './edit.svg';
import heartFilledSvg from './heart-filled.svg';
import heartSvg from './heart.svg';
import minusSvg from './minus.svg';
import moreSvg from './more.svg';
import plusSvg from './plus.svg';
import searchSvg from './search.svg';
import shareSvg from './share.svg';
import starSvg from './star.svg';
import trashSvg from './trash.svg';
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
  edit: icon('pencil', editSvg),
  heart: icon('heart', heartSvg),
  heartFilled: icon('heart.fill', heartFilledSvg),
  minus: icon('minus', minusSvg),
  more: icon('ellipsis', moreSvg),
  noNetwork: icon('wifi.slash', wifiOffSvg),
  plus: icon('plus', plusSvg),
  search: icon('magnifyingglass', searchSvg),
  share: icon('square.and.arrow.up', shareSvg),
  star: icon('star.fill', starSvg),
  trash: icon('trash', trashSvg),
};

/** The bundled SVGs, the same image on both platforms. */
export const svgIcons = {
  heart: heartSvg,
  star: starSvg,
};
