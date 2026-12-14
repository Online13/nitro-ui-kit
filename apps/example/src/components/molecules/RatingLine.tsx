import { View } from 'nitro-ui-renderer';
import { formatRating, ratingsCountLabel } from '../../utils/format';
import { icons } from '../../assets/icons';
import { sizes, spacing, useTheme } from '../../lib/theme/theme';
import { Icon } from '../../lib/ui/icon';
import { Text } from '../../lib/ui/text';

export interface RatingLineProps {
  /** Ignored without a `count` above 0. */
  average?: number;
  /** 0 or missing: "No ratings yet". */
  count?: number;
}

/** The star, the bold average and "· N ratings", or "No ratings yet". */
export function RatingLine({ average, count }: RatingLineProps) {
  const theme = useTheme();
  if (average === undefined || count === undefined || count <= 0) {
    return (
      <Text variant="secondary" numberOfLines={1}>
        No ratings yet
      </Text>
    );
  }
  return (
    <View
      layout={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}
    >
      <Icon source={icons.star} size={sizes.iconInline} color={theme.text} />
      <Text
        variant="secondary"
        color="primary"
        weight="semibold"
        numberOfLines={1}
        iosRenderer="core-text"
      >
        {formatRating(average)}
      </Text>
      <Text
        variant="secondary"
        numberOfLines={1}
        iosRenderer="core-text"
        layout={{ flexShrink: 1 }}
      >
        {`· ${ratingsCountLabel(count)}`}
      </Text>
    </View>
  );
}
