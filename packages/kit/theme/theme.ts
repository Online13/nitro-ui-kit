import {
  useColorScheme,
  type ColorValue,
  type FontAsset,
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
  /** Quiet fills: Skeleton, Avatar, SegmentedControl track, Input and Textarea fields, pressed Item. */
  muted: ColorValue;
  /** Text on `muted`, and secondary text and captions. */
  onMuted: ColorValue;
  /** Links and highlights. */
  accent: ColorValue;
  /** Text and icons on `accent`. */
  onAccent: ColorValue;
  /** Destructive actions, error state of Input, Textarea and Checkbox. */
  destructive: ColorValue;
  /** Text and icons on `destructive`. */
  onDestructive: ColorValue;
}

/** One shadow, as an entry of the NitroUI `boxShadow`. Lengths are in points. */
export interface ShadowStyle {
  offsetX: number;
  offsetY: number;
  blurRadius: number;
  color: ColorValue;
}

/** What `useTheme()` returns: the colors, and the shadow, which changes with them. */
export interface Theme extends ThemeColors {
  /** Under a view that floats above the content: Fab. */
  shadow: ShadowStyle;
}

/**
 * Base color palette: the only place where color values are written.
 * `white`, `black`, and one gray, one blue and one red scale, then `blackAlpha`, the transparent
 * blacks of the shadows, by opacity in percent. In each scale, a lower step is lighter.
 * To use a new color, add it here first. The palette is not exported: components read the
 * semantic colors below through `useTheme()`, never the palette.
 */
const palette = {
  white: '#ffffff',
  black: '#000000',
  gray: {
    50: '#f2f2f7',
    100: '#e5e5ea',
    200: '#d1d1d6',
    400: '#aeaeb2',
    500: '#98989f',
    600: '#6c6c70',
    700: '#636366',
    800: '#38383a',
    850: '#2c2c2e',
    900: '#1c1c1e',
  },
  blue: {
    400: '#0a84ff',
    500: '#007aff',
  },
  red: {
    400: '#ff453a',
    500: '#ff3b30',
  },
  blackAlpha: {
    20: '#00000033',
    50: '#00000080',
  },
} as const;

/** Semantic colors and shadow, in one place: each color is a palette entry, for light and for dark. */
export const light: Theme = {
  background: palette.white,
  surface: palette.gray[50],
  text: palette.black,
  border: palette.gray[200],
  primary: palette.gray[900],
  onPrimary: palette.white,
  secondary: palette.gray[700],
  onSecondary: palette.white,
  muted: palette.gray[100],
  onMuted: palette.gray[700],
  accent: palette.blue[500],
  onAccent: palette.white,
  destructive: palette.red[500],
  onDestructive: palette.white,
  shadow: {
    offsetX: 0,
    offsetY: 4,
    blurRadius: 12,
    color: palette.blackAlpha[20],
  },
};

export const dark: Theme = {
  background: palette.black,
  surface: palette.gray[900],
  text: palette.white,
  border: palette.gray[800],
  primary: palette.white,
  onPrimary: palette.black,
  secondary: palette.gray[400],
  onSecondary: palette.black,
  muted: palette.gray[850],
  onMuted: palette.gray[500],
  accent: palette.blue[400],
  onAccent: palette.white,
  destructive: palette.red[400],
  onDestructive: palette.white,
  shadow: {
    offsetX: 0,
    offsetY: 4,
    blurRadius: 12,
    color: palette.blackAlpha[50],
  },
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
  /**
   * A font file, imported from a `.ttf` or an `.otf`. The file sets the weight: `fontWeight` is then
   * not used. Default: the system font.
   */
  font?: FontAsset;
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
  xxs: 2,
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
  xs: 6,
  sm: 12,
  md: 16,
  lg: 20,
  /** A circle for a square of `size`. */
  full: (size: number) => size / 2,
  /**
   * Corners of the controls: Button, Chip, Input, Textarea, SegmentedControl. Gets the height of the control.
   * Return `height / 2` to make every control a pill.
   */
  control: (_height: number): number => 12,
};

export const sizes = {
  /** Smallest tappable size. */
  hitTarget: 44,
  /** Default Icon size. */
  icon: 24,
  /** Borders and separators. */
  hairline: 1,
  /** Diameter of a `large` Avatar. A `medium` Avatar uses `hitTarget`. */
  avatar: 96,
};

export const opacity = {
  /**
   * Disabled controls: Button, IconButton, Fab, Checkbox, Radio, Select, Switch, Slider, RangeSlider,
   * TabsTrigger, AccordionTrigger.
   */
  disabled: 0.4,
};

export const motion = {
  /** Pressable press animation, in seconds. */
  press: 0.15,
  /** Pressable scale while pressed. */
  pressScale: 0.95,
  /** Opacity of a `Pressable` with `pressOpacity`, while pressed. */
  pressOpacity: 0.5,
  /** BottomSheet: opening, closing, and going to a snap point, in seconds. */
  sheet: 0.25,
  /** Skeleton pulse, and one Spinner turn, in seconds. */
  pulse: 0.8,
  /** Skeleton dimmed opacity. */
  pulseOpacity: 0.5,
};
