import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { ScreenHeader } from '../components/ScreenHeader';
import type { TabScreenProps } from '../navigation';
import { spacing, useTheme } from '../theme/theme';

/** Search tab. Placeholder: the screen is built in #140. */
export function SearchScreen(_props: TabScreenProps<'Search'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      layout={{ flex: 1, paddingTop: insets.top + spacing.lg }}
      style={{ background: theme.background }}
    >
      <ScreenHeader title="Search" subtitle="Placeholder, built in #140." />
    </View>
  );
}
