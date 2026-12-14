import { View, type ViewProps } from 'nitro-ui-renderer';
import { sizes, useTheme } from '@kit/theme/theme';

export interface DividerProps {
  /** 'horizontal': a line across a column. 'vertical': a line across a row. Default: 'horizontal'. */
  orientation?: 'horizontal' | 'vertical';
  /** Merged into the layout of the line: margins for the space around it and for an inset. */
  layout?: ViewProps['layout'];
}

/**
 * Thin line between two blocks of content: `sizes.hairline` thick, in the `border` color.
 *
 * It stretches across its parent: the width of a column when horizontal, the height of a row when
 * vertical. The space around the line and an inset are margins of `layout`.
 */
export function Divider({ orientation = 'horizontal', layout }: DividerProps) {
  const theme = useTheme();
  return (
    <View
      layout={{
        ...(orientation === 'horizontal'
          ? { height: sizes.hairline }
          : { width: sizes.hairline }),
        alignSelf: 'stretch',
        ...layout,
      }}
      style={{ background: theme.border }}
    />
  );
}
