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
import type { RootNavigation } from '../routes/types';
import { useBenchEntry } from '../pressable-bench/useBenchEntry';

/** Home: every component of the kit, in the sections of the docs sidebar. A row opens its screen. */
export function HomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useRootNavigation();
  // Hidden: holding the title opens the Pressable bench (apps/demo/scripts/pressable-bench/README.md).
  const benchEntry = useBenchEntry();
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
          <View
            ref={benchEntry.ref}
            gestureRecognizers={benchEntry.gestureRecognizers}
            layout={{ gap: spacing.xs }}
          >
            <Title size="large">nitro-ui-kit</Title>
            <Text variant="secondary">
              One screen per component, with its variants and states.
            </Text>
          </View>
          <CatalogList
            sections={catalog}
            // `push` checks a union of routes against one argument list per route, and TypeScript
            // gives up past 25 routes. No route takes params: the list of any route fits.
            onOpen={(route) =>
              navigation.push(
                ...([route] as Parameters<RootNavigation['push']>),
              )
            }
          />
        </ScrollViewContent>
      </ScrollView>
    </View>
  );
}
