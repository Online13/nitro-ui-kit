import { Platform } from 'nitro-ui-core';
import chevronBackSvg from './chevron-back.svg';
import chevronForwardSvg from './chevron-forward.svg';
import closeSvg from './close.svg';
import compassSvg from './compass.svg';
import heartFilledSvg from './heart-filled.svg';
import heartSvg from './heart.svg';
import personSvg from './person.svg';
import searchSvg from './search.svg';
import shuffleSvg from './shuffle.svg';
import slidersSvg from './sliders.svg';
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

/**
 * Icons for `Icon`, `IconButton`, `ButtonIcon`, `Chip` `removeIcon`, `AppBarBackButton` `icon`,
 * `MenuItemIcon`, `FabIcon` and `FabGroupItemIcon`.
 */
export const icons = {
  back: icon('chevron.backward', chevronBackSvg),
  chevronForward: icon('chevron.forward', chevronForwardSvg),
  close: icon('xmark', closeSvg),
  compass: icon('safari', compassSvg),
  heart: icon('heart', heartSvg),
  heartFilled: icon('heart.fill', heartFilledSvg),
  noNetwork: icon('wifi.slash', wifiOffSvg),
  person: icon('person', personSvg),
  search: icon('magnifyingglass', searchSvg),
  shuffle: icon('shuffle', shuffleSvg),
  sliders: icon('slider.horizontal.3', slidersSvg),
  star: icon('star.fill', starSvg),
};
