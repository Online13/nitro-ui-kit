import { Button, ButtonText } from '../../components/ui/button';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
} from '../../components/ui/empty-state';
import { spacing } from '../../theme/theme';

/** What the bibliography shows instead of its rows. */
export type WorksMessageData =
  { kind: 'empty' } | { kind: 'error'; unreachable: boolean };

export interface WorksMessageProps {
  data: WorksMessageData;
  /** Loads the first page again. */
  onRetry: () => void;
}

/**
 * The bibliography with no row: no work linked to the author, or a first page that failed, with
 * its own retry. The profile above stays.
 */
export function WorksMessage({ data, onRetry }: WorksMessageProps) {
  return (
    <EmptyState layout={{ flex: 0, paddingVertical: spacing.xl }}>
      {data.kind === 'empty' ? (
        <>
          <EmptyStateTitle>No works yet</EmptyStateTitle>
          <EmptyStateDescription>
            The catalog links no work to this author.
          </EmptyStateDescription>
        </>
      ) : (
        <>
          <EmptyStateTitle>Couldn't load the works</EmptyStateTitle>
          <EmptyStateDescription>
            {data.unreachable
              ? "Open Library can't be reached right now."
              : 'Something went wrong on Open Library.'}
          </EmptyStateDescription>
          <EmptyStateActions>
            <Button
              onPress={onRetry}
              layout={{ paddingHorizontal: spacing.xl }}
            >
              <ButtonText>Try again</ButtonText>
            </Button>
          </EmptyStateActions>
        </>
      )}
    </EmptyState>
  );
}

export interface AuthorNotFoundProps {
  onBack: () => void;
}

/** The profile answered 404: the author is not in the catalog. Not a network error. */
export function AuthorNotFound({ onBack }: AuthorNotFoundProps) {
  return (
    <EmptyState>
      <EmptyStateTitle>Author not found</EmptyStateTitle>
      <EmptyStateDescription>
        This author isn't in the Open Library catalog.
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button onPress={onBack} layout={{ paddingHorizontal: spacing.xl }}>
          <ButtonText>Go back</ButtonText>
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}

export interface AuthorLoadErrorProps {
  onRetry: () => void;
}

/**
 * The profile failed with an error that is neither a network error nor a 404: a rejected request
 * or an answer the app cannot read.
 */
export function AuthorLoadError({ onRetry }: AuthorLoadErrorProps) {
  return (
    <EmptyState>
      <EmptyStateTitle>Couldn't load this author</EmptyStateTitle>
      <EmptyStateDescription>
        Something went wrong on Open Library. Try again in a moment.
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button onPress={onRetry} layout={{ paddingHorizontal: spacing.xl }}>
          <ButtonText>Try again</ButtonText>
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
