import { View, type ViewProps } from 'nitro-ui-renderer';
import { spacing } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import { Text, type TextProps } from '@kit/components/text';

/** The column. Its children are the parts and the control, in any order. */
export type FieldProps = ViewProps;

/** One line, truncated when too long. */
export type FieldLabelProps = DistributiveOmit<TextProps, 'variant'>;

/** Help text. It wraps. */
export type FieldDescriptionProps = DistributiveOmit<TextProps, 'variant'>;

/** Error message. It wraps. */
export type FieldErrorProps = DistributiveOmit<TextProps, 'variant' | 'color'>;

/** A part with no text draws nothing, so it takes no gap in the column. */
function isEmpty({ children, text }: Pick<TextProps, 'children' | 'text'>) {
  const content = Array.isArray(children) ? children.join('') : children;
  return (content === undefined || content === '') && !text;
}

/**
 * Column built from Field parts: a label, a control, a description or an error, in the order
 * the app writes them. It passes nothing to the control, and hides no part.
 */
export function Field({ layout, ...props }: FieldProps) {
  return (
    <View
      {...props}
      layout={{ flexDirection: 'column', gap: spacing.xs, ...layout }}
    />
  );
}

export function FieldLabel({ color, layout, ...props }: FieldLabelProps) {
  if (isEmpty(props)) return null;
  return (
    <Text
      numberOfLines={1}
      {...props}
      variant="secondary"
      color={color ?? 'primary'}
      layout={{ paddingHorizontal: spacing.md, ...layout }}
    />
  );
}

export function FieldDescription({ layout, ...props }: FieldDescriptionProps) {
  if (isEmpty(props)) return null;
  return (
    <Text
      {...props}
      variant="caption"
      layout={{ paddingHorizontal: spacing.md, ...layout }}
    />
  );
}

export function FieldError({ layout, ...props }: FieldErrorProps) {
  if (isEmpty(props)) return null;
  return (
    <Text
      {...props}
      variant="caption"
      color="destructive"
      layout={{ paddingHorizontal: spacing.md, ...layout }}
    />
  );
}
