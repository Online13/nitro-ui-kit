import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { Logo } from '../components/Logo';
import { Button, ButtonText } from '../components/ui/button';
import { Text } from '../components/ui/text';
import { Title } from '../components/ui/title';
import type { RootScreenProps } from '../navigation';
import { setOnboardingDone } from '../storage';
import { spacing, useTheme } from '../theme/theme';
import { DecorativeShelf } from './onboarding/DecorativeShelf';

/**
 * Onboarding, on first launch only. Presents Shelfmark as a front end to Open Library. "Start
 * exploring" saves the onboarding as done, then replaces Onboarding with the tabs. The save is
 * synchronous: the button has no pending look. When the save fails, the app goes on and shows
 * Onboarding again on the next launch.
 */
export function OnboardingScreen({
  navigation,
}: RootScreenProps<'Onboarding'>) {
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
            setOnboardingDone();
            navigation.replace('Tabs');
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
