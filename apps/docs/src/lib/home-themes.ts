import type { FontWeight, TypographyStyle } from '@/lib/kit-theme';
import { cssFontWeight } from '@/lib/kit-theme';

/*
 * The themes of the Theming section of the landing page (src/components/home-themes.astro). A theme
 * gives both the code of its `theme.ts` and the CSS variables of the screen, so the two agree. Only
 * what the code shows differs from the kit theme.
 */

type Palette = Record<string, string | Record<number, string>>;

const colorKeys = [
  'background',
  'surface',
  'text',
  'border',
  'primary',
  'onPrimary',
  'muted',
  'onMuted',
  'accent',
] as const;

/** `display` draws the headings, `strong` what `bodyStrong` draws, and `text` the rest. */
type FontRole = 'display' | 'strong' | 'text';

interface Font {
  /** The file an app would import. */
  file: string;
  /** The family of the same face in `src/styles/home-themes.css`. */
  family: string;
}

const typographyKeys = {
  title: 'display',
  heading: 'display',
  body: 'text',
  bodyStrong: 'strong',
  secondary: 'text',
  caption: 'text',
} as const satisfies Record<string, FontRole>;
type TypographyKey = keyof typeof typographyKeys;

interface HomeTheme {
  id: string;
  name: string;
  /** What to look at, in a few words. */
  note: string;
  /** The color object the code shows, and the screen reads. */
  scheme: 'light' | 'dark';
  palette: Palette;
  /** Palette entries, as written in `theme.ts` after `palette.`. */
  colors: Record<(typeof colorKeys)[number], string>;
  /** Without it, the system font. A file is one face: its weight comes with it. */
  fonts?: Record<FontRole, Font>;
  typography: Record<TypographyKey, TypographyStyle>;
  /** `spacing.screen`. */
  screen: number;
  /** `radius.control`: a corner, or `pill` for `height / 2`. */
  control: number | 'pill';
}

const type = (
  fontSize: number,
  lineHeight: number,
  fontWeight: FontWeight,
): TypographyStyle => ({ fontSize, lineHeight, fontWeight });

/*
 * Each theme is one Shelfmark could have: an object or a place of books, with the type, the colors
 * and the corners it calls for. `primary` is also a text color, on `background`: keep it readable.
 */
export const homeThemes: HomeTheme[] = [
  {
    // The values of `apps/example/src/lib/theme/theme.ts`, in the system font.
    id: 'shelfmark',
    name: 'Shelfmark',
    note: 'The theme of the app',
    scheme: 'light',
    palette: {
      white: '#ffffff',
      black: '#000000',
      gray: { 700: '#636366', 900: '#1c1c1e' },
      stone: { 50: '#f3f3f1', 100: '#e6e6e2', 200: '#e2e2de' },
      blue: { 600: '#2b46d9' },
    },
    colors: {
      background: 'stone[50]',
      surface: 'white',
      text: 'black',
      border: 'stone[200]',
      primary: 'gray[900]',
      onPrimary: 'white',
      muted: 'stone[100]',
      onMuted: 'gray[700]',
      accent: 'blue[600]',
    },
    typography: {
      title: type(24, 30, 'bold'),
      heading: type(20, 25, 'semibold'),
      body: type(17, 22, 'regular'),
      bodyStrong: type(17, 22, 'medium'),
      secondary: type(15, 20, 'regular'),
      caption: type(13, 18, 'regular'),
    },
    screen: 24,
    control: 'pill',
  },
  {
    // The cloth of an old binding, with its title stamped in gold.
    id: 'cloth',
    name: 'Cloth',
    note: 'Green cloth, gold lettering',
    scheme: 'light',
    palette: {
      white: '#ffffff',
      green: {
        100: '#e6f0ea',
        300: '#a9c7b8',
        600: '#3c6a56',
        700: '#1f4a3a',
        800: '#173a2d',
        900: '#0d231b',
      },
      gold: '#e3b94f',
    },
    colors: {
      background: 'green[800]',
      surface: 'green[700]',
      text: 'green[100]',
      border: 'green[600]',
      primary: 'gold',
      onPrimary: 'green[900]',
      muted: 'green[900]',
      onMuted: 'green[300]',
      accent: 'gold',
    },
    fonts: {
      display: { file: 'CormorantGaramond-Bold', family: 'Home Cormorant' },
      strong: { file: 'EBGaramond-Bold', family: 'Home Garamond Bold' },
      text: { file: 'EBGaramond-Medium', family: 'Home Garamond' },
    },
    typography: {
      title: type(32, 36, 'bold'),
      heading: type(25, 29, 'bold'),
      body: type(18, 24, 'medium'),
      bodyStrong: type(18, 23, 'bold'),
      secondary: type(16, 21, 'medium'),
      caption: type(14, 18, 'medium'),
    },
    screen: 24,
    control: 6,
  },
  {
    // A newspaper: a fat headline, ink, one red, no curve.
    id: 'press',
    name: 'Press',
    note: 'Fat headlines, square corners',
    scheme: 'light',
    palette: {
      white: '#ffffff',
      black: '#0a0a0a',
      gray: { 100: '#ededed', 600: '#5c5c5c' },
      red: '#c8102e',
    },
    colors: {
      background: 'white',
      surface: 'white',
      text: 'black',
      border: 'black',
      primary: 'red',
      onPrimary: 'white',
      muted: 'gray[100]',
      onMuted: 'gray[600]',
      accent: 'red',
    },
    fonts: {
      display: { file: 'AbrilFatface-Regular', family: 'Home Abril' },
      strong: { file: 'Newsreader-SemiBold', family: 'Home Newsreader Bold' },
      text: { file: 'Newsreader-Regular', family: 'Home Newsreader' },
    },
    typography: {
      title: type(33, 37, 'bold'),
      heading: type(23, 28, 'bold'),
      body: type(17, 23, 'regular'),
      bodyStrong: type(17, 22, 'semibold'),
      secondary: type(15, 20, 'regular'),
      caption: type(13, 18, 'regular'),
    },
    screen: 20,
    control: 0,
  },
  {
    // The typescript of an author, corrected with a blue pencil.
    id: 'draft',
    name: 'Draft',
    note: 'A typewriter, a blue pencil',
    scheme: 'light',
    palette: {
      white: '#ffffff',
      ink: '#1d1f24',
      gray: { 100: '#e9ebee', 200: '#dadde2', 300: '#b4b9c2', 600: '#565c68' },
      pencil: '#1f49c7',
    },
    colors: {
      background: 'gray[100]',
      surface: 'white',
      text: 'ink',
      border: 'gray[300]',
      primary: 'pencil',
      onPrimary: 'white',
      muted: 'gray[200]',
      onMuted: 'gray[600]',
      accent: 'pencil',
    },
    fonts: {
      display: { file: 'SpecialElite-Regular', family: 'Home Special Elite' },
      strong: { file: 'CourierPrime-Bold', family: 'Home Courier Bold' },
      text: { file: 'CourierPrime-Regular', family: 'Home Courier' },
    },
    typography: {
      title: type(25, 31, 'regular'),
      heading: type(20, 25, 'regular'),
      body: type(15, 21, 'regular'),
      bodyStrong: type(15, 20, 'bold'),
      secondary: type(14, 19, 'regular'),
      caption: type(12, 17, 'regular'),
    },
    screen: 20,
    control: 2,
  },
  {
    // A picture book, for a library for children.
    id: 'storybook',
    name: 'Storybook',
    note: 'Round letters, round corners',
    scheme: 'light',
    palette: {
      white: '#ffffff',
      sky: { 50: '#e3f1ff', 100: '#cbe4ff', 200: '#a9d0f8' },
      navy: { 600: '#46558a', 900: '#1b2559' },
      berry: '#c2255c',
      blue: '#1558c0',
    },
    colors: {
      background: 'sky[50]',
      surface: 'white',
      text: 'navy[900]',
      border: 'sky[200]',
      primary: 'berry',
      onPrimary: 'white',
      muted: 'sky[100]',
      onMuted: 'navy[600]',
      accent: 'blue',
    },
    fonts: {
      display: { file: 'Fredoka-SemiBold', family: 'Home Fredoka' },
      strong: { file: 'Nunito-ExtraBold', family: 'Home Nunito Bold' },
      text: { file: 'Nunito-SemiBold', family: 'Home Nunito' },
    },
    typography: {
      title: type(31, 37, 'semibold'),
      heading: type(23, 28, 'semibold'),
      body: type(17, 23, 'medium'),
      bodyStrong: type(17, 23, 'bold'),
      secondary: type(15, 20, 'medium'),
      caption: type(13, 18, 'medium'),
    },
    screen: 20,
    control: 'pill',
  },
  {
    // Reading in bed: the `dark` colors, a dim text, and Literata, a typeface drawn for e-books.
    id: 'night',
    name: 'Night',
    note: 'Dim text, one warm light',
    scheme: 'dark',
    palette: {
      black: '#101012',
      gray: {
        300: '#d0d0d3',
        500: '#98989f',
        700: '#333338',
        800: '#26262a',
        900: '#1b1b1e',
      },
      amber: '#f2a93b',
    },
    colors: {
      background: 'black',
      surface: 'gray[900]',
      text: 'gray[300]',
      border: 'gray[700]',
      primary: 'amber',
      onPrimary: 'black',
      muted: 'gray[800]',
      onMuted: 'gray[500]',
      accent: 'amber',
    },
    fonts: {
      display: { file: 'Literata-SemiBold', family: 'Home Literata Bold' },
      strong: { file: 'Literata-SemiBold', family: 'Home Literata Bold' },
      text: { file: 'Literata-Regular', family: 'Home Literata' },
    },
    typography: {
      title: type(25, 32, 'semibold'),
      heading: type(20, 26, 'semibold'),
      body: type(16, 24, 'regular'),
      bodyStrong: type(16, 22, 'semibold'),
      secondary: type(14, 20, 'regular'),
      caption: type(12, 17, 'regular'),
    },
    screen: 20,
    control: 12,
  },
];

/** The value of a color of the theme. */
export function homeThemeColor(
  { id, palette, colors }: HomeTheme,
  key: keyof HomeTheme['colors'],
): string {
  const [, name, step] = /^(\w+)(?:\[(\d+)\])?$/.exec(colors[key]) ?? [];
  const entry = palette[name];
  const value = typeof entry === 'object' ? entry[Number(step)] : entry;
  if (!value) throw new Error(`${id}: "${colors[key]}" is not in the palette.`);
  return value;
}

/** What the section shows of the `theme.ts` of a theme. */
export function homeThemeCode(theme: HomeTheme): string {
  const { fonts } = theme;
  // Two roles can share a file: it is imported once, with the name of the first.
  const roles = Object.keys(fonts ?? {}) as FontRole[];
  const importName = (role: FontRole) =>
    roles.find((other) => fonts?.[other].file === fonts?.[role].file);
  const imports = roles
    .filter((role) => importName(role) === role)
    .map(
      (role) =>
        `import ${role} from '../assets/fonts/${fonts?.[role].file}.ttf';\n`,
    )
    .join('');
  const lines = Object.entries(typographyKeys).map(([key, role]) => {
    const { fontSize, lineHeight, fontWeight } =
      theme.typography[key as TypographyKey];
    const font = fonts ? `font: ${importName(role)}, ` : '';
    return `  ${key}: { ${font}fontSize: ${fontSize}, lineHeight: ${lineHeight}, fontWeight: '${fontWeight}' },`;
  });
  const control =
    theme.control === 'pill'
      ? '(height: number): number => height / 2'
      : `(_height: number): number => ${theme.control}`;
  return `${imports && `${imports}\n`}export const ${theme.scheme}: ThemeColors = {
${colorKeys.map((key) => `  ${key}: palette.${theme.colors[key]},`).join('\n')}
  // …
};

export const typography = {
${lines.join('\n')}
  // …
};

export const spacing = {
  screen: ${theme.screen},
  // …
};

export const radius = {
  control: ${control},
  // …
};`;
}

/** The color a line of `homeThemeCode` sets, if it sets one. */
export function homeThemeLineColor(theme: HomeTheme, line: string) {
  const key = colorKeys.find((name) => line.startsWith(`  ${name}: palette.`));
  return key && homeThemeColor(theme, key);
}

/** The CSS font of a role. */
export function homeThemeFont({ fonts }: HomeTheme, role: FontRole): string {
  return fonts ? `'${fonts[role].family}',serif` : 'system-ui,sans-serif';
}

/** The same values as the `--kit-*` variables that the `kit-*` classes read. */
export function homeThemeVariables(theme: HomeTheme): string {
  const kebab = (value: string) =>
    value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  const text = Object.entries(typographyKeys).flatMap(([key, role]) => {
    const style = theme.typography[key as TypographyKey];
    const name = `--kit-type-${kebab(key)}`;
    return [
      `${name}-size:${style.fontSize}px`,
      `${name}-line:${style.lineHeight}px`,
      `${name}-weight:${cssFontWeight[style.fontWeight]}`,
      `${name}-font:${homeThemeFont(theme, role)}`,
    ];
  });
  // CSS has no function of the height. The tallest control is 52px high: 26px is a pill for all.
  const control = theme.control === 'pill' ? 26 : theme.control;
  return [
    ...colorKeys.map(
      (key) => `--kit-color-${kebab(key)}:${homeThemeColor(theme, key)}`,
    ),
    ...text,
    `--kit-spacing-screen:${theme.screen}px`,
    `--kit-radius-control:${control}px`,
  ].join(';');
}
