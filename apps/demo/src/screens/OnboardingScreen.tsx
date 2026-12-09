import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { Logo } from '../components/Logo';
import { ScreenHeader } from '../components/ScreenHeader';
import { Button, ButtonText } from '../components/ui/button';
import type { RootScreenProps } from '../navigation';
import { setOnboardingDone } from '../storage';
import { spacing, useTheme } from '../theme/theme';

/**
 * Onboarding. Placeholder: the screen is built in #136. "Start exploring" already saves the marker
 * and replaces Onboarding with the tabs.
 */
export function OnboardingScreen({
  navigation,
}: RootScreenProps<'Onboarding'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      layout={{
        flex: 1,
        justifyContent: 'space-between',
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + spacing.lg,
      }}
      style={{ background: theme.background }}
    >
      <View layout={{ gap: spacing.xl }}>
        <View layout={{ paddingHorizontal: spacing.screen }}>
          <Logo size="small" />
        </View>
        <ScreenHeader
          title="Onboarding"
          subtitle="Placeholder, built in #136."
        />
      </View>
      <View layout={{ paddingHorizontal: spacing.screen }}>
        <Button
          size="big"
          onPress={() => {
            setOnboardingDone();
            navigation.replace('Tabs');
          }}
        >
          <ButtonText>Start exploring</ButtonText>
        </Button>
      </View>
    </View>
  );
}
