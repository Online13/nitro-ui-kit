import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  List,
  ListDataSource,
  View,
  type ListItem,
  type ListRenderers,
} from 'nitro-ui-renderer';
import {
  BOOK_ROW_ESTIMATE,
  BookRow,
} from '../../../components/organisms/BookRow';
import { ListFooter } from '../../../components/organisms/ListFooter';
import { Text } from '../../../lib/ui/text';
import { formatCount } from '../../../utils/format';
import { spacing } from '../../../lib/theme/theme';
import { AuthorCard, AuthorRetry } from './AuthorSection';
import { SortSelect } from './SortSelect';
import { useRootNavigation } from '../../../routes/hooks/useRootNavigation';
import type { PagedListState } from '../../../types/request';
import type { AuthorMatch } from '../types';
import type { Book } from '../../../types/book';
import type { SearchSort } from '../../../types/search';
import { routes } from '../../../routes/route-names';

/** The rows of the result list, by type. */
type Rows = {
  /** "37 results" and the sort. */
  summary: {
    total: number | undefined;
    sort: SearchSort;
    onChangeSort: (sort: SearchSort) => void;
  };
  author: AuthorMatch;
  /** The author request failed: its retry. */
  authorError: { onRetry: () => void };
  book: Book;
  /** The next page: it loads, failed, or is asked for when this row is drawn. */
  footer: {
    /** Number of books loaded: a new page gives the row new content. */
    loaded: number;
    loadingMore: boolean;
    loadMoreError: unknown;
    hasMore: boolean;
    loadMore: () => void;
  };
};

/** "37 results", "1 result". */
function resultCount(total: number): string {
  return `${formatCount(total)} ${total === 1 ? 'result' : 'results'}`;
}

/** The count, and the sort, which applies at once. The sort trigger is as high as a tap target. */
function SummaryRow({ total, sort, onChangeSort }: Rows['summary']) {
  return (
    <View
      layout={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.screen,
      }}
    >
      <Text
        variant="secondary"
        numberOfLines={1}
        iosRenderer="core-text"
        layout={{ flexShrink: 1 }}
      >
        {total === undefined ? '' : resultCount(total)}
      </Text>
      <SortSelect value={sort} onChange={onChangeSort} />
    </View>
  );
}

/** The author card in the list: below the summary, above the books. */
function AuthorRow({ author }: { author: AuthorMatch }) {
  return (
    <View
      layout={{
        paddingHorizontal: spacing.screen,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xs,
      }}
    >
      <AuthorCard author={author} />
    </View>
  );
}

function AuthorErrorRow({ onRetry }: Rows['authorError']) {
  return (
    <View layout={{ paddingHorizontal: spacing.screen }}>
      <AuthorRetry onRetry={onRetry} />
    </View>
  );
}

function ResultBookRow({ book }: { book: Book }) {
  const navigation = useRootNavigation();
  return (
    <BookRow
      book={book}
      onPress={() =>
        navigation.push(routes.BOOK_DETAILS, {
          workId: book.workId,
          snapshot: book,
        })
      }
    />
  );
}

/**
 * The last row. The List has no end-reached event: when the native list draws this row, the user
 * has scrolled to the end, so it asks for the next page. A failed page waits for "Try again".
 */
function FooterRow({
  loaded,
  loadingMore,
  loadMoreError,
  hasMore,
  loadMore,
}: Rows['footer']) {
  const canLoad = hasMore && !loadingMore && loadMoreError === undefined;
  const loadRef = useRef(loadMore);
  useLayoutEffect(() => {
    loadRef.current = loadMore;
  });
  useEffect(() => {
    if (canLoad) loadRef.current();
  }, [loaded, canLoad]);
  return (
    <ListFooter
      loadingMore={loadingMore}
      loadMoreError={loadMoreError}
      hasMore={hasMore}
      onRetry={loadMore}
    />
  );
}

const renderers: ListRenderers<Rows> = {
  summary: ({ item }) => <SummaryRow {...item.data} />,
  author: ({ item }) => <AuthorRow author={item.data} />,
  authorError: ({ item }) => <AuthorErrorRow {...item.data} />,
  book: ({ item }) => <ResultBookRow book={item.data} />,
  footer: ({ item }) => <FooterRow {...item.data} />,
};

/** Rows keep their binding while their content is the same object or the same values. */
function createRows() {
  return new ListDataSource<Rows>({
    isContentEqualByType: {
      summary: (before, after) =>
        before.data.total === after.data.total &&
        before.data.sort === after.data.sort &&
        before.data.onChangeSort === after.data.onChangeSort,
      author: (before, after) => before.data === after.data,
      authorError: (before, after) =>
        before.data.onRetry === after.data.onRetry,
      book: (before, after) => before.data === after.data,
      footer: (before, after) =>
        before.data.loaded === after.data.loaded &&
        before.data.loadingMore === after.data.loadingMore &&
        before.data.loadMoreError === after.data.loadMoreError &&
        before.data.hasMore === after.data.hasMore &&
        before.data.loadMore === after.data.loadMore,
    },
  });
}

export interface ResultListProps {
  /** Names the search: a new key gives a new list, scrolled to the top. */
  searchKey: string;
  sort: SearchSort;
  /** Applies another sort: Search restarts. */
  onChangeSort: (sort: SearchSort) => void;
  /** The books of the search, with at least one loaded. */
  books: PagedListState<Book>;
  /** The first author of the search, if any. */
  author: AuthorMatch | undefined;
  /** Set when the author request failed: retries it. */
  onRetryAuthor: (() => void) | undefined;
}

/**
 * The results of a search in a NitroUI `List`: the summary with the count and the sort, the
 * author card, one `BookRow` per book, and the next-page footer.
 */
export function ResultList({
  searchKey,
  sort,
  onChangeSort,
  books,
  author,
  onRetryAuthor,
}: ResultListProps) {
  // A new data source per search: replacing it resets the scroll position.
  const dataSource = useMemo(() => createRows(), [searchKey]);

  const { items, total, loadingMore, loadMoreError, hasMore, loadMore } = books;
  useEffect(() => {
    const rows: ListItem<Rows>[] = [
      {
        type: 'summary',
        key: 'summary',
        data: { total, sort, onChangeSort },
      },
    ];
    if (author !== undefined) {
      rows.push({ type: 'author', key: author.authorId, data: author });
    } else if (onRetryAuthor !== undefined) {
      rows.push({
        type: 'authorError',
        key: 'authorError',
        data: { onRetry: onRetryAuthor },
      });
    }
    for (const book of items) {
      rows.push({ type: 'book', key: book.workId, data: book });
    }
    if (hasMore || loadingMore || loadMoreError !== undefined) {
      rows.push({
        type: 'footer',
        key: 'footer',
        data: {
          loaded: items.length,
          loadingMore,
          loadMoreError,
          hasMore,
          loadMore,
        },
      });
    }
    dataSource.replaceData(rows);
  }, [
    dataSource,
    items,
    total,
    sort,
    onChangeSort,
    author,
    onRetryAuthor,
    loadingMore,
    loadMoreError,
    hasMore,
    loadMore,
  ]);

  return (
    <List
      dataSource={dataSource}
      renderers={renderers}
      estimatedItemSize={BOOK_ROW_ESTIMATE}
      contentPadding={{ top: spacing.lg, bottom: spacing.lg }}
    />
  );
}
