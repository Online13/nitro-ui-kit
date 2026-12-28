import {
  Text as NativeText,
  type TextProps as NativeTextProps,
} from 'nitro-ui-renderer';
import {
  typography,
  useTheme,
  type ThemeColors,
  type TypographyVariant,
} from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';

export type TextColor =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'onAccent'
  | 'onPrimary'
  | 'inverse'
  | 'destructive';

export type BaseTextProps = DistributiveOmit<
  NativeTextProps,
  'color' | 'fontSize' | 'fontWeight' | 'lineHeight' | 'font'
> & {
  /** Typography variant: sets `font`, `fontSize`, `lineHeight` and `fontWeight`. */
  token: TypographyVariant;
  /** Theme color of the text. Default: 'primary'. */
  color?: TextColor;
  /** Overrides the variant's `fontWeight`. No effect when the variant has a `font`. */
  weight?: NativeTextProps['fontWeight'];
};

const themeColors: Record<TextColor, keyof ThemeColors> = {
  primary: 'text',
  secondary: 'onMuted',
  accent: 'accent',
  onAccent: 'onAccent',
  onPrimary: 'onPrimary',
  inverse: 'background',
  destructive: 'destructive',
};

/** Typography base: font, font size, line height, weight and color from the theme tokens. */
export function BaseText({
  token,
  color = 'primary',
  weight,
  ...props
}: BaseTextProps) {
  const theme = useTheme();
  const style = typography[token];
  return (
    <NativeText
      {...props}
      font={style.font}
      fontSize={style.fontSize}
      lineHeight={style.lineHeight}
      fontWeight={weight ?? style.fontWeight}
      color={theme[themeColors[color]]}
    />
  );
}
