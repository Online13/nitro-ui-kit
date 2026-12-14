import type { ReactNode } from 'react';
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer';
import { BookCover } from '../../../components/atoms/BookCover';
import { Shelf } from '../../../components/atoms/Shelf';
import {
  Card,
  CardContent,
  CardDescription,
  CardMedia,
  CardTitle,
} from '../../../lib/ui/card';
import { Skeleton } from '../../../lib/ui/skeleton';
import { editionCountParts } from '../../../utils/format';
import {
  covers,
  radius,
  motion,
  sizes,
  spacing,
  typography,
} from '../../../lib/theme/theme';
import type { Book } from '../../../types/book';

/** Space between two tiles. */
const tileGap = spacing.md + spacing.xxs; // 14
/** Space between the cover and the title: the shelf, then a gap. */
const coverGap = sizes.shelf + spacing.sm; // 16
/** The shelf starts a little before the first cover and ends a little after the last one. */
const shelfInset = spacing.screen - (spacing.sm + spacing.xxs); // 14

/** The name drawn on a cover: the last word of the author, for example "Austen" for "Jane Austen". */
function coverName(author: string | undefined): string | undefined {
  const words = author?.trim().split(/\s+/);
  return words?.[words.length - 1];
}

/**
 * A row that scrolls sideways, with the screen margin on both sides and the gray shelf under the
 * covers, from the first tile to the last.
 */
function ShelfRow({ count, children }: { count: number; children: ReactNode }) {
  // The layout engine does not give the row the width of its tiles: without a width, the row is
  // as wide as the viewport and does not scroll.
  const width =
    2 * spacing.screen +
    count * covers.medium.width +
    Math.max(0, count - 1) * tileGap;
  return (
    <ScrollView
      layout={{ flex: 0, flexDirection: 'row' }}
      showsHorizontalScrollIndicator={false}
      contentInsetAdjustmentBehavior="never"
    >
      <ScrollViewContent
        layout={{
          flexDirection: 'row',
          flexShrink: 0,
          width,
          gap: tileGap,
          paddingHorizontal: spacing.screen,
        }}
      >
        {children}
        {/* Last, so it takes no gap. It lies under the covers, above the titles. */}
        <Shelf
          layout={{
            position: 'absolute',
            top: covers.medium.height,
            left: shelfInset,
            right: shelfInset,
          }}
        />
      </ScrollViewContent>
    </ScrollView>
  );
}

interface BookTileProps {
  book: Book;
  onPress: () => void;
}

/** One book of the carousel: the cover on the shelf, the title, the author and the edition count. */
function BookTile({ book, onPress }: BookTileProps) {
  const editions =
    book.editionCount === undefined
      ? undefined
      : editionCountParts(book.editionCount);
  return (
    <Card
      onPress={onPress}
      pressOpacity={motion.pressOpacity}
      layout={{ width: covers.medium.width, gap: coverGap }}
    >
      <CardMedia>
        <BookCover
          workId={book.workId}
          title={book.title}
          coverId={book.coverId}
          author={coverName(book.author)}
          size="medium"
          onShelf
        />
      </CardMedia>
      <CardContent>
        <CardTitle numberOfLines={1}>{book.title}</CardTitle>
        {book.author !== undefined && (
          <CardDescription numberOfLines={1}>{book.author}</CardDescription>
        )}
        {editions !== undefined && (
          <CardDescription numberOfLines={1}>
            {`${editions.value} ${editions.label}`}
          </CardDescription>
        )}
      </CardContent>
    </Card>
  );
}

export interface BookCarouselProps {
  books: Book[];
  onPressBook: (book: Book) => void;
}

/** The "Most published" carousel: the tiles on one shelf, in ranking order. */
export function BookCarousel({ books, onPressBook }: BookCarouselProps) {
  return (
    <ShelfRow count={books.length}>
      {books.map((book) => (
        <BookTile
          key={book.workId}
          book={book}
          onPress={() => onPressBook(book)}
        />
      ))}
    </ShelfRow>
  );
}

/** One line of text: a pill as tall as the font size of that line. */
function Line({ height, width }: { height: number; width: `${number}%` }) {
  return (
    <Skeleton width={width} height={height} radius={radius.full(height)} />
  );
}

/** Number of placeholder tiles: more than the screen shows. */
const skeletonTiles = 4;

/** Loading placeholder of the carousel: tiles of the same size, on the same shelf. */
export function BookCarouselSkeleton() {
  return (
    <ShelfRow count={skeletonTiles}>
      {Array.from({ length: skeletonTiles }, (_, index) => (
        <View
          key={index}
          layout={{
            flexDirection: 'column',
            width: covers.medium.width,
            gap: coverGap,
          }}
        >
          <Skeleton
            width={covers.medium.width}
            height={covers.medium.height}
            radius={covers.radius}
            style={{ maskedCorners: ['topLeft', 'topRight'] }}
          />
          <View layout={{ flexDirection: 'column', gap: spacing.sm }}>
            <Line height={typography.bodyStrong.fontSize} width="90%" />
            <Line height={typography.secondary.fontSize} width="70%" />
            <Line height={typography.secondary.fontSize} width="60%" />
          </View>
        </View>
      ))}
    </ShelfRow>
  );
}
