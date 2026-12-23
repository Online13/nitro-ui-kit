import { classic } from './classic';
import { cobalt } from './cobalt';
import { dusk } from './dusk';
import { frost } from './frost';
import { night } from './night';
import { play } from './play';
import { press } from './press';
import { track } from './track';
import { violet } from './violet';

export { themeStyle, type DesignTheme } from './types';

export const themes = {
  classic,
  cobalt,
  track,
  dusk,
  play,
  night,
  frost,
  violet,
  press,
};
export type ThemeId = keyof typeof themes;
