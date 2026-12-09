import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { ScreenHeader } from '../components/ScreenHeader';
import type { TabScreenProps } from '../navigation';
import { spacing, useTheme } from '../theme/theme';

/** Explore tab. Placeholder: the screen is built in #138. */
export function ExploreScreen(_props: TabScreenProps<'Explore'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      layout={{ flex: 1, paddingTop: insets.top + spacing.lg }}
      style={{ background: theme.background }}
    >
      <ScreenHeader title="Explore" subtitle="Placeholder, built in #138." />
    </View>
  );
}
