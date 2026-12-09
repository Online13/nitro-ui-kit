import { useEffect, useMemo, useState } from 'react';
import {
  createListDataSource,
  List,
  useSafeAreaInsets,
  View,
  type ListItem,
  type ListRenderers,
} from 'nitro-ui-renderer';
import { BookRow } from '../components/BookRow';
import { BookRowSkeleton } from '../components/BookRowSkeleton';
import { ListFooter } from '../components/ListFooter';
import { NetworkError } from '../components/NetworkError';
import { AppBar, AppBarBackButton } from '../components/ui/app-bar';
import { Button, ButtonText } from '../components/ui/button';
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '../components/ui/section-header';
import type { OpenLibraryError } from '../data/client';
import { usePagedBooks, useRequest } from '../data/hooks';
import { getAuthor, getAuthorWorks } from '../data/openLibrary';
import { toSnapshot } from '../data/normalize';
import type { BookSummary } from '../data/types';
import { icons } from '../icons';
import type { RootScreenProps } from '../navigation';
import { covers, spacing, useTheme } from '../theme/theme';
import {
  AuthorHeader,
  type AuthorHeaderData,
} from './author-profile/AuthorHeader';
import { lifeYears } from './author-profile/format';
import {
  AuthorLoadError,
  AuthorNotFound,
  WorksMessage,
  type WorksMessageData,
} from './author-profile/states';

/** Rows of the page, in order: the profile, the section header, then the bibliography. */
type Rows = {
  profile: AuthorHeaderData;
  heading: null;
  book: BookSummary;
  /** First page loading. */
  skeleton: null;
  /** No work, or the first page failed. */
  message: WorksMessageData;
  /** Load more, the next page loading, or its error. */
  footer: {
    loadingMore: boolean;
    loadMoreError: OpenLibraryError | undefined;
    hasMore: boolean;
  };
};

type Row = ListItem<Rows>;

/** Rows of the first page placeholder. */
const SKELETON_ROWS = 4;

/** Same keys and values. The rows are small objects, so a shallow comparison is enough. */
function shallowEqual(a: object | null, b: object | null): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  const aEntries = Object.entries(a);
  const bRecord = b as Record<string, unknown>;
  return (
    aEntries.length === Object.keys(b).length &&
    aEntries.every(([key, value]) => bRecord[key] === value)
  );
}

function createRowSource() {
  return createListDataSource<Rows>({
    isContentEqualByType: {
      profile: (before, after) => shallowEqual(before.data, after.data),
      heading: () => true,
      // `usePagedList` keeps the objects of the rows already loaded.
      book: (before, after) => before.data === after.data,
      skeleton: () => true,
      message: (before, after) => shallowEqual(before.data, after.data),
      footer: (before, after) => shallowEqual(before.data, after.data),
    },
  });
}

/**
 * The profile of one author: the initials, the name, the years, the biography, and the paginated
 * bibliography with a Load more button. The profile and the works load independently. The works
 * come from Search (`author_key:`), in relevance order: the app does not sort them.
 */
export function AuthorProfileScreen({
  route,
  navigation,
}: RootScreenProps<'AuthorProfile'>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { authorId, name: knownName } = route.params;

  const author = useRequest(`author:${authorId}`, () => getAuthor(authorId));
  const works = usePagedBooks(`author-works:${authorId}`, (page) =>
    getAuthorWorks(authorId, page),
  );

  const [source] = useState(createRowSource);

  const profile = author.data;
  const profileLoading = author.status !== 'success';
  const name = profile?.name ?? knownName;
  const years = lifeYears(profile?.birthDate, profile?.deathDate);
  const bio = profile?.bio;
  // Open Library lists `-1` for a removed photo.
  const photoId = profile?.photoIds?.find((id) => id > 0);

  useEffect(() => {
    const rows: Row[] = [
      {
        type: 'profile',
        key: 'profile',
        data: { loading: profileLoading, name, photoId, years, bio },
      },
      { type: 'heading', key: 'heading', data: null },
    ];
    if (works.status === 'idle' || works.status === 'loading') {
      rows.push({ type: 'skeleton', key: 'skeleton', data: null });
    } else if (works.status === 'error') {
      rows.push({
        type: 'message',
        key: 'message',
        data: {
          kind: 'error',
          unreachable: works.error?.isUnreachable ?? false,
        },
      });
    } else if (works.items.length === 0) {
      rows.push({ type: 'message', key: 'message', data: { kind: 'empty' } });
    } else {
      for (const book of works.items) {
        rows.push({ type: 'book', key: book.workId, data: book });
      }
      if (works.hasMore || works.loadingMore) {
        rows.push({
          type: 'footer',
          key: 'footer',
          data: {
            loadingMore: works.loadingMore,
            loadMoreError: works.loadMoreError,
            hasMore: works.hasMore,
          },
        });
      }
    }
    source.replaceData(rows);
  }, [
    source,
    profileLoading,
    name,
    photoId,
    years,
    bio,
    works.status,
    works.error,
    works.items,
    works.hasMore,
    works.loadingMore,
    works.loadMoreError,
  ]);

  const { loadMore, retry: retryWorks } = works;
  const renderers = useMemo<ListRenderers<Rows>>(
    () => ({
      profile: ({ item }) => <AuthorHeader {...item.data} />,
      heading: () => (
        <SectionHeader
          layout={{
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.xxl,
            paddingBottom: spacing.xs,
          }}
        >
          <SectionHeaderContent>
            <SectionHeaderTitle>Bibliography</SectionHeaderTitle>
            <SectionHeaderDescription>
              Works linked to this author in the catalog
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      ),
      book: ({ item }) => (
        <BookRow
          book={item.data}
          description="first-published"
          metric="none"
          onPress={() =>
            navigation.push('BookDetails', {
              workId: item.data.workId,
              snapshot: toSnapshot(item.data),
            })
          }
        />
      ),
      skeleton: () => <BookRowSkeleton count={SKELETON_ROWS} />,
      message: ({ item }) => (
        <WorksMessage data={item.data} onRetry={retryWorks} />
      ),
      footer: ({ item }) =>
        item.data.loadingMore || item.data.loadMoreError !== undefined ? (
          <ListFooter
            loadingMore={item.data.loadingMore}
            loadMoreError={item.data.loadMoreError}
            hasMore={item.data.hasMore}
            onRetry={loadMore}
          />
        ) : (
          <View
            layout={{
              flexDirection: 'column',
              paddingHorizontal: spacing.screen,
              paddingTop: spacing.sm,
            }}
          >
            <Button variant="contained" size="big" onPress={loadMore}>
              <ButtonText>Load more</ButtonText>
            </Button>
          </View>
        ),
    }),
    [navigation, loadMore, retryWorks],
  );

  const retryAll = () => {
    author.retry();
    if (works.status === 'error') works.retry();
  };

  let content;
  if (author.status === 'error' && author.error?.kind === 'not-found') {
    content = <AuthorNotFound onBack={() => navigation.goBack()} />;
  } else if (author.status === 'error' && author.error?.isUnreachable) {
    content = <NetworkError onRetry={retryAll} />;
  } else if (author.status === 'error') {
    content = <AuthorLoadError onRetry={retryAll} />;
  } else {
    content = (
      <List
        dataSource={source}
        renderers={renderers}
        estimatedItemSize={covers.small.height + spacing.sm * 2}
        contentPadding={{ bottom: insets.bottom + spacing.xl }}
        layout={{ flex: 1 }}
      />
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
