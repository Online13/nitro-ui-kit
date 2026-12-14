import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';
import { Text } from '../../lib/ui/text';

export interface ControlProps {
  /** The prop the control sets, or what the case shows. */
  label: string;
  /** A control of a `Playground`, or a `Preview`. */
  children: ReactNode;
}

/** A caption, and under it a control of a `Playground` or one case of a `Section`. */
export function Control({ label, children }: ControlProps) {
  return (
    <View layout={{ gap: spacing.sm }}>
      <Text variant="caption">{label}</Text>
      {children}
    </View>
  );
}
