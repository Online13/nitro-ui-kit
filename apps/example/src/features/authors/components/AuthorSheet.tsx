import { useRef, useState, type ReactNode, type Ref } from 'react';
import { ScrollView, ScrollViewContent, View } from 'nitro-ui-renderer';
import { BookCover } from '../../../components/atoms/BookCover';
import { BookRowSkeleton } from '../../../components/molecules/BookRowSkeleton';
import { RatingLine } from '../../../components/molecules/RatingLine';
import { BookRow } from '../../../components/organisms/BookRow';
import { Avatar } from '../../../lib/ui/avatar';
import {
  BottomSheet,
  BottomSheetBackdrop,
  BottomSheetContent,
  BottomSheetHandle,
  BottomSheetPage,
  BottomSheetStack,
  useBottomSheet,
  useBottomSheetStack,
  type BottomSheetRef,
} from '../../../lib/ui/bottom-sheet';
import { Button, ButtonText } from '../../../lib/ui/button';
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '../../../lib/ui/section-header';
import { Skeleton } from '../../../lib/ui/skeleton';
import { Text } from '../../../lib/ui/text';
import { Title } from '../../../lib/ui/title';
import { radius, sizes, spacing, typography } from '../../../lib/theme/theme';
import { useRootNavigation } from '../../../routes/hooks/useRootNavigation';
import { routes } from '../../../routes/route-names';
import { useAuthorPhotoImage } from '../../../services/api/hooks/useCoverImage';
import { FavoriteButton } from '../../../services/favorites/components/FavoriteButton';
import type { Book } from '../../../types/book';
import { firstPublishedLine } from '../../../utils/format';
import { LineSkeleton } from '../../books/components/BookDetailsParts';
import { useAuthorBooks } from '../../books/hooks/useBookLists';
import { useAuthorProfile } from '../hooks/useAuthorProfile';
import { initialsOf } from '../utils/format';
import { WorksMessage } from './AuthorStates';

/** The books the sheet shows at most: the full list is on Author profile. */
const MAX_BOOKS = 5;

/** The names of the pages of the sheet. */
const pages = { AUTHOR: 'author', BOOK: 'book' } as const;

export interface AuthorSheetProps {
  /** `open()` shows the sheet on the author page. */
  ref: Ref<BottomSheetRef>;
  authorId: string;
  /** Known by the previous screen: shown while the profile loads. */
  name?: string;
}

/**
 * A `BottomSheet` with the author of a book: the photo, the name and the first books. A press on a
 * book goes to a second page of the sheet, with its cover, its title, its rating and its heart;
 * the back action returns to the author. `Open`, on either page, closes the sheet and then pushes
 * the full screen: Author profile, or Book details of that book.
 */
export function AuthorSheet({ ref, authorId, name }: AuthorSheetProps) {
  const navigation = useRootNavigation();
  const [book, setBook] = useState<Book>();
  // The screen `Open` asked for. It is pushed once the sheet has left the screen.
  const pending = useRef<() => void>(undefined);

  const openAuthor = () => {
    pending.current = () =>
      navigation.push(routes.AUTHOR_PROFILE, { authorId, name });
  };
  const openBook = (opened: Book) => {
    pending.current = () =>
      navigation.push(routes.BOOK_DETAILS, {
        workId: opened.workId,
        snapshot: opened,
      });
  };

  return (
    <BottomSheet
      ref={ref}
      onDismiss={() => {
        const push = pending.current;
        pending.current = undefined;
        push?.();
      }}
    >
      <BottomSheetBackdrop />
      <BottomSheetContent>
        <BottomSheetHandle />
        <BottomSheetStack initialPage={pages.AUTHOR}>
          <BottomSheetPage name={pages.AUTHOR}>
            <AuthorPage
              authorId={authorId}
              knownName={name}
              onBook={setBook}
              onOpen={openAuthor}
            />
          </BottomSheetPage>
          <BottomSheetPage name={pages.BOOK}>
            {book !== undefined && (
              <BookPage book={book} onOpen={() => openBook(book)} />
            )}
          </BottomSheetPage>
        </BottomSheetStack>
      </BottomSheetContent>
    </BottomSheet>
  );
}

/** "Open": calls `onPress`, then closes the sheet. */
function OpenButton({ onPress }: { onPress: () => void }) {
  const { close } = useBottomSheet();
  return (
    <Button
      size="small"
      onPress={() => {
        onPress();
        close();
      }}
    >
      <ButtonText>Open</ButtonText>
    </Button>
  );
}

/** The top row of a page: what is on the left, then `Open` on the right. */
function PageHeader({
  children,
  onOpen,
}: {
  children: ReactNode;
  onOpen: () => void;
}) {
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.screen,
        paddingBottom: spacing.sm,
      }}
    >
      <View
        layout={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        {children}
      </View>
      <OpenButton onPress={onOpen} />
    </View>
  );
}

/**
 * The first page: the photo, the name and the years of the author, then the first books, in a
 * list that scrolls inside the sheet when it is taller than the room. The profile and the books
 * load on their own, with placeholders.
 */
function AuthorPage({
  authorId,
  knownName,
  onBook,
  onOpen,
}: {
  authorId: string;
  knownName?: string;
  /** A press on a book: `onBook` gets it, then the book page opens. */
  onBook: (book: Book) => void;
  onOpen: () => void;
}) {
  const { push } = useBottomSheetStack();
  const author = useAuthorProfile(authorId);
  const works = useAuthorBooks(authorId);
  const profile = author.data;
  const loading = author.status === 'idle' || author.status === 'loading';
  const name = profile?.name ?? knownName;
  const photo = useAuthorPhotoImage(profile?.photoId);

  let books;
  if (works.status === 'idle' || works.status === 'loading') {
    books = <BookRowSkeleton count={MAX_BOOKS} />;
  } else if (works.status === 'error') {
    books = (
      <WorksMessage
        data={{
          kind: 'error',
          unreachable: works.error?.isUnreachable ?? false,
        }}
        onRetry={works.retry}
      />
    );
  } else if (works.items.length === 0) {
    books = <WorksMessage data={{ kind: 'empty' }} onRetry={works.retry} />;
  } else {
    books = works.items.slice(0, MAX_BOOKS).map((book) => (
      <BookRow
        key={book.workId}
        book={book}
        menu={false}
        description="first-published"
        onPress={() => {
          onBook(book);
          push(pages.BOOK);
        }}
      />
    ));
  }

  return (
    <>
      <PageHeader onOpen={onOpen}>
        {name === undefined && loading ? (
          <Skeleton
            width={sizes.hitTarget}
            height={sizes.hitTarget}
            radius={radius.full(sizes.hitTarget)}
          />
        ) : (
          <Avatar
            source={photo}
            fallback={name === undefined ? undefined : initialsOf(name)}
          />
        )}
        <View layout={{ flex: 1, flexDirection: 'column', gap: spacing.xxs }}>
          {name !== undefined ? (
            <Title numberOfLines={2}>{name}</Title>
          ) : loading ? (
            <LineSkeleton fontSize={typography.heading.fontSize} width="70%" />
          ) : (
            <Title>Unknown author</Title>
          )}
          {loading ? (
            <LineSkeleton
              fontSize={typography.secondary.fontSize}
              width="40%"
            />
          ) : (
            profile?.years !== undefined && (
              <Text variant="secondary" numberOfLines={1}>
                {profile.years}
              </Text>
            )
          )}
        </View>
      </PageHeader>
      <ScrollView
        layout={{ flex: 0, flexShrink: 1 }}
        contentInsetAdjustmentBehavior="never"
      >
        <ScrollViewContent
          layout={{ flexDirection: 'column', paddingBottom: spacing.lg }}
        >
          <SectionHeader
            layout={{
              paddingHorizontal: spacing.screen,
              paddingTop: spacing.md,
              paddingBottom: spacing.xs,
            }}
          >
            <SectionHeaderContent>
              <SectionHeaderTitle>Books</SectionHeaderTitle>
            </SectionHeaderContent>
          </SectionHeader>
          {books}
        </ScrollViewContent>
      </ScrollView>
    </>
  );
}

/** The second page: `Back`, `Open`, then the cover, the title, the year, the rating and the heart. */
function BookPage({ book, onOpen }: { book: Book; onOpen: () => void }) {
  const { pop } = useBottomSheetStack();
  const year = firstPublishedLine(book.firstPublishYear);
  return (
    <>
      <PageHeader onOpen={onOpen}>
        <Button variant="outline" size="small" onPress={pop}>
          <ButtonText>Back</ButtonText>
        </Button>
      </PageHeader>
      <View
        layout={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: spacing.lg,
          paddingHorizontal: spacing.screen,
          paddingTop: spacing.md,
          paddingBottom: spacing.xl,
        }}
      >
        <BookCover
          workId={book.workId}
          title={book.title}
          coverId={book.coverId}
          author={book.author}
          size="medium"
        />
        <View
          layout={{
            flex: 1,
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: spacing.sm,
          }}
        >
          <Title size="medium" numberOfLines={3}>
            {book.title}
          </Title>
          {year !== undefined && <Text variant="secondary">{year}</Text>}
          <RatingLine average={book.ratingsAverage} count={book.ratingsCount} />
          <FavoriteButton book={book} />
        </View>
      </View>
    </>
  );
}
