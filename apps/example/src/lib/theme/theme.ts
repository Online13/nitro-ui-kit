import type { ColorValue, FontAsset, FontWeight } from 'nitro-ui-renderer';

/**
 * Shelfmark's copy of the kit theme. It keeps the exports and keys of the kit theme, with the
 * Shelfmark values, and adds the values of the app: the shelf gray, the book colors and the
 * cover sizes.
 */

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
  /** Shelfmark: the gray bar under the books. */
  shelf: ColorValue;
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
 * `white`, `black`, one gray scale, the warm grays of Shelfmark, one blue and one red scale, and
 * the book colors. In each scale, a lower step is lighter.
 * To use a new color, add it here first. The palette is not exported: components read the
 * semantic colors below through `useTheme()`, and the book colors through `bookColors`.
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
  /** Shelfmark's warm grays: page, fills, borders and shelves. */
  stone: {
    50: '#f3f3f1',
    100: '#e6e6e2',
    200: '#e2e2de',
    300: '#dcdcd7',
    400: '#cacac5',
  },
  blue: {
    400: '#0a84ff',
    500: '#007aff',
    /** Shelfmark accent: links. */
    600: '#2b46d9',
  },
  red: {
    400: '#ff453a',
    500: '#ff3b30',
  },
  /** The transparent blacks of the shadows, by opacity in percent. */
  blackAlpha: {
    20: '#00000033',
    50: '#00000080',
  },
  /** Book colors of the typographic covers and the decorative spines, with their text color. */
  book: {
    orange: '#a84e1f',
    blue: '#2d46d9',
    plum: '#5a2a4a',
    red: '#b8282a',
    pink: '#e8c8d0',
    wine: '#7a1f2e',
    navy: '#113d5b',
    yellow: '#f2d64e',
    green: '#1f5e48',
    lightBlue: '#dae4ee',
    indigo: '#3b3a62',
    ink: '#161616',
    /** Tinted cover text: cream on red, orange and wine. */
    cream: '#f6e5d3',
    /** Tinted cover text: dark plum on pink. */
    darkPlum: '#4a1a35',
    /** Tinted cover text: dark navy on light blue. */
    darkNavy: '#1b2b44',
  },
} as const;

/** Semantic colors, in one place: each key gets a palette entry for light and for dark. */
export const light: Theme = {
  background: palette.stone[50],
  surface: palette.white,
  text: palette.black,
  border: palette.stone[200],
  primary: palette.gray[900],
  onPrimary: palette.white,
  secondary: palette.gray[700],
  onSecondary: palette.white,
  muted: palette.stone[100],
  onMuted: palette.gray[700],
  accent: palette.blue[600],
  onAccent: palette.white,
  destructive: palette.red[500],
  onDestructive: palette.white,
  shelf: palette.stone[300],
  shadow: {
    offsetX: 0,
    offsetY: 4,
    blurRadius: 12,
    color: palette.blackAlpha[20],
  },
};

/** Kept so the file stays a valid kit theme. Shelfmark is light only: `useTheme()` never returns it. */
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
  shelf: palette.gray[800],
  shadow: {
    offsetX: 0,
    offsetY: 4,
    blurRadius: 12,
    color: palette.blackAlpha[50],
  },
};

/**
 * Returns `light`. Shelfmark is light only for now: it does not follow the system color scheme.
 * Kept as a hook, so components keep the kit API.
 */
export function useTheme(): Theme {
  return light;
}

/** A book color: the block and the text drawn on it. */
export interface BookColor {
  background: ColorValue;
  text: ColorValue;
}

export type BookColorName =
  | 'orange'
  | 'blue'
  | 'plum'
  | 'red'
  | 'pink'
  | 'wine'
  | 'navy'
  | 'yellow'
  | 'green'
  | 'lightBlue'
  | 'indigo'
  | 'ink'
  | 'stone';

/** Shelfmark: the colors of the typographic covers and of the decorative book spines. */
export const bookColors: Record<BookColorName, BookColor> = {
  orange: { background: palette.book.orange, text: palette.book.cream },
  blue: { background: palette.book.blue, text: palette.white },
  plum: { background: palette.book.plum, text: palette.white },
  red: { background: palette.book.red, text: palette.book.cream },
  pink: { background: palette.book.pink, text: palette.book.darkPlum },
  wine: { background: palette.book.wine, text: palette.book.cream },
  navy: { background: palette.book.navy, text: palette.white },
  yellow: { background: palette.book.yellow, text: palette.gray[900] },
  green: { background: palette.book.green, text: palette.white },
  lightBlue: {
    background: palette.book.lightBlue,
    text: palette.book.darkNavy,
  },
  indigo: { background: palette.book.indigo, text: palette.white },
  /** Spines only. */
  ink: { background: palette.book.ink, text: palette.white },
  /** Spines only. */
  stone: { background: palette.stone[400], text: palette.gray[900] },
};

/**
 * The colors a typographic cover can take. A book always gets the same one: `BookCover` picks it
 * from this list with a hash of the `workId`.
 */
export const coverColorNames: readonly BookColorName[] = [
  'orange',
  'blue',
  'plum',
  'red',
  'pink',
  'wine',
  'navy',
  'yellow',
  'green',
  'lightBlue',
  'indigo',
];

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
  /** Horizontal padding of a screen. Shelfmark: 24. */
  screen: 24,
};

export const radius = {
  xs: 6,
  sm: 12,
  md: 16,
  lg: 20,
  /** A circle for a square of `size`. */
  full: (size: number) => size / 2,
  /**
   * Corners of the controls: Button, Chip, Input, SegmentedControl. Gets the height of the control.
   * Shelfmark returns `height / 2`: every control is a pill.
   */
  control: (height: number): number => height / 2,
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
  /** Shelfmark: icon inside a line of text, the star of a rating. */
  iconInline: 14,
  /** Shelfmark: icon of an empty or error state, the no network icon. */
  iconLarge: 36,
  /** Shelfmark: thickness of a shelf bar. */
  shelf: 8,
  /** Shelfmark: thickness of a thin shelf bar, under a row of spines. */
  shelfThin: 6,
  /** Shelfmark: logo mark in the Onboarding brand row. */
  logo: 28,
};

export type CoverSize = 'small' | 'medium' | 'large';

/** One size of typographic cover: the block, its padding and its text. */
export interface CoverStyle {
  width: number;
  height: number;
  /** Inset of the title and the author from the cover edges. */
  padding: number;
  title: TypographyStyle;
  /** Author line, in capitals, at the bottom of the cover. */
  author: TypographyStyle;
}

/**
 * Shelfmark: the typographic covers, 2:3. `small` in the book rows, `medium` in the Discover
 * carousel and on Favorites, `large` on Book details.
 */
export const covers: Record<CoverSize, CoverStyle> & {
  /** Corner radius of a cover. A cover on a shelf rounds its top corners only. */
  radius: number;
} = {
  radius: 4,
  small: {
    width: 64,
    height: 96,
    padding: 6,
    title: { fontSize: 10, lineHeight: 12, fontWeight: 'semibold' },
    author: { fontSize: 7, lineHeight: 9, fontWeight: 'medium' },
  },
  medium: {
    width: 104,
    height: 156,
    padding: 10,
    title: { fontSize: 15, lineHeight: 18, fontWeight: 'semibold' },
    author: { fontSize: 10, lineHeight: 13, fontWeight: 'medium' },
  },
  large: {
    width: 160,
    height: 240,
    padding: 16,
    title: { fontSize: 34, lineHeight: 38, fontWeight: 'medium' },
    author: { fontSize: 11, lineHeight: 14, fontWeight: 'medium' },
  },
};

export const opacity = {
  /** Disabled controls: Button, IconButton. */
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
  /** Skeleton pulse, in seconds. */
  pulse: 0.8,
  /** Skeleton dimmed opacity. */
  pulseOpacity: 0.5,
  /** Shelfmark: speed of the drifting cover rows on Onboarding, in points per second. */
  shelfDrift: 40,
};
