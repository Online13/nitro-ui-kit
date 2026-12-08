import { View } from 'nitro-ui-renderer';
import { spacing } from '@kit/theme/theme';
import { Chip } from '@kit/components/chip';

export type ChipOption<T extends string> = { value: T; label: string };

export interface ChipGroupProps<T extends string> {
  options: readonly ChipOption<T>[];
  /** Value of the selected chip. */
  value: T;
  onChange: (value: T) => void;
}

/** Single-choice group of chips, in a wrapping row. */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
}: ChipGroupProps<T>) {
  return (
    <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Chip
            key={option.value}
            label={option.label}
            selected={selected}
            // The selected chip has no onPress: pressing it again does nothing.
            onPress={selected ? undefined : () => onChange(option.value)}
          />
        );
      })}
    </View>
  );
}
