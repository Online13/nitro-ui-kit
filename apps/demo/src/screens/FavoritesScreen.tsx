import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { ScreenHeader } from '../components/ScreenHeader';
import type { TabScreenProps } from '../navigation';
import { spacing, useTheme } from '../theme/theme';

/** Favorites tab. Placeholder: the screen is built in #146. */
export function FavoritesScreen(_props: TabScreenProps<'Favorites'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      layout={{ flex: 1, paddingTop: insets.top + spacing.lg }}
      style={{ background: theme.background }}
    >
      <ScreenHeader title="Favorites" subtitle="Placeholder, built in #146." />
    </View>
  );
}
