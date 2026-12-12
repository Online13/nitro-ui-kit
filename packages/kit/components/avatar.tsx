import { Image, View, type ImageProps } from 'nitro-ui-renderer';
import {
  radius,
  sizes,
  useTheme,
  type TypographyVariant,
} from '@kit/theme/theme';
import { BaseText, type BaseTextProps } from '@kit/components/base-text';

export type AvatarSize = 'normal' | 'large';

export interface AvatarProps {
  /** Picture: a native image or an `ImageLoader`, as NitroUI `Image` takes. No source: the fallback shows. */
  source?: ImageProps['image'];
  /** Text on the `muted` circle when there is no source, for example initials. */
  fallback?: string;
  /** Default: 'normal'. */
  size?: AvatarSize;
}

/** Diameter and fallback text of each size. */
const sizeStyles: Record<
  AvatarSize,
  {
    diameter: number;
    token: TypographyVariant;
    weight: BaseTextProps['weight'];
  }
> = {
  normal: {
    diameter: sizes.hitTarget, // 44
    token: 'bodyStrong',
    weight: 'semibold',
  },
  large: {
    diameter: sizes.avatar, // 96
    token: 'title',
    weight: undefined,
  },
};

/**
 * Round picture of a person. Without `source`, it shows `fallback` centered on a `muted` circle.
 * NitroUI `Image` has no load events: pass `source` once the picture is loaded.
 */
export function Avatar({ source, fallback, size = 'normal' }: AvatarProps) {
  const theme = useTheme();
  const { diameter, token, weight } = sizeStyles[size];
  return (
    <View
      layout={{
        alignItems: 'center',
        justifyContent: 'center',
        width: diameter,
        height: diameter,
        overflow: 'hidden',
      }}
      style={{ background: theme.muted, cornerRadius: radius.full(diameter) }}
    >
      {source !== undefined ? (
        <Image
          image={source}
          resizeMode="cover"
          layout={{ width: diameter, height: diameter }}
        />
      ) : fallback !== undefined ? (
        <BaseText
          token={token}
          weight={weight}
          numberOfLines={1}
          iosRenderer="core-text"
        >
          {fallback}
        </BaseText>
      ) : null}
    </View>
  );
}
