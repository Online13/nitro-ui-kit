import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { ScreenHeader } from '../components/ScreenHeader';
import { genres } from '../data/genres';
import { useRootNavigation, type TabScreenProps } from '../navigation';
import { spacing, useTheme } from '../theme/theme';
import { GenreShelfRow } from './explore/GenreShelfRow';
import { spinesOf } from './explore/spines';

/**
 * Explore tab: the eight genres of the local list, each drawn as a shelf. A genre opens Subject
 * with its label and catalog term. The screen makes no request.
 */
export function ExploreScreen(_props: TabScreenProps<'Explore'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useRootNavigation();
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <ScrollView
        layout={{ flex: 1 }}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
      >
        <ScrollViewContent
          layout={{
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.lg,
          }}
        >
          <ScreenHeader
            title="Explore"
            subtitle="Genres and themes from the catalog"
            layout={{ marginBottom: spacing.xl }}
          />
          {genres.map((genre) => (
            <GenreShelfRow
              key={genre.subject}
              label={genre.label}
              spines={spinesOf(genre.subject)}
              onPress={() =>
                navigation.push('Subject', {
                  label: genre.label,
                  subject: genre.subject,
                })
              }
            />
          ))}
        </ScrollViewContent>
      </ScrollView>
    </View>
  );
}
