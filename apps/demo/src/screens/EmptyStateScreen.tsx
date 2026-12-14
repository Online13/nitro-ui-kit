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
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { useTheme } from '../lib/theme/theme';

/** Height of the frames: a part of a phone screen. */
const FRAME_HEIGHT = 380;

type Actions = 'none' | 'one' | 'two';
const actionOptions: readonly SegmentedControlOption<Actions>[] = [
  { value: 'none', label: 'None' },
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
];

/** The EmptyState screen: its media, title, description and actions, inside a frame. */
export function EmptyStateScreen() {
  const theme = useTheme();
  const [flags, setFlags] = useState({
    EmptyStateMedia: true,
    EmptyStateDescription: true,
  });
  const [actions, setActions] = useState<Actions>('two');
  const playground = usePressLog();
  const [retries, setRetries] = useState(0);

  return (
    <DemoScreen
      title="EmptyState"
      description="Block that replaces a view's content when it is empty or failed to load. It fills its parent and centers its parts."
    >
      <Playground
        flush
        height={FRAME_HEIGHT}
        result={actions === 'none' ? undefined : playground.result}
        controls={
          <>
            <Control label="Parts around EmptyStateTitle">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
            <Control label="Buttons in EmptyStateActions: each one keeps its own width">
              <SegmentedControl
                options={actionOptions}
                value={actions}
                onChange={setActions}
              />
            </Control>
          </>
        }
      >
        <EmptyState>
          {flags.EmptyStateMedia && (
            <EmptyStateMedia>
              <Icon source={icons.heart} size={48} color={theme.onMuted} />
            </EmptyStateMedia>
          )}
          <EmptyStateTitle>No favorites yet</EmptyStateTitle>
          {flags.EmptyStateDescription && (
            <EmptyStateDescription>
              Save a book to find it here on your next visit.
            </EmptyStateDescription>
          )}
          {actions !== 'none' && (
            <EmptyStateActions>
              <Button onPress={playground.press('Search books')}>
                <ButtonIcon source={icons.search} />
                <ButtonText>Search books</ButtonText>
              </Button>
              {actions === 'two' && (
                <Button variant="link" onPress={playground.press('Learn more')}>
                  <ButtonText>Learn more</ButtonText>
                </Button>
              )}
            </EmptyStateActions>
          )}
        </EmptyState>
      </Playground>

      <Section
        title="A failed view"
        description="The same parts when a view failed to load, with one action to try again."
      >
        <Preview
          flush
          height={FRAME_HEIGHT}
          result={`Try again pressed ${retries} ${retries === 1 ? 'time' : 'times'}.`}
        >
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
        </Preview>
      </Section>
    </DemoScreen>
  );
}
