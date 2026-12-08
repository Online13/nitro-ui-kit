import type { TypographyVariant } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import {
  BaseText,
  type BaseTextProps,
  type TextColor,
} from '@kit/components/base-text';

export type TextVariant = 'body' | 'strong' | 'secondary' | 'caption';

export type TextProps = DistributiveOmit<BaseTextProps, 'token'> & {
  /** Default: 'body'. */
  variant?: TextVariant;
};

const tokens: Record<TextVariant, TypographyVariant> = {
  body: 'body',
  strong: 'bodyStrong',
  secondary: 'secondary',
  caption: 'caption',
};

const defaultColors: Record<TextVariant, TextColor> = {
  body: 'primary',
  strong: 'primary',
  secondary: 'secondary',
  caption: 'secondary',
};

/** Body text. */
export function Text({ variant = 'body', color, ...props }: TextProps) {
  return (
    <BaseText
      {...props}
      token={tokens[variant]}
      color={color ?? defaultColors[variant]}
    />
  );
}
