import { Image, View } from 'nitro-ui-renderer';
import logo from '../../assets/logo.svg';
import { sizes, spacing } from '../../lib/theme/theme';
import { Text } from '../../lib/ui/text';

/**
 * The logo mark, a bundled image, beside the app name in a semibold `Text` (Onboarding brand
 * row).
 */
export function Logo() {
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
      }}
    >
      <Image
        image={logo}
        resizeMode="contain"
        layout={{ width: sizes.logo, height: sizes.logo }}
      />
      <Text variant="strong" weight="semibold" numberOfLines={1}>
        Shelfmark
      </Text>
    </View>
  );
}
