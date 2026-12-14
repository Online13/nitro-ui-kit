import { Platform } from 'nitro-ui-core';
import type { TabBarIcon, TabBarSymbol } from 'nitro-ui-navigation';
import compassSvg from '../assets/icons/compass.svg';
import gridSvg from '../assets/icons/grid.svg';
import heartSvg from '../assets/icons/heart.svg';
import searchSvg from '../assets/icons/search.svg';

/** The same tab icon on both platforms, for the `tabBarIcon` option. */
function tabIcon(
  sfSymbol: TabBarSymbol['sfSymbol'],
  svg: TabBarIcon,
): TabBarIcon {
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
