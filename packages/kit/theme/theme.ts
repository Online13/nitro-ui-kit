import {
  useColorScheme,
  type ColorValue,
  type FontWeight,
} from 'nitro-ui-renderer';

/** Colors. One object for light, one for dark, with the same keys. */
export interface ThemeColors {
  /** Screen background. */
  background: ColorValue;
  /** Cards and sheets on the background. */
  surface: ColorValue;
  /** Main text, icons by default. */
  text: ColorValue;
  /** Borders and separators. */
  border: ColorValue;
  /** Main emphasis: primary Button background. */
  primary: ColorValue;
  /** Text and icons on `primary`. */
  onPrimary: ColorValue;
  /** Second-level emphasis, next to `primary`. */
  secondary: ColorValue;
  /** Text and icons on `secondary`. */
  onSecondary: ColorValue;
  /** Quiet fills: Skeleton, Input field, pressed Item. */
  muted: ColorValue;
  /** Text on `muted`, and secondary text and captions. */
  onMuted: ColorValue;
  /** Links and highlights. */
  accent: ColorValue;
  /** Text and icons on `accent`. */
  onAccent: ColorValue;
  /** Destructive actions, Input error state. */
  destructive: ColorValue;
  /** Text and icons on `destructive`. */
  onDestructive: ColorValue;
}

export type Theme = ThemeColors;

export const light: ThemeColors = {
  background: '#ffffff',
  surface: '#f2f2f7',
  text: '#000000',
  border: '#d1d1d6',
  primary: '#1c1c1e',
  onPrimary: '#ffffff',
  secondary: '#636366',
  onSecondary: '#ffffff',
  muted: 'rgba(120, 120, 128, 0.12)',
  onMuted: '#6c6c70',
  accent: '#007aff',
  onAccent: '#ffffff',
  destructive: '#ff3b30',
  onDestructive: '#ffffff',
};

export const dark: ThemeColors = {
  background: '#000000',
  surface: '#1c1c1e',
  text: '#ffffff',
  border: '#38383a',
  primary: '#ffffff',
  onPrimary: '#000000',
  secondary: '#aeaeb2',
  onSecondary: '#000000',
  muted: 'rgba(118, 118, 128, 0.24)',
  onMuted: '#98989f',
  accent: '#0a84ff',
  onAccent: '#ffffff',
  destructive: '#ff453a',
  onDestructive: '#ffffff',
};

/**
 * Returns `light` or `dark`, from `useColorScheme()` (`nitro-ui-renderer`).
 * Re-renders when the color scheme changes.
 */
export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

/** The other tokens are constants: the same in light and dark. */

export interface TypographyStyle {
  fontSize: number;
  lineHeight: number;
  fontWeight: FontWeight;
}

export type TypographyVariant =
  | 'largeTitle'
  | 'title'
  | 'heading'
  | 'body'
  | 'bodyStrong'
  | 'secondary'
  | 'caption';

export const typography: Record<TypographyVariant, TypographyStyle> = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: 'bold' },
  title: { fontSize: 24, lineHeight: 30, fontWeight: 'bold' },
  heading: { fontSize: 20, lineHeight: 25, fontWeight: 'semibold' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: 'regular' },
  bodyStrong: { fontSize: 17, lineHeight: 22, fontWeight: 'medium' },
  secondary: { fontSize: 15, lineHeight: 20, fontWeight: 'regular' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: 'regular' },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  /** Horizontal padding of a screen. */
  screen: 16,
};

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  /** A circle for a square of `size`. */
  full: (size: number) => size / 2,
};

export const sizes = {
  /** Smallest tappable size. */
  hitTarget: 44,
  /** Default Icon size. */
  icon: 24,
  /** Borders and separators. */
  hairline: 1,
};

export const motion = {
  /** Pressable press animation, in seconds. */
  press: 0.15,
  /** Pressable scale while pressed. */
  pressScale: 0.95,
  /** Skeleton pulse, in seconds. */
  pulse: 0.8,
  /** Skeleton dimmed opacity. */
  pulseOpacity: 0.5,
};
