import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
  type LayoutLength,
} from 'nitro-ui-renderer';
import { BookCover } from '../components/atoms/BookCover';
import { FavoriteButton } from '../services/favorites/components/FavoriteButton';
import { ScreenHeader } from '../components/molecules/ScreenHeader';
import { Button, ButtonText } from '../lib/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardMedia,
  CardOverlay,
  CardTitle,
} from '../lib/ui/card';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from '../lib/ui/empty-state';
import { Icon } from '../lib/ui/icon';
import { formatCount } from '../utils/format';
import { icons } from '../assets/icons';
import { covers, motion, sizes, spacing, useTheme } from '../lib/theme/theme';
import { useRootNavigation } from '../routes/hooks/useRootNavigation';
import type { TabScreenProps } from '../routes/types';
import { useFavorites } from '../services/favorites/hooks/useFavorites';
import type { Book } from '../types/book';
import { routes } from '../routes/route-names';

/** Columns of the grid. */
const COLUMNS = 3;

/**
 * Width of one grid cell, a share of the grid width. Rounded down, so the cells of a row never add
 * up to more than 100% and wrap to a new row too early.
 */
const CELL_WIDTH: LayoutLength = `${Math.floor(100_000 / COLUMNS) / 1000}%`;

/** Half the space between two columns: each cell pads both sides by it. */
const HALF_GAP = spacing.sm;

/** "5 books saved on this device", "1 book saved on this device". */
function countLine(count: number): string {
  return `${formatCount(count)} ${count === 1 ? 'book' : 'books'} saved on this device`;
}

/**
 * Favorites tab: the books saved on the device, in a three-column grid, most recently added first.
 * It reads the local store only, so it works offline. `useFavorites()` reads the storage
 * synchronously before the first render, so the grid never shows a partial list.
 */
export function FavoritesScreen({
  navigation,
}: TabScreenProps<typeof routes.FAVORITES>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const favorites = useFavorites();

  if (favorites.length === 0) {
    return (
      <View
        layout={{
          flex: 1,
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom,
        }}
        style={{ background: theme.background }}
      >
        <ScreenHeader title="Favorites" />
        <EmptyState>
          <EmptyStateMedia layout={{ marginBottom: spacing.lg }}>
            <Icon source={icons.heart} size={sizes.iconLarge} />
          </EmptyStateMedia>
          <EmptyStateTitle>No favorites yet</EmptyStateTitle>
          <EmptyStateDescription>
            Tap the heart on a book to save it here. Your favorites stay on this
            device.
          </EmptyStateDescription>
          <EmptyStateActions>
            <Button
              onPress={() => navigation.jumpTo(routes.DISCOVER)}
              layout={{ paddingHorizontal: spacing.xl }}
            >
              <ButtonText>Discover books</ButtonText>
            </Button>
          </EmptyStateActions>
        </EmptyState>
      </View>
    );
  }

  return (
    <ScrollView
      layout={{ flex: 1 }}
      style={{ background: theme.background }}
      contentInsetAdjustmentBehavior="never"
    >
      <ScrollViewContent
        layout={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xl,
        }}
      >
        <ScreenHeader
          title="Favorites"
          subtitle={countLine(favorites.length)}
        />
        <View
          layout={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            rowGap: spacing.lg,
            marginTop: spacing.xl,
            paddingHorizontal: spacing.screen - HALF_GAP,
          }}
        >
          {favorites.map((book) => (
            <FavoriteTile key={book.workId} book={book} />
          ))}
        </View>
      </ScrollViewContent>
    </ScrollView>
  );
}

/** One saved book: the cover with the heart over it, then the title and the author. */
function FavoriteTile({ book }: { book: Book }) {
  const rootNavigation = useRootNavigation();
  return (
    <Card
      onPress={() =>
        rootNavigation.push(routes.BOOK_DETAILS, {
          workId: book.workId,
          snapshot: book,
        })
      }
      pressOpacity={motion.pressOpacity}
      layout={{ width: CELL_WIDTH, paddingHorizontal: HALF_GAP }}
    >
      <CardMedia style={{ cornerRadius: covers.radius }}>
        <BookCover
          workId={book.workId}
          title={book.title}
          coverId={book.coverId}
          size="medium"
          layout={{
            width: '100%',
            height: undefined,
            aspectRatio: covers.medium.width / covers.medium.height,
          }}
        />
        <CardOverlay>
          <FavoriteButton book={book} variant="overlay" />
        </CardOverlay>
      </CardMedia>
      <CardContent>
        <CardTitle numberOfLines={1} ellipsizeMode="tail">
          {book.title}
        </CardTitle>
        {book.author !== undefined && book.author !== '' && (
          <CardDescription numberOfLines={1} ellipsizeMode="tail">
            {book.author}
          </CardDescription>
        )}
      </CardContent>
    </Card>
  );
}
