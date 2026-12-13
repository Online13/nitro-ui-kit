import { View } from 'nitro-ui-renderer';
import { ListFooter } from '../../../components/organisms/ListFooter';
import { spacing } from '../../../lib/theme/theme';
import { Button, ButtonSpinner, ButtonText } from '../../../lib/ui/button';
import type { RequestError } from '../../../types/request';

export interface LoadMoreFooterProps {
  /** `loadingMore` of `usePagedBooks`. */
  loadingMore: boolean;
  /** `loadMoreError` of `usePagedBooks`. */
  loadMoreError: RequestError | undefined;
  /** `loadMore` of `usePagedBooks`: loads the next page, or retries a failed one. */
  onLoadMore: () => void;
}

/**
 * End of the List screen while there are more books: the full-width "Load more" pill. It shows
 * a spinner and is disabled while the next page loads. A failed page shows the `ListFooter`
 * error with "Try again" in its place; the books already loaded stay above it.
 */
export function LoadMoreFooter({
  loadingMore,
  loadMoreError,
  onLoadMore,
}: LoadMoreFooterProps) {
  if (loadMoreError !== undefined && !loadingMore) {
    return (
      <ListFooter
        loadingMore={false}
        loadMoreError={loadMoreError}
        hasMore
        onRetry={onLoadMore}
      />
    );
  }
  return (
    <View
      layout={{
        flexDirection: 'column',
        paddingHorizontal: spacing.screen,
        paddingTop: spacing.lg,
      }}
    >
      <Button
        variant="contained"
        size="big"
        disabled={loadingMore}
        onPress={onLoadMore}
      >
        {loadingMore ? <ButtonSpinner /> : <ButtonText>Load more</ButtonText>}
      </Button>
    </View>
  );
}
