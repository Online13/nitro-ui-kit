import type { TypographyVariant } from '../../theme/theme';
import type { DistributiveOmit } from '../../theme/types';
import { BaseText, type BaseTextProps } from './base-text';

export type TitleSize = 'large' | 'medium' | 'small';

export type TitleProps = DistributiveOmit<BaseTextProps, 'token'> & {
  /** Default: 'small'. */
  size?: TitleSize;
};

const tokens: Record<TitleSize, TypographyVariant> = {
  large: 'largeTitle',
  medium: 'title',
  small: 'heading',
};

/** Headings. */
export function Title({ size = 'small', ...props }: TitleProps) {
  return <BaseText {...props} token={tokens[size]} />;
}
