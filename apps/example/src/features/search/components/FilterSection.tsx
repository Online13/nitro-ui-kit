import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { Text } from '../../../lib/ui/text';
import { spacing } from '../../../lib/theme/theme';

export interface FilterSectionProps {
  /** Section label, a strong line: smaller than a `SectionHeader` title. */
  label: string;
  /** The chosen value, in secondary text at the end of the label line. Default: none. */
  value?: string;
  /** Secondary line under the label. Default: none. */
  helper?: string;
  /** The control of the section. */
  children: ReactNode;
}

/** A labeled block of the filters sheet: the label and its value, the optional helper, the control. */
export function FilterSection({
  label,
  value,
  helper,
  children,
}: FilterSectionProps) {
  return (
    <View layout={{ gap: spacing.md }}>
      <View layout={{ gap: spacing.xs }}>
        <View
          layout={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: spacing.md,
          }}
        >
          <Text variant="strong" layout={{ flexShrink: 1 }}>
            {label}
          </Text>
          {value !== undefined && (
            <Text variant="secondary" numberOfLines={1}>
              {value}
            </Text>
          )}
        </View>
        {helper !== undefined && <Text variant="caption">{helper}</Text>}
      </View>
      {children}
    </View>
  );
}
