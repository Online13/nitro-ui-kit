import { View, type ColorValue, type ViewProps } from 'nitro-ui-renderer';
import { opacity, radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import { Pressable } from '@kit/components/pressable';

export interface CheckboxProps {
  checked: boolean;
  /** Called with the other value on a press. Not set: the Checkbox only shows `checked` and takes no press. */
  onChange?: (checked: boolean) => void;
  /** Draws the border in `destructive`, for a required box left unchecked. Default: false. */
  invalid?: boolean;
  /** Dimmed, and takes no press. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the control. */
  layout?: ViewProps['layout'];
}

/** Width of the check mark strokes. */
const markStroke = spacing.xxs; // 2
/** Long stroke of the check mark, before the rotation. */
const markLong = spacing.md; // 12
/** Short stroke of the check mark, half the long one. */
const markShort = spacing.md / 2; // 6

/**
 * Box to check, for a yes or no choice or several choices in a list. The box alone: the label
 * comes from the row around it.
 *
 * Without `onChange`, it takes no press, so a `Pressable` around it, such as an `Item` with
 * `onPress`, takes the press.
 */
export function Checkbox({
  checked,
  onChange,
  invalid = false,
  disabled = false,
  layout,
}: CheckboxProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onChange === undefined ? undefined : () => onChange(!checked)}
      disabled={disabled || onChange === undefined}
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
          borderWidth: checked ? 0 : spacing.xxs,
        }}
        style={{
          background: checked ? theme.primary : undefined,
          borderColor: invalid ? theme.destructive : theme.border,
          cornerRadius: radius.xs,
          cornerCurve: 'continuous',
        }}
      >
        {checked && <CheckMark color={theme.onPrimary} />}
      </View>
    </Pressable>
  );
}

/**
 * The check mark, drawn with views: the bottom and right strokes of a box twice as high as wide,
 * an L rotated 45 degrees clockwise around its center. The kit ships no image, and an SF Symbol
 * would leave Android without a mark.
 */
function CheckMark({ color }: { color: ColorValue }) {
  return (
    <View
      layout={{
        width: markShort,
        height: markLong,
        // The rotated L sits low in its box: half this margin moves it up to the center.
        marginBottom: spacing.xxs,
      }}
      style={{ rotate: 45 }}
    >
      <View
        layout={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: markStroke,
        }}
        style={{ background: color }}
      />
      <View
        layout={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          width: markStroke,
        }}
        style={{ background: color }}
      />
    </View>
  );
}
