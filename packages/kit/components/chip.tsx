import { radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import { Pressable } from '@kit/components/pressable';
import { Text } from '@kit/components/text';

export interface ChipProps {
  label: string;
  /** Default: false. */
  selected?: boolean;
  /** No `onPress`: the chip does not handle presses. */
  onPress?: () => void;
}

/** Compact tag, filter or selectable option. */
export function Chip({ label, selected = false, onPress }: ChipProps) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={onPress === undefined}
      layout={{
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderWidth: sizes.hairline,
      }}
      style={{
        background: selected ? theme.text : undefined,
        borderColor: selected ? theme.text : theme.border,
        cornerRadius: radius.sm,
        cornerCurve: 'continuous',
      }}
    >
      <Text variant="strong" color={selected ? 'inverse' : 'primary'}>
        {label}
      </Text>
    </Pressable>
  );
}
