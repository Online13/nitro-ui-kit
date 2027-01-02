/*
 * The values of the kit theme, `packages/kit/theme/theme.ts`, written into the docs so the
 * site doesn't build against the kit source. Update this file when the theme changes.
 *
 * Text fields may hold `code` spans in backticks: `InlineCode` renders them.
 */

/**
 * The base palette: the only place where the kit theme writes color values. `light` and `dark`
 * pick every color from it. In each scale, a lower step is lighter.
 */
export const palette = {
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
};

/** A palette entry as written in `theme.ts` without `palette.`: `white`, `gray[900]`. */
export type PaletteRef = string;

/** The color value of a palette entry. */
export function paletteColor(ref: PaletteRef): string {
  const match = /^(\w+)(?:\[(\d+)\])?$/.exec(ref);
  const entry = match && (palette as Record<string, unknown>)[match[1]];
  const value =
    match?.[2] === undefined
      ? entry
      : (entry as Record<string, string> | undefined)?.[match[2]];
  if (typeof value !== 'string')
    throw new Error(`"${ref}" is not in the palette.`);
  return value;
}

export interface ColorToken {
  /** Key in `ThemeColors`. */
  name: string;
  /** What the color controls. */
  role: string;
  light: PaletteRef;
  dark: PaletteRef;
  /** The components that read it. */
  usedBy: string;
}

export const colorTokens: ColorToken[] = [
  {
    name: 'background',
    role: 'Screen background.',
    light: 'white',
    dark: 'black',
    usedBy:
      '`BaseText` `inverse` color: selected `Chip` label. Close icon of a selected `Chip`. Selected `SegmentedControl` segment.',
  },
  {
    name: 'surface',
    role: 'Cards and sheets on the background.',
    light: 'gray[50]',
    dark: 'gray[900]',
    usedBy:
      '`Input` and `Textarea` `variant="outline"` fill. `Chip` `variant="filled"` background when not selected. `Dialog` panel. `SelectTrigger` `variant="outline"` fill. App screens.',
  },
  {
    name: 'text',
    role: 'Main text. Default icon color.',
    light: 'black',
    dark: 'white',
    usedBy:
      '`BaseText` `primary` color: `Title`, `Text`, `ItemTitle`, `CardTitle`, `AccordionTitle`, `DialogTitle`, `FieldLabel`, unselected `Chip` label, `SegmentedControl` label, selected `TabsTrigger` label, `Avatar` fallback, value of an `Input` with `onPress`. `Icon` and `Spinner` default color. Selected `Chip` background and border. Close icon of an unselected `Chip`. `SelectValue` and `SelectItemText`.',
  },
  {
    name: 'border',
    role: 'Borders and separators.',
    light: 'gray[200]',
    dark: 'gray[800]',
    usedBy:
      'Unselected `Chip` border. `Input` and `Textarea` `variant="outline"` border without an error. `ItemGroup` border and separators. `Divider`. Unchecked `Checkbox` border without `invalid`. Unselected `Radio` border. `Switch` track when off. `Slider` and `RangeSlider` rail. `TabsList` hairline. `Accordion` separators. `SelectTrigger` `variant="outline"` border without `invalid`.',
  },
  {
    name: 'primary',
    role: 'Main emphasis.',
    light: 'gray[900]',
    dark: 'white',
    usedBy:
      '`Button` `color="primary"`: `filled` background, `outline` border and content, `ghost` and `link` content. `Fab` `color="primary"` background. Checked `Checkbox` box. Selected `Radio` border and dot. `Switch` track when on. `Slider` and `RangeSlider` fill and thumb ring. `TabsList` line under the selected tab. `SelectItemCheck`.',
  },
  {
    name: 'onPrimary',
    role: 'Text and icons on `primary`.',
    light: 'white',
    dark: 'black',
    usedBy:
      '`Button` `filled` `primary` content. `Fab` `primary` content. `BaseText` `onPrimary` color. `Checkbox` check mark. `Switch` thumb. `Slider` and `RangeSlider` thumbs.',
  },
  {
    name: 'secondary',
    role: 'Second-level emphasis, next to `primary`.',
    light: 'gray[700]',
    dark: 'gray[400]',
    usedBy:
      '`Button` `color="secondary"`: `filled` background, `outline` border and content, `ghost` and `link` content. `Fab` `color="secondary"` background.',
  },
  {
    name: 'onSecondary',
    role: 'Text and icons on `secondary`.',
    light: 'white',
    dark: 'black',
    usedBy: '`Button` `filled` `secondary` content. `Fab` `secondary` content.',
  },
  {
    name: 'muted',
    role: 'Quiet fills.',
    light: 'gray[100]',
    dark: 'gray[850]',
    usedBy:
      '`Skeleton`. `Avatar` circle. `SegmentedControl` track. `Input` and `Textarea` `variant="filled"` field, and its border without an error. Pressed `Item`. `ItemMedia` `variant="icon"`. `StateViewMedia` `variant="icon"`. `SelectTrigger` `variant="filled"` field, and its border without `invalid`. Pressed `SelectItem`.',
  },
  {
    name: 'onMuted',
    role: 'Text on `muted`, secondary text and captions.',
    light: 'gray[700]',
    dark: 'gray[500]',
    usedBy:
      '`BaseText` `secondary` color: `Text` `secondary` and `caption`, `ItemDescription`, `CardDescription`, `FieldDescription`, `SectionHeaderDescription`, `StateViewDescription`, `DialogDescription`, unselected `TabsTrigger` label, placeholder of an `Input` with `onPress`. `AccordionChevron`. Placeholder of `SelectValue`. `SelectChevron`.',
  },
  {
    name: 'accent',
    role: 'Links and highlights.',
    light: 'blue[500]',
    dark: 'blue[400]',
    usedBy:
      '`BaseText` `accent` color. `Button` `color="accent"`: `filled` background, `outline` border and content, `ghost` and `link` content. `Fab` `color="accent"` background.',
  },
  {
    name: 'onAccent',
    role: 'Text and icons on `accent`.',
    light: 'white',
    dark: 'white',
    usedBy:
      '`BaseText` `onAccent` color. `Button` `filled` `accent` content. `Fab` `accent` content.',
  },
  {
    name: 'destructive',
    role: 'Destructive actions and errors.',
    light: 'red[500]',
    dark: 'red[400]',
    usedBy:
      '`Button` `color="destructive"`: `filled` background, `outline` border and content, `ghost` and `link` content. `Fab` `color="destructive"` background. `Input` and `Textarea` border with `invalid`. `Checkbox` border with `invalid`. `BaseText` `destructive` color: `FieldError`. `SelectTrigger` border with `invalid`.',
  },
  {
    name: 'onDestructive',
    role: 'Text and icons on `destructive`.',
    light: 'white',
    dark: 'white',
    usedBy:
      '`Button` `filled` `destructive` content. `Fab` `destructive` content.',
  },
];

const background = colorTokens.find((token) => token.name === 'background')!;

/** The `background` of each scheme, drawn behind the swatches of that scheme. */
export const schemeBackground = {
  light: paletteColor(background.light),
  dark: paletteColor(background.dark),
};

const surface = colorTokens.find((token) => token.name === 'surface')!;

/** The `surface` of each scheme, drawn behind the shadow of that scheme. */
export const schemeSurface = {
  light: paletteColor(surface.light),
  dark: paletteColor(surface.dark),
};

/** A shadow of the kit theme, with its color as a palette entry. Lengths are in points. */
export interface ShadowStyle {
  offsetX: number;
  offsetY: number;
  blurRadius: number;
  color: PaletteRef;
}

/** The `shadow` token, in `light` and in `dark`. */
export const shadow: Record<'light' | 'dark', ShadowStyle> = {
  light: { offsetX: 0, offsetY: 4, blurRadius: 12, color: 'blackAlpha[20]' },
  dark: { offsetX: 0, offsetY: 4, blurRadius: 12, color: 'blackAlpha[50]' },
};

/** A shadow as a CSS `box-shadow`. */
export function cssShadow(style: ShadowStyle): string {
  return `${style.offsetX}px ${style.offsetY}px ${style.blurRadius}px ${paletteColor(style.color)}`;
}

/* The constant tokens: the same in light and dark. */

export type FontWeight = 'regular' | 'medium' | 'semibold' | 'bold';

export interface TypographyStyle {
  fontSize: number;
  lineHeight: number;
  fontWeight: FontWeight;
}

export const typography: Record<string, TypographyStyle> = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: 'bold' },
  title: { fontSize: 24, lineHeight: 30, fontWeight: 'bold' },
  heading: { fontSize: 20, lineHeight: 25, fontWeight: 'semibold' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: 'regular' },
  bodyStrong: { fontSize: 17, lineHeight: 22, fontWeight: 'medium' },
  secondary: { fontSize: 15, lineHeight: 20, fontWeight: 'regular' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: 'regular' },
};

/** The CSS weight of each `FontWeight`, for the docs visuals. */
export const cssFontWeight: Record<FontWeight, number> = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
};

export const spacing: Record<string, number> = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  screen: 16,
};

/**
 * Without `full` and `control`, the functions of `radius`, which `RadiusScale` draws on its own:
 * `full(size)` returns `size / 2`, `control(height)` returns `radiusControl`.
 */
export const radius: Record<string, number> = {
  xs: 6,
  sm: 12,
  md: 16,
  lg: 20,
};

/** What the kit `radius.control(height)` returns, for every height: the corner of the controls. */
export const radiusControl = 12;

export const sizes = {
  hitTarget: 44,
  icon: 24,
  hairline: 1,
  avatar: 96,
};

export const opacity = {
  /**
   * Disabled controls: Button, IconButton, Fab, Checkbox, Radio, Select, Switch, Slider, RangeSlider,
   * TabsTrigger, AccordionTrigger.
   */
  disabled: 0.4,
};

/** `press`, `sheet` and `pulse` are durations in seconds. */
export const motion = {
  press: 0.15,
  pressScale: 0.95,
  pressOpacity: 0.5,
  sheet: 0.25,
  pulse: 0.8,
  pulseOpacity: 0.5,
};
