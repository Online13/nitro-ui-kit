import { useEffect } from 'react';
import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { Logo } from '../components/molecules/Logo';
import { Text } from '../lib/ui/text';
import { spacing, useTheme } from '../lib/theme/theme';
import type { RootScreenProps } from '../routes/types';
import { onboardingStorage } from '../features/onboarding/services/onboarding-storage';
import { favoritesStore } from '../services/favorites/favorites-store';
import { routes } from '../routes/routes';

/**
 * Splash: the logo and the Open Library attribution while the app reads its local data, the
 * onboarding marker and the favorites. Then it replaces itself with Onboarding (marker absent, or
 * storage failed) or the tabs (marker present). No minimum display time: storage reads
 * synchronously, so Splash may show for only a moment.
 */
export function SplashScreen({
  navigation,
}: RootScreenProps<typeof routes.SPLASH>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    favoritesStore.load();
    navigation.replace(
      onboardingStorage.isDone() ? routes.TABS : routes.ONBOARDING,
    );
  }, [navigation]);
  return (
    <View
      layout={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      style={{ background: theme.background }}
    >
      <Logo size="large" />
      {/* Absolute, so the logo stays centered on the whole screen. */}
      <View
        layout={{
          position: 'absolute',
          left: spacing.screen,
          right: spacing.screen,
          bottom: insets.bottom + spacing.md,
          alignItems: 'center',
        }}
      >
        <Text variant="caption" textAlign="center">
          Book data from Open Library
        </Text>
      </View>
    </View>
  );
}
