import type { DesignTheme, ThemeColors } from './types';

/** A dark green ground, lime text, no corner anywhere, and numbers as large as the screen. */
const palette = {
  white: '#ffffff',
  green: { 200: '#b4dcc2', 500: '#3c9a70', 700: '#0f5e42', 900: '#07402c' },
  lime: '#c8ff45',
  pink: '#ffb0e4',
  orange: '#ff9d7a',
} as const;

const light: ThemeColors = {
  background: palette.green[900],
  surface: palette.green[700],
  text: palette.lime,
  border: palette.green[500],
  primary: palette.lime,
  onPrimary: palette.green[900],
  secondary: palette.pink,
  onSecondary: palette.green[900],
  muted: palette.green[700],
  onMuted: palette.green[200],
  accent: palette.white,
  onAccent: palette.green[900],
  destructive: palette.orange,
  onDestructive: palette.green[900],
};

export const track: DesignTheme = {
  name: 'Track',
  light,
  dark: light,
  typography: {
    largeTitle: { fontSize: 206, lineHeight: 226, fontWeight: 'regular' },
    title: { fontSize: 56, lineHeight: 66, fontWeight: 'regular' },
    heading: { fontSize: 30, lineHeight: 38, fontWeight: 'regular' },
    body: { fontSize: 18, lineHeight: 24, fontWeight: 'regular' },
    bodyStrong: { fontSize: 18, lineHeight: 24, fontWeight: 'medium' },
    secondary: { fontSize: 15, lineHeight: 20, fontWeight: 'regular' },
    caption: { fontSize: 14, lineHeight: 18, fontWeight: 'regular' },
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
  radius: { xs: 0, sm: 0, md: 0, lg: 0, control: () => 0 },
  sizes: { hitTarget: 48, icon: 24, hairline: 2, avatar: 96 },
  fonts: { heading: "'DS Anton', sans-serif", body: 'var(--font-sans)' },
};
