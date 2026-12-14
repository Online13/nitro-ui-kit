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
import { Playground } from '../components/organisms/Playground';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Specimen } from '../components/molecules/Specimen';
import { Result } from '../components/atoms/Result';
import { Specimens } from '../components/atoms/Specimens';

const onOff = (value: boolean) => (value ? 'on' : 'off');

/** The Switch screen: on and off, without onChange, disabled, in Item rows, and the layout prop. */
export function SwitchScreen() {
  const [value, setValue] = useState(true);
  const [interactive, setInteractive] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [row, setRow] = useState(false);
  const [own, setOwn] = useState(true);
  const [end, setEnd] = useState(false);

  return (
    <DemoScreen
      title="Switch"
      description="On and off control for one setting, without a label. The thumb slides and the track changes color when the value changes."
    >
      <Playground
        result={`value: ${onOff(value)}`}
        controls={
          <ItemGroup>
            <Item>
              <ItemContent>
                <ItemTitle>onChange</ItemTitle>
                <ItemDescription>
                  {interactive
                    ? 'A press calls it with the other value'
                    : 'Without it, the Switch only shows value'}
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
        <Switch
          value={value}
          onChange={interactive ? setValue : undefined}
          disabled={disabled}
        />
      </Playground>

      <Section title="States">
        <Preview>
          <Specimens>
            <Specimen label="off">
              <Switch value={false} />
            </Specimen>
            <Specimen label="on">
              <Switch value />
            </Specimen>
            <Specimen label="off, disabled">
              <Switch value={false} disabled />
            </Specimen>
            <Specimen label="on, disabled">
              <Switch value disabled />
            </Specimen>
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="In a list"
        description="Either the row takes the press, or the Switch does."
      >
        <ItemGroup>
          <Item onPress={() => setRow((current) => !current)}>
            <ItemContent>
              <ItemTitle>Notifications</ItemTitle>
              <ItemDescription>
                Item with onPress: press anywhere
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Switch value={row} />
            </ItemActions>
          </Item>
          <Item>
            <ItemContent>
              <ItemTitle>Reading reminders</ItemTitle>
              <ItemDescription>
                Switch with onChange: press the Switch
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Switch value={own} onChange={setOwn} />
            </ItemActions>
          </Item>
          <Item>
            <ItemContent>
              <ItemTitle>Wi-Fi only</ItemTitle>
              <ItemDescription>
                disabled: nothing takes the press
              </ItemDescription>
            </ItemContent>
            <ItemActions>
              <Switch value onChange={() => {}} disabled />
            </ItemActions>
          </Item>
        </ItemGroup>
        <Result>
          {`Notifications: ${onOff(row)}. Reading reminders: ${onOff(own)}.`}
        </Result>
      </Section>

      <Section
        title="Layout"
        description="layout is merged into the control layout, here alignSelf: 'flex-end'."
      >
        <Preview result={`Value: ${onOff(end)}`}>
          <Switch
            value={end}
            onChange={setEnd}
            layout={{ alignSelf: 'flex-end' }}
          />
        </Preview>
      </Section>
    </DemoScreen>
  );
}
