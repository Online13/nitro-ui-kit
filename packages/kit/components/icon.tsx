import { useMemo } from 'react';
import { Image, type ColorValue, type ViewProps } from 'nitro-ui-renderer';
import { ImageFactory } from 'nitro-ui-renderer/hybrids';
import { sizes, useTheme } from '@kit/theme/theme';
import type { IconSource } from '@kit/theme/types';

export interface IconProps {
  source: IconSource;
  /** Width and height. Default: `sizes.icon`. */
  size?: number;
  /** Tint of every visible pixel. Default: theme `text`. */
  color?: ColorValue;
  /** Merged into the layout of the image. */
  layout?: ViewProps['layout'];
}

/** Icon from an image, or an SF Symbol on iOS. */
export function Icon({ source, size = sizes.icon, color, layout }: IconProps) {
  const theme = useTheme();
  // Memoized on the symbol name, so an inline `{ sfSymbol }` object does not reload the symbol.
  const key = 'sfSymbol' in source ? source.sfSymbol : source;
  const image = useMemo(
    () =>
      'sfSymbol' in source
        ? ImageFactory.loadFromSymbol(source.sfSymbol)
        : source,
    [key],
  );
  return (
    <Image
      image={image}
      resizeMode="contain"
      layout={{ width: size, height: size, ...layout }}
      style={{ tintColor: color ?? theme.text }}
    />
  );
}
