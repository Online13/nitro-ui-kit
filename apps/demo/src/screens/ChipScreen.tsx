import { useState } from 'react';
import { Chip, type ChipSize, type ChipVariant } from '../lib/ui/chip';
import { Button, ButtonText } from '../lib/ui/button';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Row } from '../components/atoms/Row';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';

const variants: readonly ChipVariant[] = ['outline', 'filled'];
const sizes: readonly ChipSize[] = ['normal', 'big'];
const tags = ['Fiction', 'Poetry', 'History'];

/** The Chip screen: both variants and sizes, selected, a chip without onPress, and onRemove. */
export function ChipScreen() {
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const toggle = (key: string) => () =>
    setSelected((current) => ({ ...current, [key]: !current[key] }));
  const [removed, setRemoved] = useState<string[]>([]);
  const both = usePressLog();

  return (
    <DemoScreen
      title="Chip"
      description="Compact tag, filter or selectable option. The chip does not keep its selection: the screen does."
    >
      <Example
        caption="variant: outline (the default) and filled, then selected. Press to toggle selected."
        result={`Selected: ${
          Object.keys(selected)
            .filter((key) => selected[key])
            .join(', ') || 'none'
        }`}
      >
        {variants.map((variant) => (
          <Row key={variant}>
            {sizes.map((size) => {
              const key = `${variant} ${size}`;
              return (
                <Chip
                  key={key}
                  label={key}
                  variant={variant}
                  size={size}
                  selected={selected[key] === true}
                  onPress={toggle(key)}
                />
              );
            })}
          </Row>
        ))}
      </Example>

      <Example caption="selected, in both variants">
        <Row>
          <Chip label="outline" selected />
          <Chip label="filled" variant="filled" selected />
        </Row>
      </Example>

      <Example caption="No onPress: the chip does not handle presses">
        <Row>
          <Chip label="Read only" />
          <Chip label="Read only" variant="filled" />
        </Row>
      </Example>

      <Example
        caption="onRemove with removeIcon: the close icon removes the chip"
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
      </Example>

      <Example
        caption="onPress and onRemove: two press areas, selected and big"
        result={both.result}
      >
        <Row>
          <Chip
            label="Label"
            removeIcon={icons.close}
            onPress={both.press('Label')}
            onRemove={both.press('Close icon')}
          />
          <Chip
            label="Label"
            size="big"
            selected
            removeIcon={icons.close}
            onPress={both.press('Selected label')}
            onRemove={both.press('Selected close icon')}
          />
        </Row>
      </Example>
    </DemoScreen>
  );
}
