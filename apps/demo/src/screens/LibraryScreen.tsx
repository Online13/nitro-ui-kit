import { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  ScrollViewContent,
  TapGestureRecognizer,
  Text,
  View,
} from 'nitro-ui-renderer';
import { useNavigation } from 'nitro-ui-navigation';
import { loadBooks, type Book } from '../data/books';
import type { Navigation } from '../navigation';
import { spacing, useTheme } from '../theme/theme';

/** Home screen: the books of the library. A tap opens Detail. */
export function LibraryScreen() {
  const navigation = useNavigation<Navigation>();
  const theme = useTheme();
  const [books, setBooks] = useState<Book[] | null>(null);

  useEffect(() => {
    let active = true;
    loadBooks().then((loaded) => {
      if (active) setBooks(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      {books === null ? (
        <Text color={theme.text} layout={{ padding: spacing.screen }}>
          Loading…
        </Text>
      ) : (
        <ScrollView layout={{ flex: 1 }}>
          <ScrollViewContent layout={{ padding: spacing.screen }}>
            {books.map((book) => (
              <BookRow
                key={book.id}
                book={book}
                onPress={() => navigation.push('Detail', { bookId: book.id })}
              />
            ))}
          </ScrollViewContent>
        </ScrollView>
      )}
    </View>
  );
}

function BookRow({ book, onPress }: { book: Book; onPress: () => void }) {
  const theme = useTheme();
  const tap = useMemo(() => {
    const recognizer = new TapGestureRecognizer();
    recognizer.onTap = onPress;
    return recognizer;
  }, [onPress]);
  return (
    <Text
      color={theme.text}
      layout={{ paddingVertical: spacing.md }}
      gestureRecognizers={[tap]}
    >
      {book.title}
    </Text>
  );
}
