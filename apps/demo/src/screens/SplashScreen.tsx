import { useEffect } from 'react';
import { View } from 'nitro-ui-renderer';
import { Logo } from '../components/Logo';
import type { RootScreenProps } from '../navigation';
import { readStartupState } from '../storage';
import { useTheme } from '../theme/theme';

/**
 * Splash. Placeholder: the screen is built in #135. It already reads the local data and replaces
 * itself with Onboarding or the tabs, so the app can be used meanwhile.
 */
export function SplashScreen({ navigation }: RootScreenProps<'Splash'>) {
  const theme = useTheme();
  useEffect(() => {
    const { onboardingDone } = readStartupState();
    navigation.replace(onboardingDone ? 'Tabs' : 'Onboarding');
  }, [navigation]);
  return (
    <View
      layout={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      style={{ background: theme.background }}
    >
      <Logo size="large" />
    </View>
  );
}
