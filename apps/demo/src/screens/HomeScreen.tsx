import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { Text } from '../lib/ui/text';
import { Title } from '../lib/ui/title';
import { spacing, useTheme } from '../lib/theme/theme';
import { CatalogList } from '../features/catalog/components/CatalogList';
import { catalog } from '../features/catalog/utils/catalog';
import { useRootNavigation } from '../routes/hooks/useRootNavigation';

/** Home: every component of the kit, in the sections of the docs sidebar. A row opens its screen. */
export function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useRootNavigation();
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
        <ScrollViewContent
          layout={{
            gap: spacing.xl,
            paddingHorizontal: spacing.screen,
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.xxl,
          }}
        >
          <View layout={{ gap: spacing.xs }}>
            <Title size="large">nitro-ui-kit</Title>
            <Text variant="secondary">
              One screen per component, with its variants and states.
            </Text>
          </View>
          <CatalogList
            sections={catalog}
            onOpen={(route) => navigation.push(route)}
          />
        </ScrollViewContent>
      </ScrollView>
    </View>
  );
}
