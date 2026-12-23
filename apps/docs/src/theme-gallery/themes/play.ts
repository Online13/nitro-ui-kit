import type { DesignTheme, ThemeColors } from './types';

/** A learning game: white, thick rounded letters, and buttons with an edge to push. */
const palette = {
  white: '#ffffff',
  ink: '#3b2a1a',
  gray: { 100: '#f5f5f5', 200: '#e2e2e2', 600: '#6b6b6b' },
  orange: '#ff9f1c',
  teal: '#5fd6c5',
  blue: '#1268c4',
  red: '#c92a2a',
} as const;

const light: ThemeColors = {
  background: palette.white,
  surface: palette.white,
  text: palette.ink,
  border: palette.gray[200],
  primary: palette.orange,
  onPrimary: palette.ink,
  secondary: palette.teal,
  onSecondary: palette.ink,
  muted: palette.gray[100],
  onMuted: palette.gray[600],
  accent: palette.blue,
  onAccent: palette.white,
  destructive: palette.red,
  onDestructive: palette.white,
};

export const play: DesignTheme = {
  name: 'Play',
  light,
  dark: light,
  typography: {
    largeTitle: { fontSize: 32, lineHeight: 38, fontWeight: 'bold' },
    title: { fontSize: 25, lineHeight: 31, fontWeight: 'bold' },
    heading: { fontSize: 21, lineHeight: 27, fontWeight: 'bold' },
    body: { fontSize: 18, lineHeight: 24, fontWeight: 'medium' },
    bodyStrong: { fontSize: 18, lineHeight: 24, fontWeight: 'bold' },
    secondary: { fontSize: 16, lineHeight: 21, fontWeight: 'medium' },
    caption: { fontSize: 14, lineHeight: 19, fontWeight: 'medium' },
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
  radius: { xs: 8, sm: 14, md: 18, lg: 20, control: () => 16 },
  sizes: { hitTarget: 50, icon: 26, hairline: 2, avatar: 96 },
  fonts: {
    heading: "'DS Nunito', sans-serif",
    body: "'DS Nunito', sans-serif",
  },
};
