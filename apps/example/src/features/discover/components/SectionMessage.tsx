import { Button, ButtonText } from '../../../lib/ui/button';
import {
  StateView,
  StateViewActions,
  StateViewDescription,
} from '../../../lib/ui/state-view';
import { spacing } from '../../../lib/theme/theme';

export interface SectionMessageProps {
  message: string;
  /** Shows "Try again", which sends the section's request again. */
  onRetry?: () => void;
}

/**
 * Takes the place of a section's books when the section failed or has no book: a short message,
 * and "Try again" for a failure. The rest of the screen stays.
 */
export function SectionMessage({ message, onRetry }: SectionMessageProps) {
  return (
    <StateView layout={{ flex: 0, paddingVertical: spacing.lg }}>
      <StateViewDescription layout={{ marginTop: 0 }}>
        {message}
      </StateViewDescription>
      {onRetry !== undefined && (
        <StateViewActions layout={{ marginTop: spacing.md }}>
          <Button variant="contained" size="small" onPress={onRetry}>
            <ButtonText>Try again</ButtonText>
          </Button>
        </StateViewActions>
      )}
    </StateView>
  );
}
