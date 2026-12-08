import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createListDataSource,
  List,
  useSafeAreaInsets,
  View,
  type ListItem,
  type ListRenderers,
} from 'nitro-ui-renderer';
import { useNavigation } from 'nitro-ui-navigation';
import { AppBar, AppBarAction, AppBarTitle } from '../components/ui/app-bar';
import { ChipGroup, type ChipOption } from '../components/ui/chip-group';
import { Icon } from '../components/ui/icon';
import { IconButton } from '../components/ui/icon-button';
import { Input, type InputHandle } from '../components/ui/input';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '../components/ui/item';
import { Skeleton } from '../components/ui/skeleton';
import { loadBooks, type Book } from '../data/books';
import { icons } from '../icons';
import type { Navigation } from '../navigation';
import { radius, sizes, spacing, useTheme } from '../theme/theme';

type Order = 'popular' | 'latest';

const orderOptions: readonly ChipOption<Order>[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'latest', label: 'Latest' },
];

type Rows = { book: Book };

/** Rows shown while the books load. */
const SKELETON_ROWS = 6;

/** Height of a book row: two lines of text and the vertical padding of `Item`. */
const ROW_HEIGHT = 72;

/** Home screen: search, sort and browse the books. A tap on a row opens Detail. */
export function LibraryScreen() {
  const navigation = useNavigation<Navigation>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const search = useRef<InputHandle>(null);

  const [books, setBooks] = useState<Book[] | null>(null);
  // Each reload changes the request, which loads the books again.
  const [request, setRequest] = useState(0);
  const [query, setQuery] = useState('');
  const [order, setOrder] = useState<Order>('popular');

  useEffect(() => {
    let active = true;
    loadBooks().then((loaded) => {
      if (active) setBooks(loaded);
    });
    return () => {
      active = false;
    };
  }, [request]);

  const reload = () => {
    setBooks(null);
    setRequest((current) => current + 1);
  };

  const visible = useMemo(
    () => (books === null ? [] : sortBooks(filterBooks(books, query), order)),
    [books, query, order],
  );

  const [dataSource] = useState(() =>
    createListDataSource<Rows>({
      isContentEqualByType: {
        book: (before, after) => before.data === after.data,
      },
    }),
  );

  useLayoutEffect(() => {
    dataSource.replaceData(
      visible.map((book): ListItem<Rows> => ({
        type: 'book',
        key: book.id,
        data: book,
      })),
    );
  }, [dataSource, visible]);

  const openBook = useCallback(
    (book: Book) => {
      search.current?.blur();
      navigation.push('Detail', { bookId: book.id });
    },
    [navigation],
  );

  const renderers = useMemo<ListRenderers<Rows>>(
    () => ({
      book: ({ item }) => (
        <BookRow book={item.data} onPress={() => openBook(item.data)} />
      ),
    }),
    [openBook],
  );

  const trimmed = query.trim();
  const notFound = books !== null && trimmed !== '' && visible.length === 0;

  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <AppBar insetTop={insets.top}>
        <AppBarTitle size="medium">Library</AppBarTitle>
        <AppBarAction>
          <IconButton icon={icons.refresh} onPress={reload} />
        </AppBarAction>
      </AppBar>
      <View
        layout={{
          gap: spacing.md,
          paddingHorizontal: spacing.screen,
          paddingTop: spacing.sm,
          paddingBottom: spacing.md,
        }}
      >
        <Input
          ref={search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search by title or author"
          error={notFound ? `No books match "${trimmed}".` : undefined}
        />
        <ChipGroup options={orderOptions} value={order} onChange={setOrder} />
      </View>
      {books === null ? (
        <View>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <SkeletonRow key={index} />
          ))}
        </View>
      ) : (
        <List
          dataSource={dataSource}
          renderers={renderers}
          estimatedItemSize={ROW_HEIGHT}
          contentPadding={{ bottom: insets.bottom }}
          layout={{ flex: 1 }}
        />
      )}
    </View>
  );
}

function BookRow({ book, onPress }: { book: Book; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Item onPress={onPress}>
      <ItemMedia variant="icon">
        <Icon source={icons.book} />
      </ItemMedia>
      <ItemContent>
        <ItemTitle numberOfLines={1}>{book.title}</ItemTitle>
        <ItemDescription numberOfLines={1}>{book.author}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Icon
          source={icons.chevronForward}
          size={sizes.icon - spacing.xs}
          color={theme.onMuted}
        />
      </ItemActions>
    </Item>
  );
}

/** Placeholder with the shape of a `BookRow`: media, title and author. */
function SkeletonRow() {
  const media = sizes.hitTarget - spacing.xs;
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md + spacing.xxs,
      }}
    >
      <Skeleton width={media} height={media} radius={radius.sm} />
      <View layout={{ flex: 1, gap: spacing.sm }}>
        <Skeleton width="70%" height={16} radius={radius.sm / 2} />
        <Skeleton width="45%" height={14} radius={radius.sm / 2} />
      </View>
    </View>
  );
}

/** Books whose title or author contains the query, ignoring case. */
function filterBooks(books: Book[], query: string): Book[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return books;
  return books.filter(
    (book) =>
      book.title.toLowerCase().includes(needle) ||
      book.author.toLowerCase().includes(needle),
  );
}

/** Popular: most popular first. Latest: most recent first. */
function sortBooks(books: Book[], order: Order): Book[] {
  return [...books].sort((a, b) =>
    order === 'popular'
      ? b.popularity - a.popularity
      : b.year - a.year || a.title.localeCompare(b.title),
  );
}
