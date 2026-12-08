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
    usedBy: '`BaseText` `inverse` color: selected `Chip` label.',
  },
  {
    name: 'surface',
    role: 'Cards and sheets on the background.',
    light: 'gray[50]',
    dark: 'gray[900]',
    usedBy: 'No component of the first set. App screens.',
  },
  {
    name: 'text',
    role: 'Main text. Default icon color.',
    light: 'black',
    dark: 'white',
    usedBy:
      '`BaseText` `primary` color: `Title`, `Text`, `ItemTitle`, unselected `Chip` label. `Icon` default color. Selected `Chip` background and border.',
  },
  {
    name: 'border',
    role: 'Borders and separators.',
    light: 'gray[200]',
    dark: 'gray[800]',
    usedBy: 'Unselected `Chip` border. `ItemGroup` border and separators.',
  },
  {
    name: 'primary',
    role: 'Main emphasis.',
    light: 'gray[900]',
    dark: 'white',
    usedBy:
      '`Button` `color="primary"`: `fill` background, `contained` border and content, `ghost` content.',
  },
  {
    name: 'onPrimary',
    role: 'Text and icons on `primary`.',
    light: 'white',
    dark: 'black',
    usedBy: '`Button` `fill` `primary` content. `BaseText` `onPrimary` color.',
  },
  {
    name: 'secondary',
    role: 'Second-level emphasis, next to `primary`.',
    light: 'gray[700]',
    dark: 'gray[400]',
    usedBy:
      '`Button` `color="secondary"`: `fill` background, `contained` border and content, `ghost` content.',
  },
  {
    name: 'onSecondary',
    role: 'Text and icons on `secondary`.',
    light: 'white',
    dark: 'black',
    usedBy: '`Button` `fill` `secondary` content.',
  },
  {
    name: 'muted',
    role: 'Quiet fills.',
    light: 'gray[100]',
    dark: 'gray[850]',
    usedBy:
      '`Skeleton`. `Input` field, and its border without an error. Pressed `Item`. `ItemMedia` `variant="icon"`.',
  },
  {
    name: 'onMuted',
    role: 'Text on `muted`, secondary text and captions.',
    light: 'gray[600]',
    dark: 'gray[500]',
    usedBy:
      '`BaseText` `secondary` color: `Text` `secondary` and `caption`, `ItemDescription`.',
  },
  {
    name: 'accent',
    role: 'Links and highlights.',
    light: 'blue[500]',
    dark: 'blue[400]',
    usedBy: '`BaseText` `accent` color.',
  },
  {
    name: 'onAccent',
    role: 'Text and icons on `accent`.',
    light: 'white',
    dark: 'white',
    usedBy: '`BaseText` `onAccent` color.',
  },
  {
    name: 'destructive',
    role: 'Destructive actions and errors.',
    light: 'red[500]',
    dark: 'red[400]',
    usedBy:
      '`Button` `color="destructive"`: `fill` background, `contained` border and content, `ghost` content. `Input` error border and message.',
  },
  {
    name: 'onDestructive',
    role: 'Text and icons on `destructive`.',
    light: 'white',
    dark: 'white',
    usedBy: '`Button` `fill` `destructive` content.',
  },
];

const background = colorTokens.find((token) => token.name === 'background')!;

/** The `background` of each scheme, drawn behind the swatches of that scheme. */
export const schemeBackground = {
  light: paletteColor(background.light),
  dark: paletteColor(background.dark),
};
