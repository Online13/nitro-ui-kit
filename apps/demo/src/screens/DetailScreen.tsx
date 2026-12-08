import { Text, View } from 'nitro-ui-renderer';
import { getBook } from '../data/books';
import type { Routes } from '../navigation';
import { spacing, useTheme } from '../theme/theme';

/** Detail of a book, opened from a library row. */
export function DetailScreen({
  route,
}: {
  route: { params: Routes['Detail'] };
}) {
  const theme = useTheme();
  const book = getBook(route.params.bookId);
  return (
    <View
      layout={{ flex: 1, padding: spacing.screen, gap: spacing.sm }}
      style={{ background: theme.background }}
    >
      <Text color={theme.text} fontSize={24} fontWeight="bold">
        {book?.title ?? 'Book not found'}
      </Text>
      {book !== undefined && <Text color={theme.text}>{book.author}</Text>}
    </View>
  );
}
