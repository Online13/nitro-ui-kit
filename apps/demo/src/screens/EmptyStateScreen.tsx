import { useState } from 'react';
import { Button, ButtonIcon, ButtonText } from '../lib/ui/button';
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from '../lib/ui/empty-state';
import { Icon } from '../lib/ui/icon';
import { Frame } from '../components/atoms/Frame';
import { Example } from '../components/molecules/Example';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { useTheme } from '../lib/theme/theme';

/** Height of the frames: a part of a phone screen. */
const FRAME_HEIGHT = 380;

/** The frame fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

/** The EmptyState screen: its media, title, description and actions, inside a frame. */
export function EmptyStateScreen() {
  const theme = useTheme();
  const actions = usePressLog();
  const [retries, setRetries] = useState(0);

  return (
    <DemoScreen
      title="EmptyState"
      description="Block that replaces a view's content when it is empty or failed to load. It fills its parent and centers its parts."
    >
      <Example
        caption="EmptyStateMedia, EmptyStateTitle, EmptyStateDescription, EmptyStateActions"
        result={`Try again pressed ${retries} ${retries === 1 ? 'time' : 'times'}.`}
        layout={fill}
      >
        <Frame height={FRAME_HEIGHT}>
          <EmptyState>
            <EmptyStateMedia>
              <Icon source={icons.noNetwork} size={48} color={theme.onMuted} />
            </EmptyStateMedia>
            <EmptyStateTitle>No connection</EmptyStateTitle>
            <EmptyStateDescription>
              Check your connection, then try again.
            </EmptyStateDescription>
            <EmptyStateActions>
              <Button onPress={() => setRetries((count) => count + 1)}>
                <ButtonText>Try again</ButtonText>
              </Button>
            </EmptyStateActions>
          </EmptyState>
        </Frame>
      </Example>

      <Example
        caption="Two actions: each Button keeps its own width"
        result={actions.result}
        layout={fill}
      >
        <Frame height={FRAME_HEIGHT}>
          <EmptyState>
            <EmptyStateMedia>
              <Icon source={icons.heart} size={48} color={theme.onMuted} />
            </EmptyStateMedia>
            <EmptyStateTitle>No favorites yet</EmptyStateTitle>
            <EmptyStateDescription>
              Save a book to find it here on your next visit.
            </EmptyStateDescription>
            <EmptyStateActions>
              <Button onPress={actions.press('Search books')}>
                <ButtonIcon source={icons.search} />
                <ButtonText>Search books</ButtonText>
              </Button>
              <Button variant="link" onPress={actions.press('Learn more')}>
                <ButtonText>Learn more</ButtonText>
              </Button>
            </EmptyStateActions>
          </EmptyState>
        </Frame>
      </Example>

      <Example caption="A title and a description only" layout={fill}>
        <Frame height={240}>
          <EmptyState>
            <EmptyStateTitle>No results</EmptyStateTitle>
            <EmptyStateDescription>
              Try another title, or fewer filters.
            </EmptyStateDescription>
          </EmptyState>
        </Frame>
      </Example>
    </DemoScreen>
  );
}
