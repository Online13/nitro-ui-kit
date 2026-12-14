import { View } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';
import { Text } from '../../lib/ui/text';

export interface MetricLineProps {
  /** Bold, for example "1,900". */
  value: string;
  /** Regular, for example "editions". */
  label: string;
}

/** A bold number and a label on one line: "**1,900** editions". Two `Text` views: NitroUI has no inline spans. */
export function MetricLine({ value, label }: MetricLineProps) {
  return (
    <View
      layout={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
    >
      <Text
        variant="secondary"
        color="primary"
        weight="semibold"
        numberOfLines={1}
        iosRenderer="core-text"
      >
        {value}
      </Text>
      <Text
        variant="secondary"
        numberOfLines={1}
        iosRenderer="core-text"
        layout={{ flexShrink: 1 }}
      >
        {label}
      </Text>
    </View>
  );
}
