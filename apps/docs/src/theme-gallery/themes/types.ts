import {
  cssFontWeight,
  motion,
  opacity,
  type TypographyStyle,
} from '@/lib/kit-theme';

/** The same keys as `ThemeColors` in `packages/kit/theme/theme.ts`. */
export interface ThemeColors {
  background: string;
  surface: string;
  text: string;
  border: string;
  primary: string;
  onPrimary: string;
  secondary: string;
  onSecondary: string;
  muted: string;
  onMuted: string;
  accent: string;
  onAccent: string;
  destructive: string;
  onDestructive: string;
}

export type TypographyVariant =
  | 'largeTitle'
  | 'title'
  | 'heading'
  | 'body'
  | 'bodyStrong'
  | 'secondary'
  | 'caption';

type SpacingKey = 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'screen';

/** One theme: the groups of the kit `theme.ts`, then two that the kit does not have. */
export interface DesignTheme {
  name: string;
  light: ThemeColors;
  /** The same object as `light` when the identity does not change with the color scheme. */
  dark: ThemeColors;
  typography: Record<TypographyVariant, TypographyStyle>;
  spacing: Record<SpacingKey, number>;
  radius: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    /** Corners of the controls, from their height, as in the kit. */
    control: (height: number) => number;
  };
  sizes: { hitTarget: number; icon: number; hairline: number; avatar: number };
  /** Not in the kit: the font faces. On a NitroUI `Text` this is the `font` prop. */
  fonts: { heading: string; body: string };
  /**
   * Not in the kit: an image behind the screen, here a linear gradient from top to bottom. Its
   * colors are palette entries. `background` stays the color under it.
   */
  backgroundImage?: { colors: string[]; locations: number[] };
}

const kebab = (value: string) =>
  value.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** A theme as the `--kit-*` variables that the `kit-*` classes read. */
export function themeStyle(
  theme: DesignTheme,
  scheme: 'light' | 'dark' = 'light',
): string {
  const variables: Record<string, string | number> = {};
  const add = (group: string, values: object, unit = '') => {
    for (const [key, value] of Object.entries(values))
      if (typeof value !== 'function')
        variables[`--kit-${group}-${kebab(key)}`] = `${value}${unit}`;
  };
  add('color', theme[scheme]);
  add('spacing', theme.spacing, 'px');
  add('radius', theme.radius, 'px');
  add('size', theme.sizes, 'px');
  add('opacity', opacity);
  add('motion', motion);
  add('font', theme.fonts);
  // CSS has no function of the height. Half the height is a pill, whatever the control.
  const { hitTarget } = theme.sizes;
  const corner = theme.radius.control(hitTarget);
  variables['--kit-radius-control'] =
    corner >= hitTarget / 2 ? '999px' : `${corner}px`;
  for (const [key, style] of Object.entries(theme.typography)) {
    const name = `--kit-type-${kebab(key)}`;
    variables[`${name}-size`] = `${style.fontSize}px`;
    variables[`${name}-line`] = `${style.lineHeight}px`;
    variables[`${name}-weight`] = cssFontWeight[style.fontWeight];
  }
  const image = theme.backgroundImage;
  variables['--kit-background-image'] = image
    ? `linear-gradient(${image.colors.map((color, index) => `${color} ${image.locations[index] * 100}%`).join(', ')})`
    : 'none';
  return Object.entries(variables)
    .map(([name, value]) => `${name}:${value}`)
    .join(';');
}
