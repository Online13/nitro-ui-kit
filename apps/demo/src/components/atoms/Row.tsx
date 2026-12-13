import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';

export interface RowProps {
  children: ReactNode;
}

/** A row of components that wraps, `spacing.md` apart. */
export function Row({ children }: RowProps) {
  return (
    <View
      layout={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: spacing.md,
      }}
    >
      {children}
    </View>
  );
}
