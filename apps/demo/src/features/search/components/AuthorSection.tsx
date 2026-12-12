import { View, type ViewProps } from 'nitro-ui-renderer';
import { Avatar } from '../../../lib/ui/avatar';
import { Button, ButtonText } from '../../../lib/ui/button';
import { Icon } from '../../../lib/ui/icon';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '../../../lib/ui/item';
import { Text } from '../../../lib/ui/text';
import { icons } from '../../../assets/icons';
import { spacing, useTheme } from '../../../lib/theme/theme';
import { useRootNavigation } from '../../../routes/hooks/useRootNavigation';
import type { RequestState } from '../../../types/request';
import type { AuthorMatch } from '../types';
import { routes } from '../../../routes/route-names';

/** "FH" for "Frank Herbert": the first letters of the first and last words. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.charAt(0) ?? '';
  const last = words.length > 1 ? words[words.length - 1]!.charAt(0) : '';
  return `${first}${last}`.toUpperCase();
}

/**
 * The first author that `/search/authors.json` returns for the typed text. Its ranking is loose,
 * so the card says "Author" and nothing more: it does not claim to be the author of the books.
 */
export function AuthorCard({ author }: { author: AuthorMatch }) {
  const theme = useTheme();
  const navigation = useRootNavigation();
  return (
    <ItemGroup style={{ background: theme.surface }}>
      <Item
        onPress={() =>
          navigation.push(routes.AUTHOR_PROFILE, {
            authorId: author.authorId,
            name: author.name,
          })
        }
        layout={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}
      >
        <ItemMedia>
          <Avatar fallback={initials(author.name)} />
        </ItemMedia>
        <ItemContent>
          <ItemTitle numberOfLines={1}>{author.name}</ItemTitle>
          <ItemDescription numberOfLines={1}>Author</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Icon source={icons.chevronForward} color={theme.text} />
        </ItemActions>
      </Item>
    </ItemGroup>
  );
}

/** The author request failed: a short line with its own retry. The books stay. */
export function AuthorRetry({ onRetry }: { onRetry: () => void }) {
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.md,
      }}
    >
      <Text variant="secondary" numberOfLines={1} layout={{ flex: 1 }}>
        Couldn't load the matching author.
      </Text>
      <Button variant="link" color="accent" onPress={onRetry}>
        <ButtonText>Try again</ButtonText>
      </Button>
    </View>
  );
}

export interface AuthorSectionProps {
  /** The author request of Search. */
  authors: RequestState<AuthorMatch[]>;
  /** Merged into the section layout. It has the screen margin on both sides. */
  layout?: ViewProps['layout'];
}

/**
 * The author card slot, outside the result list (while the books load, or above an empty result):
 * the card, its retry line, or nothing while it loads or when no author matches.
 */
export function AuthorSection({ authors, layout }: AuthorSectionProps) {
  const author = authors.data?.[0];
  if (authors.status === 'error') {
    return (
      <View layout={{ paddingHorizontal: spacing.screen, ...layout }}>
        <AuthorRetry onRetry={authors.retry} />
      </View>
    );
  }
  if (authors.status !== 'success' || author === undefined) return null;
  return (
    <View layout={{ paddingHorizontal: spacing.screen, ...layout }}>
      <AuthorCard author={author} />
    </View>
  );
}
