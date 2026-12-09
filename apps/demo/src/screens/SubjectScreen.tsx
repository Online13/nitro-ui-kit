import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppBar, AppBarBackButton } from '../components/ui/app-bar';
import { icons } from '../icons';
import type { RootScreenProps } from '../navigation';
import { useTheme } from '../theme/theme';

/** Subject screen. Placeholder: the screen is built in #139. */
export function SubjectScreen({ route }: RootScreenProps<'Subject'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <AppBar insetTop={insets.top}>
        <AppBarBackButton icon={icons.back} />
      </AppBar>
      <ScreenHeader
        title={route.params.label}
        subtitle="Placeholder, built in #139."
      />
    </View>
  );
}
