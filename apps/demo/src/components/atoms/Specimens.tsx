import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';

export interface SpecimensProps {
  /** The `Specimen`s of the row. */
  children: ReactNode;
}

/** A row of `Specimen`s of the same width. Their labels are on one line, at the bottom. */
export function Specimens({ children }: SpecimensProps) {
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: spacing.sm,
      }}
    >
      {children}
    </View>
  );
}
