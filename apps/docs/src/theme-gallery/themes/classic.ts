import type { DesignTheme, ThemeColors } from './types';

/** The look everyone knows: a white ground, quiet grays, one blue. */
const palette = {
  white: '#ffffff',
  black: '#0c0c0e',
  gray: {
    50: '#f2f2f7',
    200: '#e5e5ea',
    400: '#a0a0a8',
    700: '#5f5f66',
    800: '#38383a',
    900: '#1c1c1e',
  },
  blue: { 400: '#3d8bff', 500: '#0a6cff' },
  red: { 400: '#ff6b61', 500: '#d92d20' },
} as const;

const light: ThemeColors = {
  background: palette.white,
  surface: palette.white,
  text: palette.black,
  border: palette.gray[200],
  primary: palette.blue[500],
  onPrimary: palette.white,
  secondary: palette.gray[900],
  onSecondary: palette.white,
  muted: palette.gray[50],
  onMuted: palette.gray[700],
  accent: palette.blue[500],
  onAccent: palette.white,
  destructive: palette.red[500],
  onDestructive: palette.white,
};

const dark: ThemeColors = {
  background: palette.black,
  surface: palette.gray[900],
  text: palette.white,
  border: palette.gray[800],
  primary: palette.blue[400],
  onPrimary: palette.black,
  secondary: palette.white,
  onSecondary: palette.black,
  muted: palette.gray[900],
  onMuted: palette.gray[400],
  accent: palette.blue[400],
  onAccent: palette.black,
  destructive: palette.red[400],
  onDestructive: palette.black,
};

export const classic: DesignTheme = {
  name: 'Classic',
  light,
  dark,
  typography: {
    largeTitle: { fontSize: 32, lineHeight: 38, fontWeight: 'semibold' },
    title: { fontSize: 24, lineHeight: 30, fontWeight: 'semibold' },
    heading: { fontSize: 20, lineHeight: 25, fontWeight: 'semibold' },
    body: { fontSize: 16, lineHeight: 22, fontWeight: 'regular' },
    bodyStrong: { fontSize: 16, lineHeight: 21, fontWeight: 'medium' },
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
  radius: { xs: 6, sm: 12, md: 16, lg: 24, control: () => 14 },
  sizes: { hitTarget: 44, icon: 24, hairline: 1, avatar: 96 },
  fonts: { heading: 'var(--font-sans)', body: 'var(--font-sans)' },
};
