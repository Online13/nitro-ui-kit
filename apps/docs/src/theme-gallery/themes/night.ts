import type { DesignTheme, ThemeColors } from './types';

/** Music and video: near black, quiet dark tiles, one warm accent. The covers bring the color. */
const palette = {
  white: '#ffffff',
  black: '#121212',
  gray: { 400: '#b3b3b3', 700: '#3a3a3a', 800: '#282828', 850: '#1f1f1f' },
  coral: '#ff7a6b',
  red: '#ff9a9a',
} as const;

const light: ThemeColors = {
  background: palette.black,
  surface: palette.gray[850],
  text: palette.white,
  border: palette.gray[700],
  primary: palette.coral,
  onPrimary: palette.black,
  secondary: palette.white,
  onSecondary: palette.black,
  muted: palette.gray[800],
  onMuted: palette.gray[400],
  accent: palette.coral,
  onAccent: palette.black,
  destructive: palette.red,
  onDestructive: palette.black,
};

export const night: DesignTheme = {
  name: 'Night',
  light,
  dark: light,
  typography: {
    largeTitle: { fontSize: 30, lineHeight: 36, fontWeight: 'bold' },
    title: { fontSize: 24, lineHeight: 30, fontWeight: 'bold' },
    heading: { fontSize: 20, lineHeight: 26, fontWeight: 'bold' },
    body: { fontSize: 16, lineHeight: 22, fontWeight: 'regular' },
    bodyStrong: { fontSize: 15, lineHeight: 20, fontWeight: 'semibold' },
    secondary: { fontSize: 14, lineHeight: 19, fontWeight: 'regular' },
    caption: { fontSize: 13, lineHeight: 17, fontWeight: 'regular' },
  },
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    screen: 20,
  },
  radius: { xs: 4, sm: 6, md: 10, lg: 12, control: (height) => height / 2 },
  sizes: { hitTarget: 44, icon: 24, hairline: 1, avatar: 96 },
  fonts: { heading: 'var(--font-sans)', body: 'var(--font-sans)' },
};
