import type { ViewProps } from 'nitro-ui-renderer';
import { icons } from '../../assets/icons';
import { sizes, spacing } from '../../lib/theme/theme';
import { Button, ButtonText } from '../../lib/ui/button';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from '../../lib/ui/empty-state';
import { Icon } from '../../lib/ui/icon';
import { useRootNavigation } from '../../routes/hooks/useRootNavigation';
import { routes } from '../../routes/route-names';

export interface NetworkErrorProps {
  /** Sends the failed request again, for example the `retry` of `useRequest` or `usePagedList`. */
  onRetry: () => void;
  /** Merged into the `EmptyState` layout. It fills the free space by default. */
  layout?: ViewProps['layout'];
}

/**
 * The error state shown when Open Library cannot be reached (`error.isUnreachable`). It fills the
 * space the screen gives it, below the screen's own header: it draws no header and no back button.
 * "View my favorites" goes back to the tabs and opens Favorites, which needs no network.
 */
export function NetworkError({ onRetry, layout }: NetworkErrorProps) {
  const navigation = useRootNavigation();
  return (
    <EmptyState layout={layout}>
      <EmptyStateMedia layout={{ marginBottom: spacing.lg }}>
        <Icon source={icons.noNetwork} size={sizes.iconLarge} />
      </EmptyStateMedia>
      <EmptyStateTitle>The catalog isn't responding</EmptyStateTitle>
      <EmptyStateDescription>
        Open Library can't be reached right now. Check your connection, then try
        again.
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button onPress={onRetry} layout={{ paddingHorizontal: spacing.xl }}>
          <ButtonText>Try again</ButtonText>
        </Button>
        <Button
          variant="link"
          color="accent"
          onPress={() =>
            navigation.popTo(routes.TABS, { screen: routes.FAVORITES })
          }
        >
          <ButtonText>View my favorites</ButtonText>
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
