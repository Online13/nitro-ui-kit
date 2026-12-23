import type { DesignTheme, ThemeColors } from './types';

/** Frosted glass: a pale, cold gradient, and see-through white panels over it. */
const palette = {
  white: '#ffffff',
  sky: '#a6d8ff',
  mint: '#c3f3e4',
  lilac: '#d9ccff',
  navy: { 500: '#3d4a7a', 900: '#101b4d' },
  glass: '#ffffff99',
  glassLine: '#ffffffd9',
  red: '#a81432',
} as const;

const light: ThemeColors = {
  background: palette.sky,
  surface: palette.glass,
  text: palette.navy[900],
  border: palette.glassLine,
  primary: palette.navy[900],
  onPrimary: palette.white,
  secondary: palette.white,
  onSecondary: palette.navy[900],
  muted: palette.glass,
  onMuted: palette.navy[500],
  accent: palette.navy[900],
  onAccent: palette.white,
  destructive: palette.red,
  onDestructive: palette.white,
};

export const frost: DesignTheme = {
  name: 'Frost',
  light,
  dark: light,
  typography: {
    largeTitle: { fontSize: 84, lineHeight: 92, fontWeight: 'medium' },
    title: { fontSize: 26, lineHeight: 32, fontWeight: 'semibold' },
    heading: { fontSize: 19, lineHeight: 25, fontWeight: 'semibold' },
    body: { fontSize: 16, lineHeight: 22, fontWeight: 'regular' },
    bodyStrong: { fontSize: 16, lineHeight: 21, fontWeight: 'semibold' },
    secondary: { fontSize: 14, lineHeight: 19, fontWeight: 'regular' },
    caption: { fontSize: 13, lineHeight: 18, fontWeight: 'regular' },
  },
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    screen: 24,
  },
  radius: { xs: 8, sm: 14, md: 26, lg: 30, control: (height) => height / 2 },
  sizes: { hitTarget: 46, icon: 24, hairline: 1, avatar: 96 },
  fonts: { heading: "'DS Sora', sans-serif", body: "'DS Sora', sans-serif" },
  backgroundImage: {
    colors: [palette.sky, palette.mint, palette.lilac],
    locations: [0, 0.45, 1],
  },
};
