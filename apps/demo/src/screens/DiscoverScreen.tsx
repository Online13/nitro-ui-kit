import type { ReactNode } from 'react';
import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { BookRow } from '../components/BookRow';
import { BookRowSkeleton } from '../components/BookRowSkeleton';
import { NetworkError } from '../components/NetworkError';
import { ScreenHeader } from '../components/ScreenHeader';
import { Icon } from '../components/ui/icon';
import { Input } from '../components/ui/input';
import { useRequest, type RequestState } from '../data/hooks';
import { toSnapshot } from '../data/normalize';
import { getRanking, type RankingKind } from '../data/openLibrary';
import type { BookSummary, Page } from '../data/types';
import { icons } from '../icons';
import { useRootNavigation, type TabScreenProps } from '../navigation';
import { requestSearchFocus } from '../state/search';
import { spacing, useTheme } from '../theme/theme';
import { BookCarousel, BookCarouselSkeleton } from './discover/BookCarousel';
import { RankingHeader } from './discover/RankingHeader';
import { SectionMessage } from './discover/SectionMessage';

/** Books shown in the "Most published" carousel. */
const MOST_PUBLISHED_LIMIT = 6;
/** Books shown in the "Top rated" rows. */
const TOP_RATED_LIMIT = 3;

/** First page of a ranking, as its own request: each section loads, fails and retries alone. */
function useRanking(
  kind: RankingKind,
  limit: number,
): RequestState<Page<BookSummary>> {
  return useRequest(`ranking:${kind}:1:${limit}`, () =>
    getRanking(kind, 1, limit),
  );
}

interface RankingSectionProps {
  title: string;
  description: string;
  kind: RankingKind;
  ranking: RequestState<Page<BookSummary>>;
  /** Drawn while the ranking loads. */
  skeleton: ReactNode;
  /** Draws the books, when there is at least one. */
  renderBooks: (books: BookSummary[]) => ReactNode;
  /** Space between the header and the books. Default: `spacing.lg`. */
  gap?: number;
}

/**
 * One ranking: its header with "See all", then the books, a loading placeholder, or a message
 * with "Try again" when the request failed.
 */
function RankingSection({
  title,
  description,
  kind,
  ranking,
  skeleton,
  renderBooks,
  gap = spacing.lg,
}: RankingSectionProps) {
  const navigation = useRootNavigation();
  const books = ranking.data?.items ?? [];
  let content: ReactNode;
  if (ranking.status === 'error') {
    content = (
      <SectionMessage
        message={
          ranking.error?.isUnreachable
            ? "Open Library can't be reached right now."
            : "These books couldn't be loaded."
        }
        onRetry={ranking.retry}
      />
    );
  } else if (ranking.status !== 'success') {
    content = skeleton;
  } else if (books.length === 0) {
    content = <SectionMessage message="No books to show here yet." />;
  } else {
    content = renderBooks(books);
  }
  return (
    <View layout={{ flexDirection: 'column', gap, marginTop: spacing.xxl }}>
      <RankingHeader
        title={title}
        description={description}
        onSeeAll={() => navigation.push('List', { kind })}
      />
      {content}
    </View>
  );
}

/**
 * Discover tab: the search field and two short rankings of the catalog, Most published and Top
 * rated. When both rankings fail because Open Library cannot be reached, the screen shows the
 * Network error state under the overline.
 */
export function DiscoverScreen({ navigation }: TabScreenProps<'Discover'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const rootNavigation = useRootNavigation();
  const mostPublished = useRanking('editions', MOST_PUBLISHED_LIMIT);
  const topRated = useRanking('rating', TOP_RATED_LIMIT);

  const openBook = (book: BookSummary) =>
    rootNavigation.push('BookDetails', {
      workId: book.workId,
      snapshot: toSnapshot(book),
    });

  const openSearch = () => {
    requestSearchFocus();
    navigation.jumpTo('Search');
  };

  const unreachable =
    mostPublished.status === 'error' &&
    mostPublished.error?.isUnreachable === true &&
    topRated.status === 'error' &&
    topRated.error?.isUnreachable === true;

  if (unreachable) {
    return (
      <View
        layout={{
          flex: 1,
          flexDirection: 'column',
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom,
        }}
        style={{ background: theme.background }}
      >
        <ScreenHeader overline="Shelfmark" />
        <NetworkError
          onRetry={() => {
            mostPublished.retry();
            topRated.retry();
          }}
        />
      </View>
    );
  }

  return (
    <ScrollView
      layout={{ flex: 1 }}
      style={{ background: theme.background }}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
    >
      <ScrollViewContent
        layout={{
          flexDirection: 'column',
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xl,
        }}
      >
        <ScreenHeader overline="Shelfmark" title="Your next read" />
        <View
          layout={{
            paddingHorizontal: spacing.screen,
            marginTop: spacing.lg,
          }}
        >
          <Input
            variant="outline"
            leading={<Icon source={icons.search} color={theme.onMuted} />}
            placeholder="Title or author"
            onPress={openSearch}
          />
        </View>
        <RankingSection
          title="Most published"
          description="By number of editions"
          kind="editions"
          ranking={mostPublished}
          skeleton={<BookCarouselSkeleton />}
          renderBooks={(books) => (
            <BookCarousel books={books} onPressBook={openBook} />
          )}
        />
        <RankingSection
          title="Top rated"
          description="Based on available ratings"
          kind="rating"
          ranking={topRated}
          // BookRow and its skeleton have their own vertical padding: a smaller gap above them.
          gap={spacing.sm}
          skeleton={<BookRowSkeleton count={TOP_RATED_LIMIT} />}
          renderBooks={(books) => (
            <View layout={{ flexDirection: 'column' }}>
              {books.map((book) => (
                <BookRow
                  key={book.workId}
                  book={book}
                  onPress={() => openBook(book)}
                />
              ))}
            </View>
          )}
        />
      </ScrollViewContent>
    </ScrollView>
  );
}
