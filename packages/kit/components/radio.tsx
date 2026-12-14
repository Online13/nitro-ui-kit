import { View, type ViewProps } from 'nitro-ui-renderer';
import { opacity, radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import { Pressable } from '@kit/components/pressable';

export interface RadioProps {
  selected: boolean;
  /** Called on a press, when not selected. Not set: the Radio only shows `selected` and takes no press. */
  onPress?: () => void;
  /** Dimmed, and takes no press. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the control. */
  layout?: ViewProps['layout'];
}

/** Diameter of the dot of a selected Radio. */
const dotSize = spacing.md; // 12

/**
 * One option of a single choice. The circle alone: the label comes from the row around it. The
 * Radio does not know the value of the group: the app compares.
 *
 * Without `onPress`, it takes no press, so a `Pressable` around it, such as an `Item` with
 * `onPress`, takes the press.
 */
export function Radio({
  selected,
  onPress,
  disabled = false,
  layout,
}: RadioProps) {
  const theme = useTheme();
  return (
    <Pressable
      // The selected Radio has no onPress: pressing it again does nothing.
      onPress={selected ? undefined : onPress}
      disabled={disabled || selected || onPress === undefined}
      layout={{
        width: sizes.hitTarget,
        height: sizes.hitTarget,
        alignItems: 'center',
        justifyContent: 'center',
        ...layout,
      }}
      style={{ opacity: disabled ? opacity.disabled : 1 }}
    >
      <View
        layout={{
          width: sizes.icon,
          height: sizes.icon,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: spacing.xxs,
        }}
        style={{
          borderColor: selected ? theme.primary : theme.border,
          cornerRadius: radius.full(sizes.icon),
        }}
      >
        {selected && (
          <View
            layout={{ width: dotSize, height: dotSize }}
            style={{
              background: theme.primary,
              cornerRadius: radius.full(dotSize),
            }}
          />
        )}
      </View>
    </Pressable>
  );
}
