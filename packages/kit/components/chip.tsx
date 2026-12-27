import { Platform } from 'nitro-ui-core';
import type { ViewProps } from 'nitro-ui-renderer';
import {
  opacity,
  radius,
  sizes,
  spacing,
  typography,
  useTheme,
} from '@kit/theme/theme';
import type { IconSource } from '@kit/theme/types';
import { Icon } from '@kit/components/icon';
import { Pressable } from '@kit/components/pressable';
import { Text } from '@kit/components/text';

export type ChipVariant = 'outline' | 'filled';
export type ChipSize = 'medium' | 'large';

export interface ChipProps {
  label: string;
  /** Default: false. */
  selected?: boolean;
  /** No `onPress`: the chip does not handle presses. */
  onPress?: () => void;
  /**
   * Set: a trailing close icon shows, in its own press area, and pressing it calls `onRemove`.
   * The chip can have both `onPress` and `onRemove`. Default: none.
   */
  onRemove?: () => void;
  /** Default: the `xmark` SF Symbol on iOS. On Android, no `removeIcon` shows no close icon. */
  removeIcon?: IconSource;
  /**
   * Look when not selected. 'outline': no background. 'filled': `surface` background.
   * The selected look is the same for both. Default: 'outline'.
   */
  variant?: ChipVariant;
  /** 'medium': 40 pt high. 'large': 48 pt high. Default: 'medium'. */
  size?: ChipSize;
  /** Dimmed, and takes no press, on the label and on the close icon. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the chip. */
  layout?: ViewProps['layout'];
}

/** Vertical padding of each size. The chip height is the label line, this padding and the border. */
const paddingVertical: Record<ChipSize, number> = {
  medium: spacing.sm, // 40 pt high
  large: spacing.md, // 48 pt high
};

/** Close icon size: the `Button` `small` icon. */
const removeIconSize = sizes.icon - spacing.sm; // 16

let warnedMissingIcon = false;

/** The kit ships no image, so only iOS has a default close icon: an SF Symbol. */
const defaultRemoveIcon = Platform.select<IconSource | undefined, undefined>({
  ios: { sfSymbol: 'xmark' },
  android: undefined,
});

/** Compact tag, filter or selectable option. */
export function Chip({
  label,
  selected = false,
  onPress,
  onRemove,
  removeIcon,
  variant = 'outline',
  size = 'medium',
  disabled = false,
  layout,
}: ChipProps) {
  const theme = useTheme();
  const height =
    typography.bodyStrong.lineHeight +
    2 * paddingVertical[size] +
    2 * sizes.hairline;
  // Height inside the border: the close press area is a square of this size.
  const innerHeight = height - 2 * sizes.hairline;

  // No `onRemove`, or Android without `removeIcon`: no close icon.
  const icon =
    onRemove === undefined ? undefined : (removeIcon ?? defaultRemoveIcon);
  if (
    onRemove !== undefined &&
    icon === undefined &&
    __DEV__ &&
    !warnedMissingIcon
  ) {
    // Android without `removeIcon`: no close icon, so no remove action. Warn once in development builds.
    warnedMissingIcon = true;
    console.warn(
      'Chip needs a `removeIcon` on Android: the kit ships no close image, so `onRemove` has no icon to press.',
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || onPress === undefined}
      layout={{
        ...(icon !== undefined
          ? {
              flexDirection: 'row',
              alignItems: 'center',
              // The close press area gives the height and the trailing space.
              paddingLeft: spacing.lg,
              borderWidth: sizes.hairline,
            }
          : {
              paddingHorizontal: spacing.lg,
              paddingVertical: paddingVertical[size],
              borderWidth: sizes.hairline,
            }),
        ...layout,
      }}
      style={{
        background: selected
          ? theme.text
          : variant === 'filled'
            ? theme.surface
            : undefined,
        borderColor: selected ? theme.text : theme.border,
        cornerRadius: radius.control(height),
        cornerCurve: 'continuous',
        opacity: disabled ? opacity.disabled : 1,
      }}
    >
      <Text variant="strong" color={selected ? 'inverse' : 'primary'}>
        {label}
      </Text>
      {icon !== undefined && (
        <Pressable
          onPress={onRemove}
          disabled={disabled}
          layout={{
            width: innerHeight,
            height: innerHeight,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon
            source={icon}
            size={removeIconSize}
            // The `inverse` text color on a selected chip.
            color={selected ? theme.background : theme.text}
          />
        </Pressable>
      )}
    </Pressable>
  );
}
