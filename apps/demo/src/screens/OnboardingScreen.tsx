import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { Logo } from '../components/molecules/Logo';
import { Button, ButtonText } from '../lib/ui/button';
import { Text } from '../lib/ui/text';
import { Title } from '../lib/ui/title';
import { spacing, useTheme } from '../lib/theme/theme';
import { DecorativeShelf } from '../features/onboarding/components/DecorativeShelf';
import type { RootScreenProps } from '../routes/types';
import { onboardingStorage } from '../features/onboarding/services/onboarding-storage';
import { routes } from '../routes/routes';

/**
 * Onboarding, on first launch only. Presents Shelfmark as a front end to Open Library. "Start
 * exploring" saves the onboarding as done, then replaces Onboarding with the tabs. The save is
 * synchronous: the button has no pending look. When the save fails, the app goes on and shows
 * Onboarding again on the next launch.
 */
export function OnboardingScreen({
  navigation,
}: RootScreenProps<typeof routes.ONBOARDING>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      {/* Scrolls only on a short screen, so the button stays visible. */}
      <ScrollView
        layout={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
      >
        <ScrollViewContent
          layout={{
            paddingTop: insets.top + spacing.lg,
            paddingBottom: spacing.xl,
            gap: spacing.xl,
          }}
        >
          <View layout={{ paddingHorizontal: spacing.screen }}>
            <Logo size="small" />
          </View>
          <DecorativeShelf />
          <View layout={{ paddingHorizontal: spacing.screen, gap: spacing.md }}>
            <Title size="large">Find your next read in an open library</Title>
            <Text color="secondary">
              Shelfmark searches Open Library, the free and open book catalog.
              No account needed, and your favorites stay on this device.
            </Text>
          </View>
        </ScrollViewContent>
      </ScrollView>
      <View
        layout={{
          paddingHorizontal: spacing.screen,
          paddingBottom: insets.bottom + spacing.sm,
          gap: spacing.md,
        }}
      >
        <Button
          size="big"
          onPress={() => {
            onboardingStorage.setDone();
            navigation.replace(routes.TABS);
          }}
        >
          <ButtonText>Start exploring</ButtonText>
        </Button>
        <Text variant="caption" textAlign="center">
          Book data from Open Library · openlibrary.org
        </Text>
      </View>
    </View>
  );
}
