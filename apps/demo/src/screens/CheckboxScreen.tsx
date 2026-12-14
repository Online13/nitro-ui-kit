import { useState } from 'react';
import { Checkbox } from '../lib/ui/checkbox';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '../lib/ui/item';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Row } from '../components/atoms/Row';

/** The ItemGroup fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

const genres = ['Adventure', 'Mystery', 'Poetry'] as const;
type Genre = (typeof genres)[number];

const yesNo = (checked: boolean) => (checked ? 'checked' : 'unchecked');

/** The Checkbox screen: checked and unchecked, without onChange, invalid, disabled, in Item rows, and the layout prop. */
export function CheckboxScreen() {
  const [checked, setChecked] = useState(false);
  const [second, setSecond] = useState(true);
  const [terms, setTerms] = useState(false);
  const [disabled, setDisabled] = useState(true);
  const [chosen, setChosen] = useState<readonly Genre[]>(['Mystery']);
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
      <Example
        caption="checked and onChange: a press calls onChange with the other value"
        result={`First: ${yesNo(checked)}. Second: ${yesNo(second)}.`}
      >
        <Row>
          <Checkbox checked={checked} onChange={setChecked} />
          <Checkbox checked={second} onChange={setSecond} />
        </Row>
      </Example>

      <Example caption="No onChange: it only shows checked, and takes no press">
        <Row>
          <Checkbox checked={false} />
          <Checkbox checked />
        </Row>
      </Example>

      <Example
        caption="invalid: a destructive border while unchecked, here until the box is checked. A checked box has no border."
        result={`Terms: ${yesNo(terms)}`}
      >
        <Row>
          <Checkbox checked={terms} onChange={setTerms} invalid={!terms} />
          <Checkbox checked={false} invalid />
          <Checkbox checked invalid />
        </Row>
      </Example>

      <Example
        caption="disabled: dimmed, and takes no press"
        result={`Second: ${yesNo(disabled)}, it must not change.`}
      >
        <Row>
          <Checkbox checked={false} onChange={() => {}} disabled />
          <Checkbox checked={disabled} onChange={setDisabled} disabled />
          <Checkbox checked={false} invalid disabled />
        </Row>
      </Example>

      <Example
        caption="In Items with onPress, Checkboxes without onChange: the whole row takes the press"
        result={`Chosen: ${chosen.length === 0 ? 'none' : genres.filter((genre) => chosen.includes(genre)).join(', ')}`}
        layout={fill}
      >
        <ItemGroup>
          {genres.map((genre) => (
            <Item key={genre} onPress={() => toggle(genre)}>
              <ItemMedia>
                <Checkbox checked={chosen.includes(genre)} />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{genre}</ItemTitle>
                <ItemDescription>Press anywhere on the row</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      </Example>

      <Example
        caption="layout: merged into the control layout, here alignSelf: 'flex-end'"
        result={`Value: ${yesNo(end)}`}
        layout={fill}
      >
        <Checkbox
          checked={end}
          onChange={setEnd}
          layout={{ alignSelf: 'flex-end' }}
        />
      </Example>
    </DemoScreen>
  );
}
