import { View, type LayoutLength } from 'nitro-ui-renderer';
import { formatCount, languageName } from '../../data/format';
import type { EditionDetails } from '../../data/types';
import { Button, ButtonText } from '../../components/ui/button';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
} from '../../components/ui/empty-state';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
} from '../../components/ui/item';
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '../../components/ui/section-header';
import { Skeleton } from '../../components/ui/skeleton';
import { Text } from '../../components/ui/text';
import {
  radius,
  sizes,
  spacing,
  typography,
  useTheme,
} from '../../theme/theme';
import type { ReactNode } from 'react';

/** Height of a `big` Chip: the label line, its padding and its border. */
const chipHeight =
  typography.bodyStrong.lineHeight + 2 * spacing.md + 2 * sizes.hairline;

/** A section of the page: a `SectionHeader`, then its content. */
export function Section({
  title,
  caption,
  children,
}: {
  title: string;
  caption?: string;
  children: ReactNode;
}) {
  return (
    <View layout={{ flexDirection: 'column', gap: spacing.md }}>
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle>{title}</SectionHeaderTitle>
          {caption !== undefined && (
            <SectionHeaderDescription>{caption}</SectionHeaderDescription>
          )}
        </SectionHeaderContent>
      </SectionHeader>
      {children}
    </View>
  );
}

/** One line of text: a pill as tall as the font size of that line. */
export function LineSkeleton({
  fontSize,
  width,
}: {
  fontSize: number;
  width: LayoutLength;
}) {
  return (
    <Skeleton width={width} height={fontSize} radius={radius.full(fontSize)} />
  );
}

/** Loading summary: four body lines, the last one shorter. */
export function SummarySkeleton() {
  const line = typography.body;
  return (
    <View
      layout={{
        flexDirection: 'column',
        // The gap of the paragraph lines.
        gap: line.lineHeight - line.fontSize,
      }}
    >
      {(['100%', '100%', '100%', '60%'] as const).map((width, index) => (
        <LineSkeleton key={index} fontSize={line.fontSize} width={width} />
      ))}
    </View>
  );
}

/** Loading subjects: three chip-shaped blocks. */
export function SubjectsSkeleton() {
  return (
    <View layout={{ flexDirection: 'row', gap: spacing.sm }}>
      {(['38%', '26%', '24%'] as const).map((width, index) => (
        <Skeleton
          key={index}
          width={width}
          height={chipHeight}
          radius={radius.control(chipHeight)}
        />
      ))}
    </View>
  );
}

/** The labels of the edition card, in order. */
const editionLabels = ['Publisher', 'Language', 'Pages', 'ISBN'] as const;

/** The card of the edition rows. Its padding insets the separators. */
function EditionGroup({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <ItemGroup
      layout={{ paddingHorizontal: spacing.lg }}
      style={{ background: theme.surface }}
    >
      {children}
    </ItemGroup>
  );
}

/** The rows of the edition that has a value. Empty when it has none. */
export function editionRows(
  edition: EditionDetails,
): { label: (typeof editionLabels)[number]; value: string }[] {
  const language = edition.languageCodes?.[0];
  // Raw ISBN, as Open Library sends it: without hyphens.
  const isbn = edition.isbn13?.[0] ?? edition.isbn10?.[0];
  const values: Record<(typeof editionLabels)[number], string | undefined> = {
    Publisher: edition.publishers?.[0],
    Language: language === undefined ? undefined : languageName(language),
    Pages:
      edition.numberOfPages === undefined || edition.numberOfPages <= 0
        ? undefined
        : formatCount(edition.numberOfPages),
    ISBN: isbn,
  };
  return editionLabels.flatMap((label) => {
    const value = values[label];
    return value === undefined ? [] : [{ label, value }];
  });
}

/** Publisher, Language, Pages and ISBN of one edition: the rows that have a value. */
export function EditionCard({
  rows,
}: {
  rows: ReturnType<typeof editionRows>;
}) {
  return (
    <EditionGroup>
      {rows.map((row) => (
        <Item key={row.label} layout={{ paddingHorizontal: 0 }}>
          <ItemContent>
            <Text color="secondary" numberOfLines={1}>
              {row.label}
            </Text>
          </ItemContent>
          <ItemActions layout={{ flexShrink: 1, maxWidth: '65%' }}>
            <Text textAlign="end" numberOfLines={2}>
              {row.value}
            </Text>
          </ItemActions>
        </Item>
      ))}
    </EditionGroup>
  );
}

/** Loading edition: the card with its four labels, and a block for each value. */
export function EditionSkeleton() {
  const line = typography.body;
  return (
    <EditionGroup>
      {editionLabels.map((label) => (
        <Item key={label} layout={{ paddingHorizontal: 0 }}>
          <ItemContent>
            <Text color="secondary" numberOfLines={1}>
              {label}
            </Text>
          </ItemContent>
          <ItemActions
            layout={{
              flex: 1,
              height: line.lineHeight,
              justifyContent: 'flex-end',
            }}
          >
            <LineSkeleton fontSize={line.fontSize} width="70%" />
          </ItemActions>
        </Item>
      ))}
    </EditionGroup>
  );
}

/** A section that failed to load: what is missing, and its own "Try again". */
export function SectionError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <EmptyState
      layout={{
        flex: 0,
        paddingHorizontal: 0,
        paddingVertical: spacing.lg,
      }}
    >
      <EmptyStateDescription layout={{ marginTop: 0 }}>
        {message}
      </EmptyStateDescription>
      <EmptyStateActions layout={{ marginTop: spacing.md }}>
        <Button
          variant="contained"
          color="secondary"
          size="small"
          onPress={onRetry}
        >
          <ButtonText>Try again</ButtonText>
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
