import { useState } from 'react';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '../lib/ui/item';
import { Radio } from '../lib/ui/radio';
import { Switch } from '../lib/ui/switch';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Specimen } from '../components/molecules/Specimen';
import { Result } from '../components/atoms/Result';
import { Specimens } from '../components/atoms/Specimens';
import { usePressLog } from '../hooks/usePressLog';

const sizes = ['Small', 'Medium', 'Large'] as const;
type Size = (typeof sizes)[number];

const orders = [
  { value: 'title', title: 'Title', description: 'From A to Z' },
  { value: 'author', title: 'Author', description: 'By last name' },
  { value: 'year', title: 'Year', description: 'Newest first' },
] as const;
type Order = (typeof orders)[number]['value'];

/** The Radio screen: selected and not, without onPress, disabled, a group of three, in Item rows, and the layout prop. */
export function RadioScreen() {
  const [selected, setSelected] = useState(false);
  const [interactive, setInteractive] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [size, setSize] = useState<Size>('Medium');
  const [order, setOrder] = useState<Order>('title');
  const [end, setEnd] = useState(false);
  const playground = usePressLog();
  const group = usePressLog();

  return (
    <DemoScreen
      title="Radio"
      description="One option of a single choice. The circle alone: the row around it gives the label, and the app compares the values."
    >
      <Playground
        result={`selected: ${selected}. ${playground.result}`}
        controls={
          <ItemGroup>
            <Item>
              <ItemContent>
                <ItemTitle>selected</ItemTitle>
                <ItemDescription>
                  Set by the app: a press on the Radio only calls onPress
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <Switch value={selected} onChange={setSelected} />
              </ItemActions>
            </Item>
            <Item>
              <ItemContent>
                <ItemTitle>onPress</ItemTitle>
                <ItemDescription>
                  {interactive
                    ? 'Here it sets selected to true'
                    : 'Without it, the Radio only shows selected'}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <Switch value={interactive} onChange={setInteractive} />
              </ItemActions>
            </Item>
            <Item>
              <ItemContent>
                <ItemTitle>disabled</ItemTitle>
                <ItemDescription>Dimmed, and takes no press</ItemDescription>
              </ItemContent>
              <ItemActions>
                <Switch value={disabled} onChange={setDisabled} />
              </ItemActions>
            </Item>
          </ItemGroup>
        }
      >
        <Radio
          selected={selected}
          onPress={
            interactive
              ? () => {
                  setSelected(true);
                  playground.press('Radio')();
                }
              : undefined
          }
          disabled={disabled}
        />
      </Playground>

      <Section title="States">
        <Preview>
          <Specimens>
            <Specimen label="not selected">
              <Radio selected={false} />
            </Specimen>
            <Specimen label="selected">
              <Radio selected />
            </Specimen>
            <Specimen label="disabled">
              <Radio selected={false} disabled />
            </Specimen>
            <Specimen label="selected, disabled">
              <Radio selected disabled />
            </Specimen>
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="One choice"
        description="Three Radios with onPress. Pressing the selected one changes nothing."
      >
        <Preview result={`Selected: ${size}. ${group.result}`}>
          <Specimens>
            {sizes.map((option) => (
              <Specimen key={option} label={option}>
                <Radio
                  selected={size === option}
                  onPress={() => {
                    setSize(option);
                    group.press(option)();
                  }}
                />
              </Specimen>
            ))}
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="In a list"
        description="Items with onPress, Radios without onPress: the whole row takes the press."
      >
        <ItemGroup>
          {orders.map((option) => (
            <Item key={option.value} onPress={() => setOrder(option.value)}>
              <ItemMedia>
                <Radio selected={order === option.value} />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{option.title}</ItemTitle>
                <ItemDescription>{option.description}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
        <Result>{`Selected: ${order}`}</Result>
      </Section>

      <Section
        title="Layout"
        description="layout is merged into the control layout, here alignSelf: 'flex-end'. Once selected, it stays selected."
      >
        <Preview result={`Selected: ${end ? 'yes' : 'no'}`}>
          <Radio
            selected={end}
            onPress={() => setEnd(true)}
            layout={{ alignSelf: 'flex-end' }}
          />
        </Preview>
      </Section>
    </DemoScreen>
  );
}
