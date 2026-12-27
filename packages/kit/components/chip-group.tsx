import { View, type ViewProps } from 'nitro-ui-renderer';
import { spacing } from '@kit/theme/theme';
import { Chip, type ChipSize, type ChipVariant } from '@kit/components/chip';

export type ChipOption<T extends string> = { value: T; label: string };

interface ChipGroupBaseProps<T extends string> {
  options: readonly ChipOption<T>[];
  /** `variant` of every chip. Default: the `Chip` default, 'outline'. */
  variant?: ChipVariant;
  /** `size` of every chip. Default: the `Chip` default, 'medium'. */
  size?: ChipSize;
  /** Every chip is dimmed, and takes no press. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the row. */
  layout?: ViewProps['layout'];
}

// `NoInfer`: `T` comes from the options only. Inferred from `value` too, a `null` value would
// not match `T extends string`, and `T` would fall back to `string`.
export type ChipGroupProps<T extends string> = ChipGroupBaseProps<T> &
  (
    | {
        /** Value of the selected chip. */
        value: NoInfer<T>;
        onChange: (value: NoInfer<T>) => void;
        /** Default: false. Pressing the selected chip does nothing. */
        deselectable?: false;
      }
    | {
        /** Value of the selected chip. `null`: no chip selected. */
        value: NoInfer<T> | null;
        /** Pressing the selected chip calls `onChange(null)`. */
        onChange: (value: NoInfer<T> | null) => void;
        deselectable: true;
      }
  );

/** Single-choice group of chips, in a wrapping row. With `deselectable`, the choice can be cleared. */
export function ChipGroup<T extends string>(props: ChipGroupProps<T>) {
  const { options, value, variant, size, disabled, layout } = props;

  // Called with the pressed option. `props` is not destructured, so `deselectable` narrows `onChange`.
  const onPressOption = (option: T, selected: boolean) => {
    if (props.deselectable === true) props.onChange(selected ? null : option);
    else props.onChange(option);
  };

  return (
    <View
      layout={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        ...layout,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Chip
            key={option.value}
            label={option.label}
            selected={selected}
            variant={variant}
            size={size}
            disabled={disabled}
            // Not deselectable: the selected chip has no onPress, so pressing it again does nothing.
            onPress={
              selected && props.deselectable !== true
                ? undefined
                : () => onPressOption(option.value, selected)
            }
          />
        );
      })}
    </View>
  );
}
