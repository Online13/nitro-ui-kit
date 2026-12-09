import { Platform } from 'nitro-ui-core';
import type { TabBarIcon, TabBarSymbol } from 'nitro-ui-navigation';
import chevronBackSvg from './assets/icons/chevron-back.svg';
import chevronForwardSvg from './assets/icons/chevron-forward.svg';
import closeSvg from './assets/icons/close.svg';
import compassSvg from './assets/icons/compass.svg';
import gridSvg from './assets/icons/grid.svg';
import heartFilledSvg from './assets/icons/heart-filled.svg';
import heartSvg from './assets/icons/heart.svg';
import searchSvg from './assets/icons/search.svg';
import slidersSvg from './assets/icons/sliders.svg';
import starSvg from './assets/icons/star.svg';
import wifiOffSvg from './assets/icons/wifi-off.svg';
import type { IconSource } from './theme/types';

/** A checked SF Symbol name. */
type SFSymbol = TabBarSymbol['sfSymbol'];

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
  sliders: icon('slider.horizontal.3', slidersSvg),
  star: icon('star.fill', starSvg),
};

/** The same tab icon on both platforms, for the `tabBarIcon` option. */
function tabIcon(sfSymbol: SFSymbol, svg: TabBarIcon): TabBarIcon {
  return Platform.select<TabBarIcon, TabBarIcon>({
    ios: { sfSymbol },
    android: svg,
  });
}

/** Tab bar icons: a compass, a grid, a magnifier and a heart. */
export const tabIcons = {
  discover: tabIcon('safari', compassSvg),
  explore: tabIcon('square.grid.2x2', gridSvg),
  search: tabIcon('magnifyingglass', searchSvg),
  favorites: tabIcon('heart', heartSvg),
};
