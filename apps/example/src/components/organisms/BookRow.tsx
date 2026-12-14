import {
  authorYearLine,
  editionCountParts,
  firstPublishedLine,
} from '../../utils/format';
import { covers, motion, spacing } from '../../lib/theme/theme';
import { BookCover } from '../atoms/BookCover';
import { FavoriteButton } from '../../services/favorites/components/FavoriteButton';
import { MetricLine } from '../molecules/MetricLine';
import { RatingLine } from '../molecules/RatingLine';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '../../lib/ui/item';
import type { Book } from '../../types/book';

/**
 * `estimatedItemSize` of a `List` whose rows are mostly `BookRow`: the height of a row (the small
 * cover and the row padding), plus half a point.
 *
 * The half point is on purpose. On iOS, the list does not record the height of a row that is
 * exactly as tall as the estimate. When other rows have another height (a header, a summary),
 * it then places the unrecorded rows with the average height of the recorded ones, and the book
 * rows overlap. A row height is a whole number of points, so it never equals this estimate.
 */
export const BOOK_ROW_ESTIMATE = covers.small.height + 2 * spacing.sm + 0.5;

export interface BookRowProps {
  /** A search result or a snapshot. The heart saves this book. */
  book: Book;
  /** Opens the book. */
  onPress: () => void;
  /**
   * Second line. `author-year`: "Frank Herbert · 1965". `first-published`: "First published in
   * 1965". A missing field is left out; with nothing to show, there is no line. Default: 'author-year'.
   */
  description?: 'author-year' | 'first-published';
  /**
   * Third line. `rating`: the `RatingLine`, or "No ratings yet". `editions`: "**1,900** editions",
   * left out without an edition count. `none`: no line. Default: 'rating'.
   */
  metric?: 'rating' | 'editions' | 'none';
}

/**
 * One book in a list: the small typographic cover, the title on up to two lines, the description,
 * the metric line and the heart. The row has the screen margin on both sides. Pressed, it dims
 * and scales as the book cards do.
 */
export function BookRow({
  book,
  onPress,
  description = 'author-year',
  metric = 'rating',
}: BookRowProps) {
  const descriptionText =
    description === 'author-year'
      ? authorYearLine(book.author, book.firstPublishYear)
      : firstPublishedLine(book.firstPublishYear);
  const editions =
    book.editionCount === undefined
      ? undefined
      : editionCountParts(book.editionCount);
  return (
    <Item
      onPress={onPress}
      pressScale={motion.pressScale}
      pressOpacity={motion.pressOpacity}
      layout={{
        paddingHorizontal: spacing.screen,
        paddingVertical: spacing.sm,
        gap: spacing.md + spacing.xxs,
      }}
    >
      <ItemMedia>
        <BookCover
          workId={book.workId}
          title={book.title}
          coverId={book.coverId}
          size="small"
        />
      </ItemMedia>
      <ItemContent>
        <ItemTitle numberOfLines={2}>{book.title}</ItemTitle>
        {descriptionText !== undefined && (
          <ItemDescription numberOfLines={1}>{descriptionText}</ItemDescription>
        )}
        {metric === 'rating' && (
          <RatingLine average={book.ratingsAverage} count={book.ratingsCount} />
        )}
        {metric === 'editions' && editions !== undefined && (
          <MetricLine value={editions.value} label={editions.label} />
        )}
      </ItemContent>
      <ItemActions>
        <FavoriteButton book={book} />
      </ItemActions>
    </Item>
  );
}
