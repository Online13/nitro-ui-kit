import { View, type ViewProps } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';
import { Text } from '../../lib/ui/text';
import { Title, type TitleSize } from '../../lib/ui/title';

export interface ScreenHeaderProps {
  /** Small line above the title, shown in capitals, for example "SHELFMARK". */
  overline?: string;
  title?: string;
  /** Secondary line under the title. */
  subtitle?: string;
  /** Title size. Default: 'large'. */
  size?: TitleSize;
  /** Merged into the header layout. It has the screen margin on both sides. */
  layout?: ViewProps['layout'];
}

/**
 * The header at the top of a screen: the overline, the title and the subtitle, each optional.
 * It does not read the safe area: the screen places it.
 */
export function ScreenHeader({
  overline,
  title,
  subtitle,
  size = 'medium',
  layout,
}: ScreenHeaderProps) {
  return (
    <View
      layout={{
        flexDirection: 'column',
        gap: spacing.xs,
        paddingHorizontal: spacing.screen,
        ...layout,
      }}
    >
      {overline !== undefined && (
        <Text variant="secondary" weight="semibold" numberOfLines={1}>
          {overline.toUpperCase()}
        </Text>
      )}
      {title !== undefined && <Title size={size}>{title}</Title>}
      {subtitle !== undefined && <Text variant="secondary">{subtitle}</Text>}
    </View>
  );
}
