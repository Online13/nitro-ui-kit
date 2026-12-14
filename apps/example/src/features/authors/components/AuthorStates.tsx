import { Button, ButtonText } from '../../../lib/ui/button';
import {
  StateView,
  StateViewActions,
  StateViewDescription,
  StateViewTitle,
} from '../../../lib/ui/state-view';
import { spacing } from '../../../lib/theme/theme';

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
    <StateView layout={{ flex: 0, paddingVertical: spacing.xl }}>
      {data.kind === 'empty' ? (
        <>
          <StateViewTitle>No works yet</StateViewTitle>
          <StateViewDescription>
            The catalog links no work to this author.
          </StateViewDescription>
        </>
      ) : (
        <>
          <StateViewTitle>Couldn't load the works</StateViewTitle>
          <StateViewDescription>
            {data.unreachable
              ? "Open Library can't be reached right now."
              : 'Something went wrong on Open Library.'}
          </StateViewDescription>
          <StateViewActions>
            <Button
              onPress={onRetry}
              layout={{ paddingHorizontal: spacing.xl }}
            >
              <ButtonText>Try again</ButtonText>
            </Button>
          </StateViewActions>
        </>
      )}
    </StateView>
  );
}

export interface AuthorNotFoundProps {
  onBack: () => void;
}

/** The profile answered 404: the author is not in the catalog. Not a network error. */
export function AuthorNotFound({ onBack }: AuthorNotFoundProps) {
  return (
    <StateView>
      <StateViewTitle>Author not found</StateViewTitle>
      <StateViewDescription>
        This author isn't in the Open Library catalog.
      </StateViewDescription>
      <StateViewActions>
        <Button onPress={onBack} layout={{ paddingHorizontal: spacing.xl }}>
          <ButtonText>Go back</ButtonText>
        </Button>
      </StateViewActions>
    </StateView>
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
    <StateView>
      <StateViewTitle>Couldn't load this author</StateViewTitle>
      <StateViewDescription>
        Something went wrong on Open Library. Try again in a moment.
      </StateViewDescription>
      <StateViewActions>
        <Button onPress={onRetry} layout={{ paddingHorizontal: spacing.xl }}>
          <ButtonText>Try again</ButtonText>
        </Button>
      </StateViewActions>
    </StateView>
  );
}
