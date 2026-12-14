import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { BookRowSkeleton } from '../components/molecules/BookRowSkeleton';
import { NetworkError } from '../components/organisms/NetworkError';
import { SearchHeader } from '../features/search/components/SearchHeader';
import { Button, ButtonText } from '../lib/ui/button';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from '../lib/ui/empty-state';
import { Icon } from '../lib/ui/icon';
import type { InputHandle } from '../lib/ui/input';
import { icons } from '../assets/icons';
import { sizes, spacing, useTheme } from '../lib/theme/theme';
import { AuthorSection } from '../features/search/components/AuthorSection';
import { NoResults } from '../features/search/components/NoResults';
import { ResultList } from '../features/search/components/ResultList';
import { SEARCH_DEBOUNCE_MS } from '../features/search/utils/filters';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useBookSearch } from '../features/books/hooks/useBookLists';
import { useAuthorMatches } from '../features/search/hooks/useAuthorMatches';
import { useRootNavigation } from '../routes/hooks/useRootNavigation';
import type { TabScreenProps } from '../routes/types';
import { applySearchFilters } from '../features/search/utils/searchState';
import {
  useSearchFilters,
  useSearchFocusRequest,
} from '../features/search/hooks/useSearchState';
import { buildSearchQuery } from '../features/search/utils/query';
import { routes } from '../routes/route-names';

/** Skeleton rows while the first page loads: enough to fill the screen. */
const SKELETON_ROWS = 6;

/** Before any input: nothing is searched yet. */
function SearchPrompt() {
  const theme = useTheme();
  return (
    <EmptyState>
      <EmptyStateMedia layout={{ marginBottom: spacing.lg }}>
        <Icon
          source={icons.search}
          size={sizes.iconLarge}
          color={theme.onMuted}
        />
      </EmptyStateMedia>
      <EmptyStateTitle>Search the catalog</EmptyStateTitle>
      <EmptyStateDescription>
        Type a title or an author. The filters button narrows the search by
        genre, language and years.
      </EmptyStateDescription>
    </EmptyState>
  );
}

/** The search failed for a reason other than the network, for example a query Open Library rejects. */
function SearchFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <EmptyState>
      <EmptyStateTitle>The search didn't work</EmptyStateTitle>
      <EmptyStateDescription>
        Open Library couldn't run this search. Try other words, or try again.
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button onPress={onRetry} layout={{ paddingHorizontal: spacing.xl }}>
          <ButtonText>Try again</ButtonText>
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}

/**
 * Search tab: the search field and the filters, then the result count, the first matching author
 * and the books. The typed text is debounced; the filters come from Filters and sort through
 * `features/search/utils/searchState.ts`. Each new text or filter restarts at page 1.
 */
export function SearchScreen({
  navigation,
}: TabScreenProps<typeof routes.SEARCH>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const rootNavigation = useRootNavigation();
  const inputRef = useRef<InputHandle>(null);
  const [query, setQuery] = useState('');
  const filters = useSearchFilters();
  const text = useDebouncedValue(query, SEARCH_DEBOUNCE_MS).trim();

  // Discover's field asks for the focus, then opens this tab.
  const focusRequest = useSearchFocusRequest();
  useEffect(() => {
    if (focusRequest > 0) inputRef.current?.focus();
  }, [focusRequest]);

  // No text and no filter gives `null`, and no request.
  const books = useBookSearch(buildSearchQuery(text, filters));
  const booksKey = books.key;
  // The author card has its own request, without the book filters.
  const authors = useAuthorMatches(text);
  const author = authors.status === 'success' ? authors.data?.[0] : undefined;

  const retryAll = () => {
    books.retry();
    if (authors.status === 'error') authors.retry();
  };

  let body;
  if (booksKey === null || books.status === 'idle') {
    body = <SearchPrompt />;
  } else if (books.status === 'error') {
    body =
      books.error?.isUnreachable === false ? (
        <SearchFailed onRetry={retryAll} />
      ) : (
        <NetworkError onRetry={retryAll} />
      );
  } else if (books.status === 'loading') {
    body = (
      <View
        layout={{
          flexDirection: 'column',
          flex: 1,
          gap: spacing.xs,
          paddingTop: spacing.lg,
          overflow: 'hidden',
        }}
      >
        <AuthorSection authors={authors} />
        <BookRowSkeleton count={SKELETON_ROWS} />
      </View>
    );
  } else if (books.items.length === 0) {
    body = (
      <View layout={{ flexDirection: 'column', flex: 1 }}>
        <AuthorSection authors={authors} layout={{ paddingTop: spacing.lg }} />
        <NoResults
          text={text}
          filters={filters}
          onChangeFilters={applySearchFilters}
          onBrowseGenres={() => navigation.jumpTo(routes.EXPLORE)}
        />
      </View>
    );
  } else {
    body = (
      <ResultList
        searchKey={booksKey}
        sort={filters.sort}
        books={books}
        author={author}
        onRetryAuthor={authors.status === 'error' ? authors.retry : undefined}
      />
    );
  }

  return (
    <View
      layout={{ flex: 1, paddingTop: insets.top + spacing.lg }}
      style={{ background: theme.background }}
    >
      <SearchHeader
        inputRef={inputRef}
        query={query}
        onChangeQuery={setQuery}
        filters={filters}
        onChangeFilters={applySearchFilters}
        onPressFilters={() => rootNavigation.push(routes.FILTERS, { filters })}
      />
      <View layout={{ flexDirection: 'column', flex: 1 }}>{body}</View>
    </View>
  );
}
