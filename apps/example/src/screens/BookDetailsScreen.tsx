import { useRef, type ReactNode } from 'react';
import {
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { BookCover } from '../components/atoms/BookCover';
import { FavoriteButton } from '../services/favorites/components/FavoriteButton';
import { NetworkError } from '../components/organisms/NetworkError';
import { RatingLine } from '../components/molecules/RatingLine';
import { Shelf } from '../components/atoms/Shelf';
import { AppBar, AppBarActions, AppBarBackButton } from '../lib/ui/app-bar';
import type { BottomSheetRef } from '../lib/ui/bottom-sheet';
import { Button, ButtonIcon, ButtonText } from '../lib/ui/button';
import { Chip } from '../lib/ui/chip';
import {
  StateView,
  StateViewActions,
  StateViewDescription,
  StateViewTitle,
} from '../lib/ui/state-view';
import { Text } from '../lib/ui/text';
import { Title } from '../lib/ui/title';
import { firstPublishedLine } from '../utils/format';
import { icons } from '../assets/icons';
import {
  covers,
  sizes,
  spacing,
  typography,
  useTheme,
} from '../lib/theme/theme';
import {
  EditionCard,
  EditionSkeleton,
  editionRows,
  LineSkeleton,
  Section,
  SectionError,
  SubjectsSkeleton,
  SummarySkeleton,
} from '../features/books/components/BookDetailsParts';
import { useBookDetails } from '../features/books/hooks/useBookDetails';
import { AuthorSheet } from '../features/authors/components/AuthorSheet';
import type { RootScreenProps } from '../routes/types';
import { routes } from '../routes/route-names';

/** The shelf under the large cover: wider than the cover on each side. */
const shelfWidth = covers.large.width + 2 * (spacing.xxl + spacing.xl);

/**
 * Book details: the snapshot of the previous screen at once (cover, title, author, rating, year),
 * then the summary and subjects of the work, and the details of one edition. Each part loads on
 * its own, with its own placeholder and its own retry. A press on the author opens a sheet with the
 * author and their books.
 */
export function BookDetailsScreen({
  route,
  navigation,
}: RootScreenProps<typeof routes.BOOK_DETAILS>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { workId, snapshot } = route.params;
  const details = useBookDetails(snapshot);
  const { book, work } = details;

  const notFound = work.status === 'error' && work.error?.isNotFound === true;
  const workUnreachable =
    work.status === 'error' && work.error?.isUnreachable === true;

  const retryAll = () => {
    work.retry();
    if (details.edition.status === 'error') details.edition.retry();
  };

  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <AppBar insetTop={insets.top}>
        <AppBarBackButton icon={icons.back} />
        <AppBarActions>
          <FavoriteButton book={book} />
        </AppBarActions>
      </AppBar>
      {notFound ? (
        <StateView layout={{ paddingBottom: insets.bottom }}>
          <StateViewTitle>Book not found</StateViewTitle>
          <StateViewDescription>
            Open Library has no record of this book any more. It may have been
            merged with another one or removed.
          </StateViewDescription>
          <StateViewActions>
            <Button
              onPress={() => navigation.goBack()}
              layout={{ paddingHorizontal: spacing.xl }}
            >
              <ButtonText>Go back</ButtonText>
            </Button>
          </StateViewActions>
        </StateView>
      ) : (
        <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
          <ScrollViewContent
            layout={{
              flexDirection: 'column',
              paddingHorizontal: spacing.screen,
              paddingTop: spacing.xl,
              paddingBottom: insets.bottom + spacing.xxl,
              gap: spacing.xl,
            }}
          >
            <View layout={{ flexDirection: 'column', alignItems: 'center' }}>
              <BookCover
                workId={workId}
                title={book.title}
                coverId={book.coverId}
                author={book.author}
                size="large"
                onShelf
              />
              <Shelf layout={{ alignSelf: 'center', width: shelfWidth }} />
            </View>

            <Heading details={details} />

            {workUnreachable ? (
              <NetworkError
                onRetry={retryAll}
                layout={{
                  flex: 0,
                  paddingHorizontal: 0,
                  paddingVertical: spacing.xl,
                }}
              />
            ) : (
              <>
                <WorkSections details={details} navigation={navigation} />
                <EditionSection details={details} />
              </>
            )}
          </ScrollViewContent>
        </ScrollView>
      )}
    </View>
  );
}

type Details = ReturnType<typeof useBookDetails>;
type Navigation = RootScreenProps<typeof routes.BOOK_DETAILS>['navigation'];

/** Title, author link, rating and first publication year. The author link opens `AuthorSheet`. */
function Heading({ details }: { details: Details }) {
  const { book, author, rating, year } = details;
  const authorId = book.authorId;
  const caption = typography.secondary;
  const sheet = useRef<BottomSheetRef>(null);
  return (
    <View layout={{ flexDirection: 'column', gap: spacing.xs }}>
      <View layout={{ flexDirection: 'column', gap: spacing.xxs }}>
        <Title size="medium">{book.title}</Title>
        {author.status === 'loading' && (
          <AuthorLine>
            <LineSkeleton
              fontSize={typography.bodyStrong.fontSize}
              width="45%"
            />
          </AuthorLine>
        )}
        {author.status === 'ready' &&
          author.value !== undefined &&
          (authorId !== undefined ? (
            <>
              <Button
                variant="link"
                color="accent"
                size="small"
                onPress={() => sheet.current?.open()}
                layout={{ alignSelf: 'flex-start' }}
              >
                <ButtonText>{author.value}</ButtonText>
                <ButtonIcon source={icons.chevronForward} />
              </Button>
              <AuthorSheet
                ref={sheet}
                authorId={authorId}
                name={author.value}
              />
            </>
          ) : (
            // No author id yet: the name, without the link.
            <AuthorLine>
              <Text variant="strong" color="accent">
                {author.value}
              </Text>
            </AuthorLine>
          ))}
      </View>
      <View layout={{ flexDirection: 'column', gap: spacing.sm }}>
        {rating.status === 'loading' && (
          <LineSkeleton fontSize={caption.fontSize} width="40%" />
        )}
        {rating.status === 'ready' && rating.value !== undefined && (
          <RatingLine
            average={rating.value?.average}
            count={rating.value?.count}
          />
        )}
        {year.status === 'loading' && (
          <LineSkeleton fontSize={caption.fontSize} width="50%" />
        )}
        {year.status === 'ready' && year.value !== undefined && (
          <Text variant="secondary">{firstPublishedLine(year.value)!}</Text>
        )}
      </View>
    </View>
  );
}

/** A row as tall as the author link, for its placeholder and its plain-text form. */
function AuthorLine({ children }: { children: ReactNode }) {
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: sizes.hitTarget,
      }}
    >
      {children}
    </View>
  );
}

/** Summary and subjects, from `/works/{workId}.json`. */
function WorkSections({
  details,
  navigation,
}: {
  details: Details;
  navigation: Navigation;
}) {
  const { work, subjects } = details;
  if (work.status === 'loading' || work.status === 'idle') {
    return (
      <>
        <Section title="Summary">
          <SummarySkeleton />
        </Section>
        <Section title="Subjects">
          <SubjectsSkeleton />
        </Section>
      </>
    );
  }
  if (work.status === 'error') {
    return (
      <SectionError
        message="The summary and the subjects of this book could not be loaded."
        onRetry={work.retry}
      />
    );
  }
  const description = work.data?.description;
  return (
    <>
      {description !== undefined && (
        <Section title="Summary">
          <Text>{description}</Text>
        </Section>
      )}
      {subjects.length > 0 && (
        <Section title="Subjects">
          <View
            layout={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: spacing.sm,
            }}
          >
            {subjects.map((subject) => (
              <Chip
                key={subject}
                label={subject}
                variant="filled"
                size="large"
                onPress={() =>
                  navigation.push(routes.SUBJECT, {
                    label: subject,
                    subject: subject.toLowerCase(),
                  })
                }
              />
            ))}
          </View>
        </Section>
      )}
    </>
  );
}

const editionCaption =
  'These details describe this edition, not the work as a whole.';

/** One edition: its own placeholder and its own retry. Hidden when there is nothing to show. */
function EditionSection({ details }: { details: Details }) {
  const { edition } = details;
  if (edition.status === 'loading') {
    return (
      <Section title="One edition" caption={editionCaption}>
        <EditionSkeleton />
      </Section>
    );
  }
  if (edition.status === 'error') {
    return (
      <Section title="One edition">
        <SectionError
          message={
            edition.error.isUnreachable
              ? "Open Library can't be reached right now, so the edition details could not be loaded."
              : 'The edition details could not be loaded.'
          }
          onRetry={edition.retry}
        />
      </Section>
    );
  }
  const rows = edition.value === undefined ? [] : editionRows(edition.value);
  if (rows.length === 0) return null;
  return (
    <Section title="One edition" caption={editionCaption}>
      <EditionCard rows={rows} />
    </Section>
  );
}
