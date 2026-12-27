import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';
import { Text } from '../../lib/ui/text';

export interface SpecimenProps {
  /** The state the component is in, in a few words: `disabled`, `size="large"`. */
  label: string;
  /** The component, in that state. */
  children: ReactNode;
}

/** One fixed state of a component: the component, and a short label under it. Goes in a `Specimens` row. */
export function Specimen({ label, children }: SpecimenProps) {
  return (
    <View layout={{ flex: 1, alignItems: 'center', gap: spacing.xs }}>
      {children}
      <Text variant="caption" textAlign="center">
        {label}
      </Text>
    </View>
  );
}
