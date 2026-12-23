import type { DesignTheme, ThemeColors } from './types';

/** The sky after sunset: a gradient behind the screen, thin type, dark veils over it. */
const palette = {
  white: '#ffffff',
  night: '#0d4a86',
  mauve: '#7a5590',
  rose: '#e4627c',
  apricot: '#ffb466',
  wine: '#4a1636',
  /** `wine`, see-through. */
  veil: '#4a1636b3',
  veilLine: '#ffffff33',
  shell: '#ffe6da',
} as const;

const light: ThemeColors = {
  background: palette.night,
  surface: palette.veil,
  text: palette.white,
  border: palette.veilLine,
  primary: palette.apricot,
  onPrimary: palette.wine,
  secondary: palette.white,
  onSecondary: palette.wine,
  muted: palette.veil,
  onMuted: palette.shell,
  accent: palette.apricot,
  onAccent: palette.wine,
  destructive: palette.shell,
  onDestructive: palette.wine,
};

export const dusk: DesignTheme = {
  name: 'Dusk',
  light,
  dark: light,
  typography: {
    largeTitle: { fontSize: 172, lineHeight: 172, fontWeight: 'regular' },
    title: { fontSize: 30, lineHeight: 38, fontWeight: 'medium' },
    heading: { fontSize: 21, lineHeight: 27, fontWeight: 'medium' },
    body: { fontSize: 18, lineHeight: 24, fontWeight: 'regular' },
    bodyStrong: { fontSize: 17, lineHeight: 22, fontWeight: 'medium' },
    secondary: { fontSize: 16, lineHeight: 21, fontWeight: 'regular' },
    caption: { fontSize: 14, lineHeight: 18, fontWeight: 'regular' },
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
  radius: { xs: 8, sm: 16, md: 26, lg: 32, control: (height) => height / 2 },
  sizes: { hitTarget: 44, icon: 24, hairline: 1, avatar: 96 },
  fonts: {
    heading: "'DS Outfit', sans-serif",
    body: "'DS Outfit', sans-serif",
  },
  backgroundImage: {
    colors: [palette.night, palette.mauve, palette.rose, palette.apricot],
    locations: [0, 0.38, 0.66, 1],
  },
};
