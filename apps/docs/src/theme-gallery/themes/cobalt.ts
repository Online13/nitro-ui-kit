import type { DesignTheme, ThemeColors } from './types';

/** One vivid blue is the ground, lemon is the only emphasis, and every control is a pill. */
const palette = {
  white: '#ffffff',
  blue: {
    100: '#dbe0ff',
    300: '#7f90ff',
    500: '#1c39ff',
    700: '#0f27cc',
    900: '#0b1a8c',
  },
  lemon: '#eaff4f',
  coral: '#ffc2b8',
} as const;

const light: ThemeColors = {
  background: palette.blue[500],
  surface: palette.blue[700],
  text: palette.white,
  border: palette.blue[300],
  primary: palette.lemon,
  onPrimary: palette.blue[900],
  secondary: palette.white,
  onSecondary: palette.blue[500],
  muted: palette.blue[700],
  onMuted: palette.blue[100],
  accent: palette.lemon,
  onAccent: palette.blue[900],
  destructive: palette.coral,
  onDestructive: palette.blue[900],
};

export const cobalt: DesignTheme = {
  name: 'Cobalt',
  light,
  dark: light,
  typography: {
    largeTitle: { fontSize: 29, lineHeight: 34, fontWeight: 'semibold' },
    title: { fontSize: 23, lineHeight: 29, fontWeight: 'semibold' },
    heading: { fontSize: 18, lineHeight: 24, fontWeight: 'semibold' },
    body: { fontSize: 15, lineHeight: 22, fontWeight: 'regular' },
    bodyStrong: { fontSize: 14, lineHeight: 20, fontWeight: 'medium' },
    secondary: { fontSize: 13, lineHeight: 19, fontWeight: 'regular' },
    caption: { fontSize: 12, lineHeight: 17, fontWeight: 'regular' },
  },
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 18,
    xl: 24,
    xxl: 32,
    screen: 24,
  },
  radius: { xs: 12, sm: 18, md: 26, lg: 34, control: (height) => height / 2 },
  sizes: { hitTarget: 46, icon: 24, hairline: 1, avatar: 96 },
  fonts: {
    heading: "'DS Unbounded', sans-serif",
    body: "'DS Unbounded', sans-serif",
  },
};
