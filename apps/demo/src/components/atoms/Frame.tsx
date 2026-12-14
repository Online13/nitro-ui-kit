import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { radius, sizes, useTheme } from '../../lib/theme/theme';

export interface FrameProps {
  children: ReactNode;
  /** Height of the frame. Default: the height of the children. */
  height?: number;
}

/**
 * A bordered box as wide as its parent. It frames a component that fills the screen in an app,
 * such as an `AppBar` or an `EmptyState`.
 */
export function Frame({ children, height }: FrameProps) {
  const theme = useTheme();
  return (
    <View
      layout={{
        alignSelf: 'stretch',
        height,
        borderWidth: sizes.hairline,
        overflow: 'hidden',
      }}
      style={{
        borderColor: theme.border,
        cornerRadius: radius.md,
        cornerCurve: 'continuous',
      }}
    >
      {children}
    </View>
  );
}
