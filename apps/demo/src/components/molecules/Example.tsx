import type { ReactNode } from 'react';
import { View, type ViewProps } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';
import { Text } from '../../lib/ui/text';

export interface ExampleProps {
  /** What the example shows: the props as they are written, for example `variant="ghost"`. */
  caption: string;
  /** What the last press did, shown under the example. Default: nothing. */
  result?: string;
  /** The component, in each state the caption names. */
  children: ReactNode;
  /** Merged into the layout of the column that holds the children. */
  layout?: ViewProps['layout'];
}

/**
 * One example of a component: its caption, the component, and what the last press did. The
 * children are a column, aligned to the start: pass `alignItems: 'stretch'` in `layout` for a
 * component that fills the width.
 */
export function Example({ caption, result, children, layout }: ExampleProps) {
  return (
    <View layout={{ gap: spacing.sm }}>
      <Text variant="caption">{caption}</Text>
      <View layout={{ gap: spacing.md, alignItems: 'flex-start', ...layout }}>
        {children}
      </View>
      {result !== undefined && (
        <Text variant="caption" color="accent">
          {result}
        </Text>
      )}
    </View>
  );
}
