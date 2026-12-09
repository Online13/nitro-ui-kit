import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppBar, AppBarBackButton } from '../components/ui/app-bar';
import { icons } from '../icons';
import type { RootScreenProps } from '../navigation';
import { useTheme } from '../theme/theme';

/** AuthorProfile screen. Placeholder: the screen is built in #145. */
export function AuthorProfileScreen({
  route,
}: RootScreenProps<'AuthorProfile'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <AppBar insetTop={insets.top}>
        <AppBarBackButton icon={icons.back} />
      </AppBar>
      <ScreenHeader
        title={route.params.name ?? route.params.authorId}
        subtitle="Placeholder, built in #145."
      />
    </View>
  );
}
