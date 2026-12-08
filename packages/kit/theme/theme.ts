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

/**
 * Base color palette: the only place where color values are written.
 * `light` and `dark` pick every color from it, and components read `light` and `dark` through
 * `useTheme()`, never the palette. To use a new color, add it here first.
 * In each scale, a lower step is lighter.
 */
const palette = {
  white: '#ffffff',
  black: '#000000',
  gray: {
    50: '#f2f2f7',
    200: '#d1d1d6',
    400: '#aeaeb2',
    500: '#98989f',
    600: '#6c6c70',
    700: '#636366',
    800: '#38383a',
    900: '#1c1c1e',
  },
  /** Translucent gray fills, by opacity in percent. */
  grayFill: {
    12: 'rgba(120, 120, 128, 0.12)',
    24: 'rgba(118, 118, 128, 0.24)',
  },
  blue: {
    400: '#0a84ff',
    500: '#007aff',
  },
  red: {
    400: '#ff453a',
    500: '#ff3b30',
  },
} as const;

export const light: ThemeColors = {
  background: palette.white,
  surface: palette.gray[50],
  text: palette.black,
  border: palette.gray[200],
  primary: palette.gray[900],
  onPrimary: palette.white,
  secondary: palette.gray[700],
  onSecondary: palette.white,
  muted: palette.grayFill[12],
  onMuted: palette.gray[600],
  accent: palette.blue[500],
  onAccent: palette.white,
  destructive: palette.red[500],
  onDestructive: palette.white,
};

export const dark: ThemeColors = {
  background: palette.black,
  surface: palette.gray[900],
  text: palette.white,
  border: palette.gray[800],
  primary: palette.white,
  onPrimary: palette.black,
  secondary: palette.gray[400],
  onSecondary: palette.black,
  muted: palette.grayFill[24],
  onMuted: palette.gray[500],
  accent: palette.blue[400],
  onAccent: palette.white,
  destructive: palette.red[400],
  onDestructive: palette.white,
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
