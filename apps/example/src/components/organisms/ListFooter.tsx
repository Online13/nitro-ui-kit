import { View } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';
import { BookRowSkeleton } from '../molecules/BookRowSkeleton';
import { Button, ButtonText } from '../../lib/ui/button';
import { Text } from '../../lib/ui/text';

export interface ListFooterProps {
  /** `loadingMore` of `usePagedList`. */
  loadingMore: boolean;
  /** `loadMoreError` of `usePagedList`. */
  loadMoreError?: unknown;
  /** `hasMore` of `usePagedList`. */
  hasMore: boolean;
  /** Retries the failed page: pass `loadMore` of `usePagedList`. */
  onRetry: () => void;
}

/**
 * Footer of a paginated book list: a `BookRowSkeleton` while the next page loads, a short error
 * with "Try again" when it failed, nothing otherwise. The rows already loaded stay above it.
 */
export function ListFooter({
  loadingMore,
  loadMoreError,
  hasMore,
  onRetry,
}: ListFooterProps) {
  if (loadingMore) return <BookRowSkeleton />;
  if (loadMoreError === undefined || !hasMore) return null;
  return (
    <View
      layout={{
        flexDirection: 'column',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.screen,
        paddingVertical: spacing.lg,
      }}
    >
      <Text variant="secondary" textAlign="center">
        Couldn't load more books.
      </Text>
      <Button variant="contained" size="small" onPress={onRetry}>
        <ButtonText>Try again</ButtonText>
      </Button>
    </View>
  );
}
