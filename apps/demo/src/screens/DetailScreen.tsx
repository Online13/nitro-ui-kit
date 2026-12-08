import { useEffect, useRef, useState } from 'react';
import { Linking } from 'nitro-ui-core';
import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import {
  AppBar,
  AppBarAction,
  AppBarBackButton,
} from '../components/ui/app-bar';
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
} from '../components/ui/button';
import { Chip } from '../components/ui/chip';
import { IconButton } from '../components/ui/icon-button';
import { Text } from '../components/ui/text';
import { Title } from '../components/ui/title';
import { addBook, getBook, isBookAdded, type Book } from '../data/books';
import { icons } from '../icons';
import type { Routes } from '../navigation';
import { spacing, useTheme } from '../theme/theme';

type AddStatus = 'idle' | 'adding' | 'added';

/** Detail of a book, opened from a library row. */
export function DetailScreen({
  route,
}: {
  route: { params: Routes['Detail'] };
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const book = getBook(route.params.bookId);

  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <AppBar insetTop={insets.top}>
        <AppBarBackButton icon={icons.back} />
        {book !== undefined && (
          <AppBarAction>
            <IconButton icon={icons.share} onPress={() => shareBook(book)} />
          </AppBarAction>
        )}
      </AppBar>
      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
        <ScrollViewContent
          layout={{
            gap: spacing.lg,
            paddingHorizontal: spacing.screen,
            paddingTop: spacing.sm,
            paddingBottom: insets.bottom + spacing.xl,
          }}
        >
          {book === undefined ? (
            <Text>This book is not in the library.</Text>
          ) : (
            <BookDetail book={book} />
          )}
        </ScrollViewContent>
      </ScrollView>
    </View>
  );
}

function BookDetail({ book }: { book: Book }) {
  const [status, setStatus] = useState<AddStatus>(() =>
    isBookAdded(book.id) ? 'added' : 'idle',
  );
  // Leaving the screen while adding must not update it after it unmounts.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const add = () => {
    setStatus('adding');
    addBook(book.id).then(() => {
      if (mounted.current) setStatus('added');
    });
  };

  return (
    <>
      <View layout={{ gap: spacing.xs }}>
        <Title size="large">{book.title}</Title>
        <Text variant="secondary">{`${book.author}, ${book.year}`}</Text>
      </View>
      <View
        layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}
      >
        {book.tags.map((tag) => (
          <Chip key={tag} label={tag} />
        ))}
      </View>
      <Text>{book.description}</Text>
      <Button onPress={add} disabled={status !== 'idle'}>
        {status === 'adding' ? (
          <ButtonSpinner />
        ) : (
          <ButtonIcon source={status === 'added' ? icons.check : icons.add} />
        )}
        <ButtonText>{status === 'added' ? 'Added' : 'Add'}</ButtonText>
      </Button>
    </>
  );
}

/**
 * NitroUI has no share sheet: the share action opens a new email with the book, through
 * `Linking`. It does nothing when no app handles `mailto:` URLs.
 */
function shareBook(book: Book) {
  const subject = encodeURIComponent(book.title);
  const body = encodeURIComponent(`${book.title}, by ${book.author}`);
  Linking.openURL(`mailto:?subject=${subject}&body=${body}`).catch((error) =>
    console.warn('No app can share the book', error),
  );
}
