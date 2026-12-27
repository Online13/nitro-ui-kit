import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { Logo } from '../components/molecules/Logo';
import { Button, ButtonText } from '../lib/ui/button';
import { Text } from '../lib/ui/text';
import { Title } from '../lib/ui/title';
import { spacing, useTheme } from '../lib/theme/theme';
import { DecorativeShelf } from '../features/onboarding/components/DecorativeShelf';
import { onboardingStore } from '../services/onboarding/onboarding-store';
import { routes } from '../routes/route-names';
import type { RootScreenProps } from '../routes/types';

/**
 * Onboarding, on first launch only. Presents Shelfmark as a front end to Open Library. "Start
 * exploring" marks the onboarding as done and opens the tabs in its place, with the stack
 * transition: nothing goes back to Onboarding. The save is synchronous: the button has no pending
 * look. When the save fails, the app goes on and shows Onboarding again on the next launch.
 */
export function OnboardingScreen({
  navigation,
}: RootScreenProps<typeof routes.ONBOARDING>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <View
        layout={{
          paddingTop: insets.top + spacing.lg,
          paddingHorizontal: spacing.screen,
          gap: spacing.xl,
        }}
      >
        <Logo />
        <View layout={{ gap: spacing.md }}>
          <Title size="large">The world's open library, on your shelf</Title>
          <Text color="secondary">
            Shelfmark searches Open Library, the free and open book catalog. No
            account needed, and your favorites stay on this device.
          </Text>
        </View>
      </View>
      {/* The covers take the room left between the text and the button, and sit in its middle. A
          short screen clips them: they are decorative. */}
      <View
        layout={{
          flex: 1,
          justifyContent: 'center',
          paddingVertical: spacing.lg,
          overflow: 'hidden',
        }}
      >
        <DecorativeShelf />
      </View>
      <View
        layout={{
          paddingHorizontal: spacing.screen,
          paddingBottom: insets.bottom + spacing.sm,
          gap: spacing.md,
        }}
      >
        <Button
          size="large"
          onPress={() => {
            onboardingStore.setDone();
            replaceWithTabs(navigation);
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

/**
 * Seconds between the push of the tabs and the removal of Onboarding: longer than the push
 * transition of both platforms. The stack does not report the end of a transition.
 */
const REMOVE_ONBOARDING_DELAY = 1;

/**
 * Replaces Onboarding with the tabs, in two steps: it pushes the tabs, then removes Onboarding
 * from under them once the transition has ended.
 *
 * `navigation.replace` does both in one update. On iOS, the stack then removes its only screen
 * and adds the new one while it is on screen, and freezes on Onboarding (#177).
 */
function replaceWithTabs(
  navigation: RootScreenProps<typeof routes.ONBOARDING>['navigation'],
) {
  navigation.push(routes.TABS);
  setTimeout(() => {
    navigation.dispatch((state) => {
      const kept = state.routes.filter(
        (route) => route.name !== routes.ONBOARDING,
      );
      // Nothing above Onboarding: the user went back during the transition. Keep the stack.
      const next = kept.length === 0 ? state.routes : kept;
      return {
        type: 'RESET',
        payload: { ...state, routes: next, index: next.length - 1 },
      };
    });
  }, REMOVE_ONBOARDING_DELAY * 1000);
}
