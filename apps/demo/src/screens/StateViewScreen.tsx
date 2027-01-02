import { useState } from 'react';
import { Button, ButtonIcon, ButtonText } from '../lib/ui/button';
import {
  StateView,
  StateViewActions,
  StateViewDescription,
  StateViewMedia,
  type StateViewMediaVariant,
  StateViewTitle,
} from '../lib/ui/state-view';
import { Icon } from '../lib/ui/icon';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../lib/ui/segmented-control';
import { EmptyState } from '../lib/blocks/empty-state';
import { ErrorState } from '../lib/blocks/error-state';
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

const mediaOptions: readonly SegmentedControlOption<StateViewMediaVariant>[] = [
  { value: 'icon', label: 'icon' },
  { value: 'default', label: 'default' },
];

type Actions = 'none' | 'one' | 'two';
const actionOptions: readonly SegmentedControlOption<Actions>[] = [
  { value: 'none', label: 'None' },
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
];

/** The StateView screen: its parts inside a frame, then the EmptyState and ErrorState blocks. */
export function StateViewScreen() {
  const theme = useTheme();
  const [flags, setFlags] = useState({
    StateViewMedia: true,
    StateViewDescription: true,
  });
  const [media, setMedia] = useState<StateViewMediaVariant>('icon');
  const [actions, setActions] = useState<Actions>('two');
  const playground = usePressLog();
  const emptyLog = usePressLog();
  const [retries, setRetries] = useState(0);

  return (
    <DemoScreen
      title="StateView"
      description="Block that takes the place of a view's content when there is nothing to show: empty, failed to load, offline. It fills its parent and centers its parts."
    >
      <Playground
        flush
        height={FRAME_HEIGHT}
        result={actions === 'none' ? undefined : playground.result}
        controls={
          <>
            <Control label="Parts around StateViewTitle">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
            <Control label="StateViewMedia variant: 'default' has no square, for an illustration">
              <SegmentedControl
                options={mediaOptions}
                value={media}
                onChange={setMedia}
              />
            </Control>
            <Control label="Buttons in StateViewActions: each one keeps its own width">
              <SegmentedControl
                options={actionOptions}
                value={actions}
                onChange={setActions}
              />
            </Control>
          </>
        }
      >
        <StateView>
          {flags.StateViewMedia && (
            <StateViewMedia variant={media}>
              {media === 'icon' ? (
                <Icon source={icons.heart} />
              ) : (
                <Icon source={icons.heart} size={96} color={theme.accent} />
              )}
            </StateViewMedia>
          )}
          <StateViewTitle>No favorites yet</StateViewTitle>
          {flags.StateViewDescription && (
            <StateViewDescription>
              Save a book to find it here on your next visit.
            </StateViewDescription>
          )}
          {actions !== 'none' && (
            <StateViewActions>
              <Button onPress={playground.press('Search books')}>
                <ButtonIcon source={icons.search} />
                <ButtonText>Search books</ButtonText>
              </Button>
              {actions === 'two' && (
                <Button variant="link" onPress={playground.press('Learn more')}>
                  <ButtonText>Learn more</ButtonText>
                </Button>
              )}
            </StateViewActions>
          )}
        </StateView>
      </Playground>

      <Section
        title="Use cases"
        description="Blocks that take props and compose the StateView parts inside."
      >
        <Control label="<EmptyState title description icon action />">
          <Preview flush height={FRAME_HEIGHT} result={emptyLog.result}>
            <EmptyState
              icon={icons.heart}
              title="No favorites yet"
              description="Tap the heart on a book to save it here."
              action={{
                label: 'Discover books',
                onPress: emptyLog.press('Discover books'),
              }}
            />
          </Preview>
        </Control>
        <Control label="<ErrorState icon onRetry />: default title and description">
          <Preview
            flush
            height={FRAME_HEIGHT}
            result={`onRetry called ${retries} ${retries === 1 ? 'time' : 'times'}.`}
          >
            <ErrorState
              icon={icons.noNetwork}
              onRetry={() => setRetries((count) => count + 1)}
            />
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
