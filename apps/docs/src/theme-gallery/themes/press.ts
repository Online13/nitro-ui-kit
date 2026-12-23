import type { DesignTheme, ThemeColors } from './types';

/** A printed page: black on pure white, a high-contrast serif, thin rules, no ground. */
const palette = {
  white: '#ffffff',
  black: '#000000',
  gray: { 100: '#f0f0f0', 600: '#595959' },
  red: '#c4001a',
} as const;

const light: ThemeColors = {
  background: palette.white,
  surface: palette.white,
  text: palette.black,
  border: palette.black,
  primary: palette.black,
  onPrimary: palette.white,
  secondary: palette.gray[100],
  onSecondary: palette.black,
  muted: palette.gray[100],
  onMuted: palette.gray[600],
  accent: palette.red,
  onAccent: palette.white,
  destructive: palette.red,
  onDestructive: palette.white,
};

export const press: DesignTheme = {
  name: 'Press',
  light,
  dark: light,
  typography: {
    largeTitle: { fontSize: 56, lineHeight: 56, fontWeight: 'regular' },
    title: { fontSize: 30, lineHeight: 34, fontWeight: 'regular' },
    heading: { fontSize: 22, lineHeight: 27, fontWeight: 'medium' },
    body: { fontSize: 18, lineHeight: 26, fontWeight: 'regular' },
    bodyStrong: { fontSize: 17, lineHeight: 22, fontWeight: 'semibold' },
    secondary: { fontSize: 15, lineHeight: 20, fontWeight: 'regular' },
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
  radius: { xs: 0, sm: 0, md: 0, lg: 0, control: () => 0 },
  sizes: { hitTarget: 44, icon: 22, hairline: 1, avatar: 96 },
  fonts: {
    heading: "'DS Bodoni Moda', serif",
    body: "'DS Bodoni Moda', serif",
  },
};
