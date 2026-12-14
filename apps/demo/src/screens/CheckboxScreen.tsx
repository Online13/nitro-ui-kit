import { useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { Checkbox } from '../lib/ui/checkbox';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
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

const genres = ['Adventure', 'Mystery', 'Poetry'] as const;
type Genre = (typeof genres)[number];

const yesNo = (checked: boolean) => (checked ? 'checked' : 'unchecked');

/** The Checkbox screen: checked and unchecked, without onChange, invalid, disabled, in Item rows, and the layout prop. */
export function CheckboxScreen() {
  const [checked, setChecked] = useState(true);
  const [interactive, setInteractive] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [chosen, setChosen] = useState<readonly Genre[]>(['Mystery']);
  const [terms, setTerms] = useState(false);
  const [end, setEnd] = useState(false);

  const toggle = (genre: Genre) =>
    setChosen((current) =>
      current.includes(genre)
        ? current.filter((other) => other !== genre)
        : [...current, genre],
    );

  return (
    <DemoScreen
      title="Checkbox"
      description="Box to check, for a yes or no choice or several choices in a list. The box alone: the row around it gives the label."
    >
      <Playground
        result={`checked: ${checked}`}
        controls={
          <ItemGroup>
            <Item>
              <ItemContent>
                <ItemTitle>onChange</ItemTitle>
                <ItemDescription>
                  {interactive
                    ? 'A press calls it with the other value'
                    : 'Without it, the Checkbox only shows checked'}
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <Switch value={interactive} onChange={setInteractive} />
              </ItemActions>
            </Item>
            <Item>
              <ItemContent>
                <ItemTitle>invalid</ItemTitle>
                <ItemDescription>
                  A destructive border while unchecked
                </ItemDescription>
              </ItemContent>
              <ItemActions>
                <Switch value={invalid} onChange={setInvalid} />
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
        <Checkbox
          checked={checked}
          onChange={interactive ? setChecked : undefined}
          invalid={invalid}
          disabled={disabled}
        />
      </Playground>

      <Section
        title="States"
        description="A checked box has no border, invalid or not."
      >
        <Preview>
          <Specimens>
            <Specimen label="unchecked">
              <Checkbox checked={false} />
            </Specimen>
            <Specimen label="checked">
              <Checkbox checked />
            </Specimen>
            <Specimen label="invalid">
              <Checkbox checked={false} invalid />
            </Specimen>
            <Specimen label="checked, invalid">
              <Checkbox checked invalid />
            </Specimen>
          </Specimens>
          <Specimens>
            <Specimen label="disabled">
              <Checkbox checked={false} disabled />
            </Specimen>
            <Specimen label="checked, disabled">
              <Checkbox checked disabled />
            </Specimen>
            <Specimen label="invalid, disabled">
              <Checkbox checked={false} invalid disabled />
            </Specimen>
            {/* An empty place, so the three boxes are under the first three. */}
            <View layout={{ flex: 1 }} />
          </Specimens>
        </Preview>
      </Section>

      <Section
        title="In a list"
        description="Items with onPress, Checkboxes without onChange: the whole row takes the press."
      >
        <ItemGroup>
          {genres.map((genre) => (
            <Item key={genre} onPress={() => toggle(genre)}>
              <ItemMedia>
                <Checkbox checked={chosen.includes(genre)} />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{genre}</ItemTitle>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
        <Result>
          {`Chosen: ${chosen.length === 0 ? 'none' : genres.filter((genre) => chosen.includes(genre)).join(', ')}`}
        </Result>
      </Section>

      <Section
        title="Required"
        description="invalid until the box is checked. Here the Checkbox has onChange: only the box takes the press."
      >
        <ItemGroup>
          <Item>
            <ItemMedia>
              <Checkbox checked={terms} onChange={setTerms} invalid={!terms} />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>I accept the terms</ItemTitle>
              <ItemDescription>Press the box</ItemDescription>
            </ItemContent>
          </Item>
        </ItemGroup>
        <Result>{`Terms: ${yesNo(terms)}`}</Result>
      </Section>

      <Section
        title="Layout"
        description="layout is merged into the control layout, here alignSelf: 'flex-end'."
      >
        <Preview result={`Value: ${yesNo(end)}`}>
          <Checkbox
            checked={end}
            onChange={setEnd}
            layout={{ alignSelf: 'flex-end' }}
          />
        </Preview>
      </Section>
    </DemoScreen>
  );
}
