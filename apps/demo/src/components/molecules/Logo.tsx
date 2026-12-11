import { Image, View } from 'nitro-ui-renderer';
import logo from '../../assets/logo.svg';
import { sizes, spacing } from '../../lib/theme/theme';
import { Text } from '../../lib/ui/text';
import { Title } from '../../lib/ui/title';

export interface LogoProps {
  /**
   * `large`: the 112 pt mark above "Shelfmark" in a large `Title`, centered (Splash).
   * `small`: the 28 pt mark beside "Shelfmark" in a semibold `Text` (Onboarding brand row).
   */
  size: 'large' | 'small';
}

/** The logo mark, a bundled image, and the app name. */
export function Logo({ size }: LogoProps) {
  if (size === 'small') {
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
          layout={{ width: sizes.logoSmall, height: sizes.logoSmall }}
        />
        <Text variant="strong" weight="semibold" numberOfLines={1}>
          Shelfmark
        </Text>
      </View>
    );
  }
  return (
    <View
      layout={{
        flexDirection: 'column',
        alignItems: 'center',
        gap: spacing.lg,
      }}
    >
      <Image
        image={logo}
        resizeMode="contain"
        layout={{ width: sizes.logoLarge, height: sizes.logoLarge }}
      />
      <Title size="large" numberOfLines={1}>
        Shelfmark
      </Title>
    </View>
  );
}
