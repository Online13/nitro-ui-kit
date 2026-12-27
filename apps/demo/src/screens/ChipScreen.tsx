import { useState } from 'react';
import { Chip, type ChipSize, type ChipVariant } from '../lib/ui/chip';
import { Button, ButtonText } from '../lib/ui/button';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Row } from '../components/atoms/Row';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { toOptions } from '../utils/options';

const variantOptions = toOptions<ChipVariant>(['outline', 'filled']);
const sizeOptions = toOptions<ChipSize>(['medium', 'large']);
const genres = ['Fiction', 'Poetry', 'History', 'Science'];
const tags = ['Fiction', 'Poetry', 'History'];

/** The Chip screen: both variants and sizes, selected, a chip without onPress, and onRemove. */
export function ChipScreen() {
  const [variant, setVariant] = useState<ChipVariant>('outline');
  const [size, setSize] = useState<ChipSize>('medium');
  const [flags, setFlags] = useState({
    selected: false,
    onPress: true,
    onRemove: false,
    disabled: false,
  });
  const playground = usePressLog();
  const [chosen, setChosen] = useState<readonly string[]>(['Poetry']);
  const [removed, setRemoved] = useState<readonly string[]>([]);

  const toggle = (genre: string) => () =>
    setChosen((current) =>
      current.includes(genre)
        ? current.filter((other) => other !== genre)
        : [...current, genre],
    );

  return (
    <DemoScreen
      title="Chip"
      description="Compact tag, filter or selectable option. The chip does not keep its selection: the screen does."
    >
      <Playground
        result={
          flags.onPress || flags.onRemove
            ? playground.result
            : 'No onPress: the chip does not handle presses.'
        }
        controls={
          <>
            <Control label="variant">
              <SegmentedControl
                options={variantOptions}
                value={variant}
                onChange={setVariant}
              />
            </Control>
            <Control label="size">
              <SegmentedControl
                options={sizeOptions}
                value={size}
                onChange={setSize}
              />
            </Control>
            <Control label="selected, the two press areas (onRemove adds the close icon), and disabled">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <Chip
          label="Fiction"
          variant={variant}
          size={size}
          selected={flags.selected}
          disabled={flags.disabled}
          onPress={flags.onPress ? playground.press('Label') : undefined}
          removeIcon={icons.close}
          onRemove={flags.onRemove ? playground.press('Close icon') : undefined}
        />
      </Playground>

      <Section
        title="States"
        description="Both variants, then selected, then disabled. Without onPress, they take no press."
      >
        <Preview>
          <Row>
            <Chip label="outline" />
            <Chip label="filled" variant="filled" />
          </Row>
          <Row>
            <Chip label="outline selected" selected />
            <Chip label="filled selected" variant="filled" selected />
          </Row>
          <Row>
            <Chip label="disabled" disabled />
            <Chip label="disabled selected" selected disabled />
          </Row>
        </Preview>
      </Section>

      <Section
        title="As filters"
        description="Each press toggles selected, kept by the screen."
      >
        <Preview
          result={`Selected: ${genres.filter((genre) => chosen.includes(genre)).join(', ') || 'none'}`}
        >
          <Row>
            {genres.map((genre) => (
              <Chip
                key={genre}
                label={genre}
                selected={chosen.includes(genre)}
                onPress={toggle(genre)}
              />
            ))}
          </Row>
        </Preview>
      </Section>

      <Section
        title="Removable"
        description="onRemove with removeIcon: the close icon removes the chip."
      >
        <Preview
          align="start"
          result={
            removed.length === 0
              ? 'Nothing removed.'
              : `Removed: ${removed.join(', ')}`
          }
        >
          <Row>
            {tags
              .filter((tag) => !removed.includes(tag))
              .map((tag) => (
                <Chip
                  key={tag}
                  label={tag}
                  variant="filled"
                  removeIcon={icons.close}
                  onRemove={() => setRemoved((current) => [...current, tag])}
                />
              ))}
          </Row>
          {removed.length > 0 && (
            <Button variant="link" onPress={() => setRemoved([])}>
              <ButtonText>Put them back</ButtonText>
            </Button>
          )}
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="layout: merged into the layout of the chip, here alignSelf: 'flex-end'."
      >
        <Preview>
          <Chip label="At the end" layout={{ alignSelf: 'flex-end' }} />
        </Preview>
      </Section>
    </DemoScreen>
  );
}
