import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppBar, AppBarBackButton } from '../components/ui/app-bar';
import { icons } from '../icons';
import type { RootScreenProps } from '../navigation';
import { useTheme } from '../theme/theme';

/** BookDetails screen. Placeholder: the screen is built in #144. */
export function BookDetailsScreen({ route }: RootScreenProps<'BookDetails'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <AppBar insetTop={insets.top}>
        <AppBarBackButton icon={icons.back} />
      </AppBar>
      <ScreenHeader
        title={route.params.snapshot.title}
        subtitle="Placeholder, built in #144."
      />
    </View>
  );
}
