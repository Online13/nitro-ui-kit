import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { BookRowSkeleton } from '../components/molecules/BookRowSkeleton';
import { NetworkError } from '../components/organisms/NetworkError';
import { FiltersSheet } from '../features/search/components/FiltersSheet';
import { SearchHeader } from '../features/search/components/SearchHeader';
import type { BottomSheetRef } from '../lib/ui/bottom-sheet';
import { Button, ButtonText } from '../lib/ui/button';
import {
  StateView,
  StateViewActions,
  StateViewDescription,
  StateViewMedia,
  StateViewTitle,
} from '../lib/ui/state-view';
import { Icon } from '../lib/ui/icon';
import type { InputRef } from '../lib/ui/input';
import { icons } from '../assets/icons';
import { sizes, spacing, useTheme } from '../lib/theme/theme';
import { AuthorSection } from '../features/search/components/AuthorSection';
import { NoResults } from '../features/search/components/NoResults';
import { ResultList } from '../features/search/components/ResultList';
import { SEARCH_DEBOUNCE_MS } from '../features/search/utils/filters';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useBookSearch } from '../features/books/hooks/useBookLists';
import { useAuthorMatches } from '../features/search/hooks/useAuthorMatches';
import type { TabScreenProps } from '../routes/types';
import {
  applySearchFilters,
  applySearchSort,
} from '../features/search/utils/searchState';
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
    <StateView>
      <StateViewMedia layout={{ marginBottom: spacing.lg }}>
        <Icon
          source={icons.search}
          size={sizes.iconLarge}
          color={theme.onMuted}
        />
      </StateViewMedia>
      <StateViewTitle>Search the catalog</StateViewTitle>
      <StateViewDescription>
        Type a title or an author. The filters button narrows the search by
        genre, language and years.
      </StateViewDescription>
    </StateView>
  );
}

/** The search failed for a reason other than the network, for example a query Open Library rejects. */
function SearchFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <StateView>
      <StateViewTitle>The search didn't work</StateViewTitle>
      <StateViewDescription>
        Open Library couldn't run this search. Try other words, or try again.
      </StateViewDescription>
      <StateViewActions>
        <Button onPress={onRetry} layout={{ paddingHorizontal: spacing.xl }}>
          <ButtonText>Try again</ButtonText>
        </Button>
      </StateViewActions>
    </StateView>
  );
}

/**
 * Search tab: the search field and the filters, then the result count and the sort, the first
 * matching author and the books. The typed text is debounced. The filters button opens the filters
 * sheet above the screen; the filters and the sort go through
 * `features/search/utils/searchState.ts`. Each new text, filter or sort restarts at page 1.
 */
export function SearchScreen({
  navigation,
}: TabScreenProps<typeof routes.SEARCH>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const inputRef = useRef<InputRef>(null);
  const filtersSheet = useRef<BottomSheetRef>(null);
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
        onChangeSort={applySearchSort}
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
        onPressFilters={() => {
          // The keyboard would cover the sheet.
          inputRef.current?.blur();
          filtersSheet.current?.open();
        }}
      />
      <View layout={{ flexDirection: 'column', flex: 1 }}>{body}</View>
      <FiltersSheet ref={filtersSheet} />
    </View>
  );
}
