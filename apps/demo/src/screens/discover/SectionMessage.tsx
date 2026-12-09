import { Button, ButtonText } from '../../components/ui/button';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
} from '../../components/ui/empty-state';
import { spacing } from '../../theme/theme';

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
    <EmptyState layout={{ flex: 0, paddingVertical: spacing.lg }}>
      <EmptyStateDescription layout={{ marginTop: 0 }}>
        {message}
      </EmptyStateDescription>
      {onRetry !== undefined && (
        <EmptyStateActions layout={{ marginTop: spacing.md }}>
          <Button variant="contained" size="small" onPress={onRetry}>
            <ButtonText>Try again</ButtonText>
          </Button>
        </EmptyStateActions>
      )}
    </EmptyState>
  );
}
