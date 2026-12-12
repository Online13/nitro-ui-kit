import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { Text } from '../../../lib/ui/text';
import { spacing } from '../../../lib/theme/theme';

export interface FilterSectionProps {
  /** Section label, a strong line: smaller than a `SectionHeader` title. */
  label: string;
  /** Secondary line under the label. Default: none. */
  helper?: string;
  /** The control of the section. */
  children: ReactNode;
}

/** A labeled block of the Filters and sort form: the label, the optional helper text, the control. */
export function FilterSection({ label, helper, children }: FilterSectionProps) {
  return (
    <View layout={{ gap: spacing.md }}>
      <View layout={{ gap: spacing.xs }}>
        <Text variant="strong">{label}</Text>
        {helper !== undefined && <Text variant="caption">{helper}</Text>}
      </View>
      {children}
    </View>
  );
}
