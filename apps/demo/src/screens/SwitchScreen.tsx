import { useState } from 'react';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '../lib/ui/item';
import { Switch } from '../lib/ui/switch';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Row } from '../components/atoms/Row';

/** The ItemGroup fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

const onOff = (value: boolean) => (value ? 'on' : 'off');

/** The Switch screen: on and off, without onChange, disabled, in an Item row, and the layout prop. */
export function SwitchScreen() {
  const [value, setValue] = useState(false);
  const [second, setSecond] = useState(true);
  const [disabled, setDisabled] = useState(true);
  const [row, setRow] = useState(false);
  const [own, setOwn] = useState(true);
  const [end, setEnd] = useState(false);

  return (
    <DemoScreen
      title="Switch"
      description="On and off control for one setting, without a label. The thumb slides and the track changes color when the value changes."
    >
      <Example
        caption="value and onChange: a press calls onChange with the other value"
        result={`First: ${onOff(value)}. Second: ${onOff(second)}.`}
      >
        <Row>
          <Switch value={value} onChange={setValue} />
          <Switch value={second} onChange={setSecond} />
        </Row>
      </Example>

      <Example caption="No onChange: it only shows value, and takes no press">
        <Row>
          <Switch value={false} />
          <Switch value />
        </Row>
      </Example>

      <Example
        caption="disabled: dimmed, and takes no press"
        result={`Second: ${onOff(disabled)}, it must not change.`}
      >
        <Row>
          <Switch value={false} onChange={() => {}} disabled />
          <Switch value={disabled} onChange={setDisabled} disabled />
        </Row>
      </Example>

      <Example
        caption="In an Item with onPress, a Switch without onChange: the whole row takes the press"
        result={`Row: ${onOff(row)}`}
        layout={fill}
      >
        <ItemGroup>
          <Item onPress={() => setRow((current) => !current)}>
            <ItemContent>
              <ItemTitle>Notifications</ItemTitle>
              <ItemDescription>Press anywhere on the row</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Switch value={row} />
            </ItemActions>
          </Item>
        </ItemGroup>
      </Example>

      <Example
        caption="In an Item without onPress, a Switch with onChange: only the Switch takes the press"
        result={`Switch: ${onOff(own)}`}
        layout={fill}
      >
        <ItemGroup>
          <Item>
            <ItemContent>
              <ItemTitle>Reading reminders</ItemTitle>
              <ItemDescription>Press the Switch</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Switch value={own} onChange={setOwn} />
            </ItemActions>
          </Item>
        </ItemGroup>
      </Example>

      <Example
        caption="layout: merged into the control layout, here alignSelf: 'flex-end'"
        result={`Value: ${onOff(end)}`}
        layout={fill}
      >
        <Switch
          value={end}
          onChange={setEnd}
          layout={{ alignSelf: 'flex-end' }}
        />
      </Example>
    </DemoScreen>
  );
}
