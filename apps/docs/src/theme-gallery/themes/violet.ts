import type { DesignTheme, ThemeColors } from './types';

/** A bank: one deep purple everywhere, white for the action, and the balance in large. */
const palette = {
  white: '#ffffff',
  purple: {
    100: '#e6d6ff',
    200: '#cfb0ff',
    400: '#8a4be0',
    600: '#5c14b8',
    800: '#430c8c',
  },
  red: '#ffc2cc',
} as const;

const light: ThemeColors = {
  background: palette.purple[600],
  surface: palette.purple[800],
  text: palette.white,
  border: palette.purple[400],
  primary: palette.white,
  onPrimary: palette.purple[600],
  secondary: palette.purple[200],
  onSecondary: palette.purple[800],
  muted: palette.purple[800],
  onMuted: palette.purple[100],
  accent: palette.white,
  onAccent: palette.purple[600],
  destructive: palette.red,
  onDestructive: palette.purple[800],
};

export const violet: DesignTheme = {
  name: 'Violet',
  light,
  dark: light,
  typography: {
    largeTitle: { fontSize: 54, lineHeight: 60, fontWeight: 'semibold' },
    title: { fontSize: 26, lineHeight: 32, fontWeight: 'semibold' },
    heading: { fontSize: 20, lineHeight: 26, fontWeight: 'semibold' },
    body: { fontSize: 17, lineHeight: 23, fontWeight: 'regular' },
    bodyStrong: { fontSize: 17, lineHeight: 22, fontWeight: 'semibold' },
    secondary: { fontSize: 15, lineHeight: 20, fontWeight: 'regular' },
    caption: { fontSize: 13, lineHeight: 18, fontWeight: 'medium' },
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
  radius: { xs: 6, sm: 12, md: 20, lg: 24, control: (height) => height / 2 },
  sizes: { hitTarget: 48, icon: 24, hairline: 1, avatar: 96 },
  fonts: {
    heading: "'DS Inter Tight', sans-serif",
    body: "'DS Inter Tight', sans-serif",
  },
};
