import { useState } from 'react';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '../lib/ui/item';
import { Radio } from '../lib/ui/radio';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Row } from '../components/atoms/Row';
import { usePressLog } from '../hooks/usePressLog';

/** The ItemGroup fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

const sizes = ['Small', 'Medium', 'Large'] as const;
type Size = (typeof sizes)[number];

const orders = [
  { value: 'title', title: 'Title', description: 'From A to Z' },
  { value: 'author', title: 'Author', description: 'By last name' },
  { value: 'year', title: 'Year', description: 'Newest first' },
] as const;
type Order = (typeof orders)[number]['value'];

/** The Radio screen: a group of three, without onPress, disabled, in Item rows, and the layout prop. */
export function RadioScreen() {
  const [size, setSize] = useState<Size>('Medium');
  const [order, setOrder] = useState<Order>('title');
  const [end, setEnd] = useState(false);
  const group = usePressLog();
  const disabled = usePressLog();

  return (
    <DemoScreen
      title="Radio"
      description="One option of a single choice. The circle alone: the row around it gives the label, and the app compares the values."
    >
      <Example
        caption="selected and onPress: three Radios of one choice. Pressing the selected one does nothing."
        result={`Selected: ${size}. ${group.result}`}
      >
        <Row>
          {sizes.map((option) => (
            <Radio
              key={option}
              selected={size === option}
              onPress={() => {
                setSize(option);
                group.press(option)();
              }}
            />
          ))}
        </Row>
      </Example>

      <Example caption="No onPress: it only shows selected, and takes no press">
        <Row>
          <Radio selected={false} />
          <Radio selected />
        </Row>
      </Example>

      <Example
        caption="disabled: dimmed, and takes no press"
        result={disabled.result}
      >
        <Row>
          <Radio
            selected={false}
            onPress={disabled.press('Disabled Radio')}
            disabled
          />
          <Radio
            selected
            onPress={disabled.press('Disabled selected Radio')}
            disabled
          />
        </Row>
      </Example>

      <Example
        caption="In Items with onPress, Radios without onPress: the whole row takes the press"
        result={`Selected: ${order}`}
        layout={fill}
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
      </Example>

      <Example
        caption="layout: merged into the control layout, here alignSelf: 'flex-end'. Once selected, it stays selected."
        result={`Selected: ${end ? 'yes' : 'no'}`}
        layout={fill}
      >
        <Radio
          selected={end}
          onPress={() => setEnd(true)}
          layout={{ alignSelf: 'flex-end' }}
        />
      </Example>
    </DemoScreen>
  );
}
