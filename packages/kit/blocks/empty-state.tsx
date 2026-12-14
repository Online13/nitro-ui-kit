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

export interface EmptyStateProps {
  /** What is empty, in a few words: "No favorites yet". */
  title: string;
  /** What fills the view, or what to do next. Default: none. */
  description?: string;
  /** Icon above the title, in `onMuted`. Default: none. */
  icon?: IconSource;
  /** A button that leads to the content, such as "Discover books". Default: none. */
  action?: { label: string; onPress: () => void };
  /** Merged into the `StateView` layout. */
  layout?: ViewProps['layout'];
}

/** A `StateView` for a view with nothing to show yet: an empty list, a search with no result. */
export function EmptyState({
  title,
  description,
  icon,
  action,
  layout,
}: EmptyStateProps) {
  const theme = useTheme();
  return (
    <StateView layout={layout}>
      {icon !== undefined && (
        <StateViewMedia>
          <Icon source={icon} size={sizes.icon * 2} color={theme.onMuted} />
        </StateViewMedia>
      )}
      <StateViewTitle>{title}</StateViewTitle>
      {description !== undefined && (
        <StateViewDescription>{description}</StateViewDescription>
      )}
      {action !== undefined && (
        <StateViewActions>
          <Button onPress={action.onPress}>
            <ButtonText>{action.label}</ButtonText>
          </Button>
        </StateViewActions>
      )}
    </StateView>
  );
}
