import type { ColorValue, ViewProps } from 'nitro-ui-renderer';
import { opacity, radius, sizes, spacing } from '@kit/theme/theme';
import type { IconSource } from '@kit/theme/types';
import { Icon } from '@kit/components/icon';
import { Pressable, type PressableProps } from '@kit/components/pressable';

export type IconButtonSize = 'small' | 'medium' | 'large';

export interface IconButtonProps extends Pick<
  PressableProps,
  'pressScale' | 'pressOpacity'
> {
  icon: IconSource;
  onPress: () => void;
  /** Icon color. Default: the `Icon` default, theme `text`. */
  color?: ColorValue;
  /** Round background. Default: none. */
  background?: ColorValue;
  /**
   * Square and icon size, the same values as `Button`: `small` 32 pt square with a 16 pt icon,
   * `medium` 44 pt with 24 pt, `large` 52 pt with 24 pt. The square is also the press area.
   * Default: 'medium'.
   */
  size?: IconButtonSize;
  /** Opacity `opacity.disabled`, and no press handling. Default: false. */
  disabled?: boolean;
  /** Merged into the button layout, for example to place it with `position: 'absolute'`. */
  layout?: ViewProps['layout'];
}

/** Side of the square and icon size of each size. */
const sizeStyles: Record<IconButtonSize, { square: number; icon: number }> = {
  small: {
    square: sizes.hitTarget - spacing.md, // 32
    icon: sizes.icon - spacing.sm, // 16
  },
  medium: {
    square: sizes.hitTarget, // 44
    icon: sizes.icon, // 24
  },
  large: {
    square: sizes.hitTarget + spacing.sm, // 52
    icon: sizes.icon, // 24
  },
};

/** Tappable icon in a square, `sizes.hitTarget` by default. */
export function IconButton({
  icon,
  onPress,
  color,
  background,
  size = 'medium',
  disabled = false,
  pressScale,
  pressOpacity,
  layout,
}: IconButtonProps) {
  const { square, icon: iconSize } = sizeStyles[size];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      pressScale={pressScale}
      pressOpacity={pressOpacity}
      layout={{
        width: square,
        height: square,
        alignItems: 'center',
        justifyContent: 'center',
        ...layout,
      }}
      style={{
        background,
        cornerRadius:
          background === undefined ? undefined : radius.full(square),
        opacity: disabled ? opacity.disabled : 1,
      }}
    >
      <Icon source={icon} size={iconSize} color={color} />
    </Pressable>
  );
}
