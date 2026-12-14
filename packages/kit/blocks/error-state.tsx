import type { ViewProps } from 'nitro-ui-renderer';
import { sizes, useTheme } from '@kit/theme/theme';
import type { IconSource } from '@kit/theme/types';
import { Button, ButtonText } from '@kit/components/button';
import { Icon } from '@kit/components/icon';
import {
  StateView,
  StateViewActions,
  StateViewDescription,
  StateViewMedia,
  StateViewTitle,
} from '@kit/components/state-view';

export interface ErrorStateProps {
  /** Sends the failed request again. "Try again" calls it. */
  onRetry: () => void;
  /** Default: "Something went wrong". */
  title?: string;
  /** Default: "The content couldn't be loaded. Check your connection, then try again." */
  description?: string;
  /** Icon above the title, in `onMuted`. Default: none. */
  icon?: IconSource;
  /** Merged into the `StateView` layout. */
  layout?: ViewProps['layout'];
}

/** A `StateView` for a view that failed to load, with a "Try again" button. */
export function ErrorState({
  onRetry,
  title = 'Something went wrong',
  description = "The content couldn't be loaded. Check your connection, then try again.",
  icon,
  layout,
}: ErrorStateProps) {
  const theme = useTheme();
  return (
    <StateView layout={layout}>
      {icon !== undefined && (
        <StateViewMedia>
          <Icon source={icon} size={sizes.icon * 2} color={theme.onMuted} />
        </StateViewMedia>
      )}
      <StateViewTitle>{title}</StateViewTitle>
      <StateViewDescription>{description}</StateViewDescription>
      <StateViewActions>
        <Button onPress={onRetry}>
          <ButtonText>Try again</ButtonText>
        </Button>
      </StateViewActions>
    </StateView>
  );
}
