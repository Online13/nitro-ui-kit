import { useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import {
  createListDataSource,
  List,
  useSafeAreaInsets,
  View,
  type ListItem,
  type ListRenderers,
} from 'nitro-ui-renderer';
import { BookRow } from '../components/organisms/BookRow';
import { BookRowSkeleton } from '../components/molecules/BookRowSkeleton';
import { NetworkError } from '../components/organisms/NetworkError';
import { ScreenHeader } from '../components/molecules/ScreenHeader';
import { AppBar, AppBarBackButton } from '../lib/ui/app-bar';
import { Button, ButtonText } from '../lib/ui/button';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
} from '../lib/ui/empty-state';
import { icons } from '../assets/icons';
import { covers, spacing, useTheme } from '../lib/theme/theme';
import { LoadMoreFooter } from '../features/books/components/LoadMoreFooter';
import { useRanking } from '../features/books/hooks/useBookLists';
import type { RootScreenProps } from '../routes/types';
import type { Book } from '../types/book';
import type { RequestError } from '../types/request';
import type { RankingKind } from '../types/ranking';
import { routes } from '../routes/routes';

/** The title and the description of each ranking. */
const rankings: Record<RankingKind, { title: string; description: string }> = {
  editions: {
    title: 'Most published',
    description: 'Books with the most editions in the catalog',
  },
  rating: { title: 'Top rated', description: 'Based on available ratings' },
};

/** Skeleton rows of the first load: about one screen of books. */
const SKELETON_ROWS = 6;

/** Height of a `BookRow`: the small cover and the row padding. The iOS size estimate. */
const ROW_HEIGHT = covers.small.height + 2 * spacing.sm;

/** Rows of the list: the large title, the books, and "Load more" while there are more books. */
type Rows = {
  header: { title: string; description: string };
  book: Book;
  footer: {
    loadingMore: boolean;
    loadMoreError: RequestError | undefined;
  };
};

/** The large title and its description. The list rows start below it. */
function Header({ title, description }: Rows['header']) {
  return (
    <ScreenHeader
      title={title}
      subtitle={description}
      layout={{ paddingTop: spacing.xs, paddingBottom: spacing.xl }}
    />
  );
}

/**
 * List (See all): one ranking of Open Library, page by page, sorted by the server. Discover
 * opens it with `kind`. It starts again at page 1: the Discover preview is never extended.
 */
export function ListScreen({
  route,
  navigation,
}: RootScreenProps<typeof routes.LIST>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { kind } = route.params;
  const ranking = rankings[kind];
  const list = useRanking(kind);
  const { items, loadingMore, loadMoreError, hasMore, loadMore } = list;

  const [dataSource] = useState(() =>
    createListDataSource<Rows>({
      isContentEqualByType: {
        header: (before, after) =>
          before.data.title === after.data.title &&
          before.data.description === after.data.description,
        // The hook keeps the loaded books as they are: a new object is a new book.
        book: (before, after) => before.data === after.data,
        footer: (before, after) =>
          before.data.loadingMore === after.data.loadingMore &&
          before.data.loadMoreError === after.data.loadMoreError,
      },
    }),
  );

  useLayoutEffect(() => {
    const rows: ListItem<Rows>[] = [
      { type: 'header', key: 'header', data: ranking },
      ...items.map((book): ListItem<Rows> => ({
        type: 'book',
        key: book.workId,
        data: book,
      })),
    ];
    // A failed page keeps `hasMore`: its retry stays in the footer.
    if (hasMore) {
      rows.push({
        type: 'footer',
        key: 'footer',
        data: { loadingMore, loadMoreError },
      });
    }
    dataSource.replaceData(rows);
  }, [dataSource, ranking, items, hasMore, loadingMore, loadMoreError]);

  const renderers = useMemo<ListRenderers<Rows>>(
    () => ({
      header: ({ item }) => <Header {...item.data} />,
      book: ({ item }) => (
        <BookRow
          book={item.data}
          metric={kind === 'editions' ? 'editions' : 'rating'}
          onPress={() =>
            navigation.push(routes.BOOK_DETAILS, {
              workId: item.data.workId,
              snapshot: item.data,
            })
          }
        />
      ),
      footer: ({ item }) => (
        <LoadMoreFooter
          loadingMore={item.data.loadingMore}
          loadMoreError={item.data.loadMoreError}
          onLoadMore={loadMore}
        />
      ),
    }),
    [kind, navigation, loadMore],
  );

  let content: ReactNode;
  if (list.status === 'error' && list.error?.isUnreachable === true) {
    content = <NetworkError onRetry={list.retry} />;
  } else if (list.status === 'error') {
    content = (
      <EmptyState>
        <EmptyStateTitle>This list couldn't be loaded</EmptyStateTitle>
        <EmptyStateDescription>
          Open Library sent an answer the app can't use. Try again in a moment.
        </EmptyStateDescription>
        <EmptyStateActions>
          <Button
            onPress={list.retry}
            layout={{ paddingHorizontal: spacing.xl }}
          >
            <ButtonText>Try again</ButtonText>
          </Button>
        </EmptyStateActions>
      </EmptyState>
    );
  } else if (list.status === 'success' && items.length === 0) {
    content = (
      <>
        <Header {...ranking} />
        <EmptyState>
          <EmptyStateTitle>No books in this list</EmptyStateTitle>
          <EmptyStateDescription>
            Open Library returned no books for this ranking.
          </EmptyStateDescription>
        </EmptyState>
      </>
    );
  } else if (list.status === 'success') {
    content = (
      <List
        dataSource={dataSource}
        renderers={renderers}
        estimatedItemSize={ROW_HEIGHT}
        contentPadding={{ bottom: insets.bottom + spacing.lg }}
        layout={{ flex: 1 }}
      />
    );
  } else {
    content = (
      <>
        <Header {...ranking} />
        <BookRowSkeleton count={SKELETON_ROWS} />
      </>
    );
  }

  return (
    <View
      layout={{ flex: 1, flexDirection: 'column' }}
      style={{ background: theme.background }}
    >
      <AppBar insetTop={insets.top}>
        <AppBarBackButton icon={icons.back} />
      </AppBar>
      {content}
    </View>
  );
}
