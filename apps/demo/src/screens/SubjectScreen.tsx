import { useLayoutEffect, useMemo, useState } from 'react';
import {
  createListDataSource,
  List,
  useSafeAreaInsets,
  View,
  type ListRenderers,
} from 'nitro-ui-renderer';
import { BookRow } from '../components/BookRow';
import { BookRowSkeleton } from '../components/BookRowSkeleton';
import { ListFooter } from '../components/ListFooter';
import { NetworkError } from '../components/NetworkError';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppBar, AppBarBackButton } from '../components/ui/app-bar';
import { Button, ButtonSpinner, ButtonText } from '../components/ui/button';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
} from '../components/ui/empty-state';
import { usePagedBooks } from '../data/hooks';
import { getSubjectBooks } from '../data/openLibrary';
import { toSnapshot } from '../data/normalize';
import type { BookSummary } from '../data/types';
import { icons } from '../icons';
import type { RootScreenProps } from '../navigation';
import { covers, spacing, useTheme } from '../theme/theme';

const SUBTITLE = 'Books tagged with this subject in the catalog';

/** Rows shown while the first page loads. */
const SKELETON_ROWS = 6;

/** Rows of the list: the header, one row per book, then the Load more footer. */
type Rows = {
  header: { title: string };
  book: BookSummary;
  footer: { loadingMore: boolean; loadMoreError: unknown };
};

/** The subject title and subtitle, below the app bar. */
function Header({ title }: { title: string }) {
  return (
    <ScreenHeader
      title={title}
      subtitle={SUBTITLE}
      layout={{ paddingTop: spacing.xs, paddingBottom: spacing.xl }}
    />
  );
}

/**
 * Subject: the books tagged with one subject, most published first, 20 a page. Opened from a
 * genre on Explore. Load more appends the next page.
 */
export function SubjectScreen({
  route,
  navigation,
}: RootScreenProps<'Subject'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { label, subject } = route.params;
  const books = usePagedBooks(`subject:${subject}`, (page) =>
    getSubjectBooks(subject, page),
  );
  const { loadMore } = books;

  const [dataSource] = useState(() =>
    createListDataSource<Rows>({
      isContentEqualByType: {
        header: (before, after) => before.data.title === after.data.title,
        book: (before, after) => before.data === after.data,
        footer: (before, after) =>
          before.data.loadingMore === after.data.loadingMore &&
          before.data.loadMoreError === after.data.loadMoreError,
      },
    }),
  );

  // The rows go to the data source in one `replaceData` per change: a new page, a footer state.
  useLayoutEffect(() => {
    if (books.status !== 'success' || books.items.length === 0) return;
    dataSource.replaceData([
      { type: 'header', key: 'header', data: { title: label } },
      ...books.items.map((book) => ({
        type: 'book' as const,
        key: book.workId,
        data: book,
      })),
      // At the end of the results there is no footer: Load more is hidden.
      ...(books.hasMore
        ? [
            {
              type: 'footer' as const,
              key: 'footer',
              data: {
                loadingMore: books.loadingMore,
                loadMoreError: books.loadMoreError,
              },
            },
          ]
        : []),
    ]);
  }, [
    dataSource,
    label,
    books.status,
    books.items,
    books.hasMore,
    books.loadingMore,
    books.loadMoreError,
  ]);

  const renderers = useMemo<ListRenderers<Rows>>(
    () => ({
      header: ({ item }) => <Header title={item.data.title} />,
      book: ({ item }) => (
        <BookRow
          book={item.data}
          onPress={() =>
            navigation.push('BookDetails', {
              workId: item.data.workId,
              snapshot: toSnapshot(item.data),
            })
          }
        />
      ),
      footer: ({ item }) =>
        // A failed page shows its error and "Try again", which loads the same page again.
        item.data.loadMoreError !== undefined && !item.data.loadingMore ? (
          <ListFooter
            loadingMore={false}
            loadMoreError={item.data.loadMoreError}
            hasMore
            onRetry={loadMore}
          />
        ) : (
          <View
            layout={{
              flexDirection: 'column',
              alignItems: 'stretch',
              paddingHorizontal: spacing.screen,
              paddingTop: spacing.lg,
            }}
          >
            <Button variant="contained" size="big" onPress={loadMore}>
              {item.data.loadingMore ? (
                <ButtonSpinner />
              ) : (
                <ButtonText>Load more</ButtonText>
              )}
            </Button>
          </View>
        ),
    }),
    [navigation, loadMore],
  );

  let content;
  if (books.status === 'success' && books.items.length > 0) {
    content = (
      <List
        dataSource={dataSource}
        renderers={renderers}
        estimatedItemSize={covers.small.height + 2 * spacing.sm}
        contentPadding={{ bottom: insets.bottom + spacing.xl }}
        layout={{ flex: 1 }}
      />
    );
  } else {
    let state;
    if (books.status === 'success') {
      // Subjects are tags: a subject can have no book.
      state = (
        <EmptyState layout={{ paddingBottom: insets.bottom + spacing.xl }}>
          <EmptyStateTitle>No books for this subject</EmptyStateTitle>
          <EmptyStateDescription>
            No book in the catalog is tagged with this subject yet.
          </EmptyStateDescription>
        </EmptyState>
      );
    } else if (books.status === 'error' && books.error?.isUnreachable) {
      state = (
        <NetworkError
          onRetry={books.retry}
          layout={{ paddingBottom: insets.bottom + spacing.xl }}
        />
      );
    } else if (books.status === 'error') {
      // Not a network error: a request Open Library rejects, or an answer it can't read.
      state = (
        <EmptyState layout={{ paddingBottom: insets.bottom + spacing.xl }}>
          <EmptyStateTitle>These books can't be loaded</EmptyStateTitle>
          <EmptyStateDescription>
            Open Library didn't send the books of this subject. Try again in a
            moment.
          </EmptyStateDescription>
          <EmptyStateActions>
            <Button
              onPress={books.retry}
              layout={{ paddingHorizontal: spacing.xl }}
            >
              <ButtonText>Try again</ButtonText>
            </Button>
          </EmptyStateActions>
        </EmptyState>
      );
    } else {
      state = <BookRowSkeleton count={SKELETON_ROWS} />;
    }
    content = (
      <View layout={{ flex: 1, flexDirection: 'column' }}>
        <Header title={label} />
        {state}
      </View>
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
