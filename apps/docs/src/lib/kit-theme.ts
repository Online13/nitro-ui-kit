/*
 * The values of the kit theme, `packages/kit/theme/theme.ts`, written into the docs so the
 * site doesn't build against the kit source. Update this file when the theme changes.
 *
 * Text fields may hold `code` spans in backticks: `InlineCode` renders them.
 */

export interface ColorToken {
  /** Key in `ThemeColors`. */
  name: string;
  /** What the color controls. */
  role: string;
  light: string;
  dark: string;
  /** The components that read it. */
  usedBy: string;
}

export const colorTokens: ColorToken[] = [
  {
    name: 'background',
    role: 'Screen background.',
    light: '#ffffff',
    dark: '#000000',
    usedBy: '`BaseText` `inverse` color: selected `Chip` label.',
  },
  {
    name: 'surface',
    role: 'Cards and sheets on the background.',
    light: '#f2f2f7',
    dark: '#1c1c1e',
    usedBy: 'No component of the first set. App screens.',
  },
  {
    name: 'text',
    role: 'Main text. Default icon color.',
    light: '#000000',
    dark: '#ffffff',
    usedBy:
      '`BaseText` `primary` color: `Title`, `Text`, `ItemTitle`. `Icon` default. Selected `Chip` background and border.',
  },
  {
    name: 'border',
    role: 'Borders and separators.',
    light: '#d1d1d6',
    dark: '#38383a',
    usedBy: 'Unselected `Chip` border. `ItemGroup` border and separators.',
  },
  {
    name: 'primary',
    role: 'Main emphasis.',
    light: '#1c1c1e',
    dark: '#ffffff',
    usedBy:
      '`Button` `color="primary"`: `fill` background, `contained` border and content, `ghost` content.',
  },
  {
    name: 'onPrimary',
    role: 'Text and icons on `primary`.',
    light: '#ffffff',
    dark: '#000000',
    usedBy: '`Button` `fill` `primary` content. `BaseText` `onPrimary` color.',
  },
  {
    name: 'secondary',
    role: 'Second-level emphasis, next to `primary`.',
    light: '#636366',
    dark: '#aeaeb2',
    usedBy:
      '`Button` `color="secondary"`: `fill` background, `contained` border and content, `ghost` content.',
  },
  {
    name: 'onSecondary',
    role: 'Text and icons on `secondary`.',
    light: '#ffffff',
    dark: '#000000',
    usedBy: '`Button` `fill` `secondary` content.',
  },
  {
    name: 'muted',
    role: 'Quiet fills.',
    light: 'rgba(120, 120, 128, 0.12)',
    dark: 'rgba(118, 118, 128, 0.24)',
    usedBy: '`Skeleton`. `Input` field. Pressed `Item`.',
  },
  {
    name: 'onMuted',
    role: 'Text on `muted`, secondary text and captions.',
    light: '#6c6c70',
    dark: '#98989f',
    usedBy:
      '`BaseText` `secondary` color: `Text` `secondary` and `caption`, `ItemDescription`.',
  },
  {
    name: 'accent',
    role: 'Links and highlights.',
    light: '#007aff',
    dark: '#0a84ff',
    usedBy: '`BaseText` `accent` color.',
  },
  {
    name: 'onAccent',
    role: 'Text and icons on `accent`.',
    light: '#ffffff',
    dark: '#ffffff',
    usedBy: '`BaseText` `onAccent` color.',
  },
  {
    name: 'destructive',
    role: 'Destructive actions and errors.',
    light: '#ff3b30',
    dark: '#ff453a',
    usedBy:
      '`Button` `color="destructive"`: `fill` background, `contained` border and content, `ghost` content. `Input` error state.',
  },
  {
    name: 'onDestructive',
    role: 'Text and icons on `destructive`.',
    light: '#ffffff',
    dark: '#ffffff',
    usedBy: '`Button` `fill` `destructive` content.',
  },
];

const background = colorTokens.find((token) => token.name === 'background')!;

/** The `background` of each scheme, drawn behind the swatches: `muted` is translucent. */
export const schemeBackground = {
  light: background.light,
  dark: background.dark,
};
