import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { ScreenHeader } from '../components/ScreenHeader';
import type { TabScreenProps } from '../navigation';
import { spacing, useTheme } from '../theme/theme';

/** Discover tab. Placeholder: the screen is built in #137. */
export function DiscoverScreen(_props: TabScreenProps<'Discover'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      layout={{ flex: 1, paddingTop: insets.top + spacing.lg }}
      style={{ background: theme.background }}
    >
      <ScreenHeader title="Discover" subtitle="Placeholder, built in #137." />
    </View>
  );
}
