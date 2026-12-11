import { View, type ViewProps } from 'nitro-ui-renderer';
import { radius, sizes, useTheme } from '../../lib/theme/theme';

export interface ShelfProps {
  /** `normal` 8 pt under covers, `thin` 6 pt under a row of spines. Default: 'normal'. */
  thickness?: 'normal' | 'thin';
  /** Merged into the bar layout. The bar stretches to its parent's width by default. */
  layout?: ViewProps['layout'];
}

/** The gray shelf bar under covers, with round ends. */
export function Shelf({ thickness = 'normal', layout }: ShelfProps) {
  const theme = useTheme();
  const height = thickness === 'thin' ? sizes.shelfThin : sizes.shelf;
  return (
    <View
      layout={{ height, alignSelf: 'stretch', ...layout }}
      style={{ background: theme.shelf, cornerRadius: radius.full(height) }}
    />
  );
}
