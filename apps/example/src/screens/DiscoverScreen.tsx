import type { ReactNode } from 'react';
import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { BookRow } from '../components/organisms/BookRow';
import { BookRowSkeleton } from '../components/molecules/BookRowSkeleton';
import { NetworkError } from '../components/organisms/NetworkError';
import { ScreenHeader } from '../components/molecules/ScreenHeader';
import { Icon } from '../lib/ui/icon';
import { Input } from '../lib/ui/input';
import { icons } from '../assets/icons';
import { spacing, useTheme } from '../lib/theme/theme';
import {
  BookCarousel,
  BookCarouselSkeleton,
} from '../features/discover/components/BookCarousel';
import { RankingHeader } from '../features/discover/components/RankingHeader';
import { SectionMessage } from '../features/discover/components/SectionMessage';
import { useRootNavigation } from '../routes/hooks/useRootNavigation';
import type { TabScreenProps } from '../routes/types';
import { requestSearchFocus } from '../features/search/utils/searchState';
import type { RequestState } from '../types/request';
import { useRankingPreview } from '../features/books/hooks/useBookLists';
import type { Book } from '../types/book';
import type { RankingKind } from '../types/ranking';
import { routes } from '../routes/route-names';

/** Books shown in the "Most published" carousel. */
const MOST_PUBLISHED_LIMIT = 6;
/** Books shown in the "Top rated" rows. */
const TOP_RATED_LIMIT = 3;

interface RankingSectionProps {
  title: string;
  description: string;
  kind: RankingKind;
  ranking: RequestState<Book[]>;
  /** Drawn while the ranking loads. */
  skeleton: ReactNode;
  /** Draws the books, when there is at least one. */
  renderBooks: (books: Book[]) => ReactNode;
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
  const books = ranking.data ?? [];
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
        onSeeAll={() => navigation.push(routes.LIST, { kind })}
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
export function DiscoverScreen({
  navigation,
}: TabScreenProps<typeof routes.DISCOVER>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const rootNavigation = useRootNavigation();
  const mostPublished = useRankingPreview('editions', MOST_PUBLISHED_LIMIT);
  const topRated = useRankingPreview('rating', TOP_RATED_LIMIT);

  const openBook = (book: Book) =>
    rootNavigation.push(routes.BOOK_DETAILS, {
      workId: book.workId,
      snapshot: book,
    });

  const openSearch = () => {
    requestSearchFocus();
    navigation.jumpTo(routes.SEARCH);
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
