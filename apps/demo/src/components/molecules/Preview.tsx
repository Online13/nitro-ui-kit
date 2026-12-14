import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';
import { Frame } from '../atoms/Frame';
import { Result } from '../atoms/Result';

export type PreviewAlign = 'start' | 'center' | 'stretch';

const alignItems = {
  start: 'flex-start',
  center: 'center',
  stretch: 'stretch',
} as const;

export interface PreviewProps {
  /** The component. Several children are a column, `spacing.md` apart. */
  children: ReactNode;
  /** How the children sit across the frame. Default: `stretch`, they fill the width. */
  align?: PreviewAlign;
  /** No padding and no column: for a component that fills its parent, such as an `AppBar`. */
  flush?: boolean;
  /** Height of the frame. Default: the height of the children. */
  height?: number;
  /** What the last press did, under the frame. Default: nothing. */
  result?: string;
}

/**
 * The frame around a component. What is inside the frame is the component, what is outside is
 * the demo.
 */
export function Preview({
  children,
  align = 'stretch',
  flush = false,
  height,
  result,
}: PreviewProps) {
  return (
    <View layout={{ gap: spacing.sm }}>
      <Frame height={height}>
        {flush ? (
          children
        ) : (
          <View
            layout={{
              gap: spacing.md,
              padding: spacing.lg,
              alignItems: alignItems[align],
            }}
          >
            {children}
          </View>
        )}
      </Frame>
      {result !== undefined && <Result>{result}</Result>}
    </View>
  );
}
