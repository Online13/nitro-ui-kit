import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppBar, AppBarBackButton } from '../components/ui/app-bar';
import { icons } from '../icons';
import type { RootScreenProps } from '../navigation';
import { useTheme } from '../theme/theme';

/** Filters screen. Placeholder: the screen is built in #141. */
export function FiltersScreen({ route }: RootScreenProps<'Filters'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <AppBar insetTop={insets.top}>
        <AppBarBackButton icon={icons.back} />
      </AppBar>
      <ScreenHeader
        title={'Filters and sort'}
        subtitle="Placeholder, built in #141."
      />
    </View>
  );
}
