import { View, type ViewProps } from 'nitro-ui-renderer';
import { opacity, radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import { Pressable } from '@kit/components/pressable';
import { Text } from '@kit/components/text';

/** Same shape as `ChipOption`. */
export type SegmentedControlOption<T extends string> = {
  value: T;
  label: string;
};

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedControlOption<T>[];
  /** Value of the selected segment. */
  value: T;
  onChange: (value: T) => void;
  /** Dimmed, and takes no press. Default: false. */
  disabled?: boolean;
  /** Merged into the track layout. */
  layout?: ViewProps['layout'];
}

/** Height of a segment and of the selected pill. */
const segmentHeight = sizes.hitTarget; // 44
/** Inset of the segments in the track. */
const trackInset = spacing.xs;
/** Height of the track, as a `large` Button. */
const trackHeight = segmentHeight + trackInset * 2; // 52

/**
 * Single choice among a few options, as equal segments in one track.
 * The selected segment draws a raised pill behind its label.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  layout,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  return (
    <View
      layout={{ flexDirection: 'row', padding: trackInset, ...layout }}
      style={{
        background: theme.muted,
        cornerRadius: radius.control(trackHeight),
        cornerCurve: 'continuous',
        opacity: disabled ? opacity.disabled : 1,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            // The selected segment has no onPress: pressing it again does nothing.
            onPress={selected ? undefined : () => onChange(option.value)}
            disabled={disabled || selected}
            layout={{
              // flex: 1 gives every segment the same width, whatever its label.
              flex: 1,
              height: segmentHeight,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: spacing.sm,
            }}
            style={{
              background: selected ? theme.background : undefined,
              cornerRadius: radius.control(segmentHeight),
              cornerCurve: 'continuous',
            }}
          >
            <Text variant="strong" numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
