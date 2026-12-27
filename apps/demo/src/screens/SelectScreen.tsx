import { useRef, useState, type ReactNode } from 'react';
import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { Layer, type LayerRef } from 'nitro-ui-layer';
import { Button, ButtonText } from '../lib/ui/button';
import { Checkbox } from '../lib/ui/checkbox';
import { Field, FieldError, FieldLabel } from '../lib/ui/field';
import { Icon } from '../lib/ui/icon';
import { Input } from '../lib/ui/input';
import { SegmentedControl } from '../lib/ui/segmented-control';
import {
  Select,
  SelectChevron,
  SelectItem,
  SelectItemCheck,
  SelectItemText,
  SelectMenu,
  SelectSheet,
  SelectTrigger,
  SelectValue,
  useSelectItem,
  type SelectTriggerProps,
} from '../lib/ui/select';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { icons } from '../assets/icons';
import { sizes, spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const containers = toOptions(['SelectMenu', 'SelectSheet'] as const);
type Container = (typeof containers)[number]['value'];

const variants = toOptions(['filled', 'outline'] as const);
type Variant = (typeof variants)[number]['value'];

const counts = toOptions(['4', '30'] as const);
type Count = (typeof counts)[number]['value'];

const genres = ['Adventure', 'Mystery', 'Poetry', 'Science fiction'] as const;
type Genre = (typeof genres)[number];

const formats = ['Paper', 'E-book', 'Audio'] as const;
type Format = (typeof formats)[number];

/** Enough rows to scroll in a menu and in a sheet. */
const chapters = Array.from(
  { length: 30 },
  (_, index) => `Chapter ${index + 1}`,
);

const longGenre = 'Books about the sea, its islands and those who sail to them';

/** `SelectMenu` or `SelectSheet`: the items are the same. */
function List({
  container,
  children,
}: {
  container: Container;
  children: ReactNode;
}) {
  return container === 'SelectMenu' ? (
    <SelectMenu>{children}</SelectMenu>
  ) : (
    <SelectSheet>{children}</SelectSheet>
  );
}

/** One item per value, with its check. */
function Items({
  values,
  disabled,
}: {
  values: readonly string[];
  /** The value of a disabled item. */
  disabled?: string;
}) {
  return values.map((value) => (
    <SelectItem key={value} value={value} disabled={value === disabled}>
      <SelectItemText>{value}</SelectItemText>
      <SelectItemCheck />
    </SelectItem>
  ));
}

/** The usual field. The rest of the props are those of `SelectTrigger`. */
function Trigger({
  value,
  placeholder = 'Choose',
  ...props
}: Omit<SelectTriggerProps, 'children'> & {
  value: string | null;
  placeholder?: string;
}) {
  return (
    <SelectTrigger {...props}>
      <SelectValue placeholder={placeholder}>{value ?? undefined}</SelectValue>
      <SelectChevron />
    </SelectTrigger>
  );
}

/** A `Select` that holds its choice, with a menu, for the examples about the field alone. */
function GenreSelect({
  initial = null,
  ...props
}: Omit<SelectTriggerProps, 'children'> & { initial?: Genre | null }) {
  const [genre, setGenre] = useState(initial);
  return (
    <Select value={genre} onChange={setGenre}>
      <Trigger value={genre} placeholder="Choose a genre" {...props} />
      <SelectMenu>
        <Items values={genres} />
      </SelectMenu>
    </Select>
  );
}

/** One choice, with a count of the calls of `onChange`. */
function OneChoice({ container }: { container: Container }) {
  const [genre, setGenre] = useState<Genre | null>(null);
  const [calls, setCalls] = useState(0);
  return (
    <Control label={container}>
      <Preview result={`Chosen: ${genre ?? 'nothing'}. onChange: ${calls}`}>
        <Select
          value={genre}
          onChange={(value) => {
            setGenre(value);
            setCalls((count) => count + 1);
          }}
        >
          <Trigger value={genre} placeholder="Choose a genre" />
          <List container={container}>
            <Items values={genres} disabled="Poetry" />
          </List>
        </Select>
      </Preview>
    </Control>
  );
}

/** Several choices, `max` at most: the app keeps its list when a press would go over it. */
function SeveralChoices({
  container,
  max = genres.length,
  label = container,
}: {
  container: Container;
  max?: number;
  label?: string;
}) {
  const [chosen, setChosen] = useState<Genre[]>([]);
  const [calls, setCalls] = useState(0);
  return (
    <Control label={label}>
      <Preview
        result={`Chosen: ${chosen.join(', ') || 'nothing'}. onChange: ${calls}`}
      >
        <Select
          multiple
          value={chosen}
          onChange={(value) => {
            if (value.length <= max) setChosen(value);
            setCalls((count) => count + 1);
          }}
        >
          <Trigger value={chosen.join(', ')} placeholder="Choose genres" />
          <List container={container}>
            <Items values={genres} />
          </List>
        </Select>
      </Preview>
    </Control>
  );
}

/** A mark of the app in place of `SelectItemCheck`: a `Checkbox` with no `onChange`. */
function CheckboxMark() {
  const { selected } = useSelectItem();
  return (
    <Checkbox
      checked={selected}
      layout={{ width: sizes.icon, height: sizes.icon }}
    />
  );
}

function CustomItems({ container }: { container: Container }) {
  const [chosen, setChosen] = useState<Format[]>(['Paper']);
  return (
    <Control label={container}>
      <Preview result={`Chosen: ${chosen.join(', ') || 'nothing'}`}>
        <Select multiple value={chosen} onChange={setChosen}>
          <SelectTrigger>
            <Icon source={icons.heart} />
            <SelectValue placeholder="Choose formats">
              {chosen.join(', ')}
            </SelectValue>
            <SelectChevron />
          </SelectTrigger>
          <List container={container}>
            {formats.map((format) => (
              <SelectItem key={format} value={format}>
                <CheckboxMark />
                <SelectItemText>{format}</SelectItemText>
              </SelectItem>
            ))}
          </List>
        </Select>
      </Preview>
    </Control>
  );
}

/** A `style` on the parts: the pressed and the disabled looks still show. */
function StyledParts() {
  const theme = useTheme();
  const [genre, setGenre] = useState<string | null>(null);
  return (
    <Preview result={`Chosen: ${genre ?? 'nothing'}`}>
      <Select value={genre} onChange={setGenre}>
        <SelectTrigger>
          <SelectValue placeholder="Items with a background">
            {genre ?? undefined}
          </SelectValue>
          <SelectChevron />
        </SelectTrigger>
        <SelectMenu>
          {genres.map((name) => (
            <SelectItem
              key={name}
              value={name}
              disabled={name === 'Poetry'}
              style={{ background: theme.background, opacity: 1 }}
            >
              <SelectItemText>{name}</SelectItemText>
              <SelectItemCheck />
            </SelectItem>
          ))}
        </SelectMenu>
      </Select>
      <Select value={genre} onChange={setGenre}>
        <SelectTrigger disabled style={{ opacity: 1 }}>
          <SelectValue placeholder="Disabled, with style.opacity" />
          <SelectChevron />
        </SelectTrigger>
        <SelectMenu>
          <Items values={genres} />
        </SelectMenu>
      </Select>
    </Preview>
  );
}

function LongList({ container }: { container: Container }) {
  const [chapter, setChapter] = useState<string | null>(null);
  return (
    <Control label={container}>
      <Preview result={`Chosen: ${chapter ?? 'nothing'}`}>
        <Select value={chapter} onChange={setChapter}>
          <Trigger value={chapter} placeholder="Choose a chapter" />
          <List container={container}>
            <Items values={chapters} />
          </List>
        </Select>
      </Preview>
    </Control>
  );
}

/** A screen of its own above this one, with a field at the top, in the middle and at the bottom. */
function PlacementScreen({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      layout={{
        flex: 1,
        justifyContent: 'space-between',
        paddingTop: insets.top,
        paddingBottom: insets.bottom + spacing.sm,
        paddingHorizontal: spacing.screen,
      }}
      style={{ background: theme.background }}
    >
      <GenreSelect />
      <GenreSelect />
      <GenreSelect />
      {/* Between the first two fields, so it covers none. */}
      <View
        layout={{
          position: 'absolute',
          top: '30%',
          left: 0,
          right: 0,
          alignItems: 'center',
        }}
      >
        <Button variant="outline" size="small" onPress={onClose}>
          <ButtonText>Close</ButtonText>
        </Button>
      </View>
    </View>
  );
}

/** A form: an input that opens the keyboard, then two fields that open a list. */
function BookForm() {
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState<Genre | null>(null);
  const [format, setFormat] = useState<Format | null>(null);
  const [sent, setSent] = useState(false);
  const missing = sent && genre === null;
  return (
    <Preview
      result={
        sent && genre !== null
          ? `Saved: "${title}", ${genre}, ${format ?? 'no format'}`
          : 'Nothing saved yet.'
      }
    >
      <View layout={{ gap: spacing.lg }}>
        <Field>
          <FieldLabel>Title</FieldLabel>
          <Input
            placeholder="Treasure Island"
            value={title}
            onChangeText={setTitle}
          />
        </Field>
        <Field>
          <FieldLabel>Genre</FieldLabel>
          <Select value={genre} onChange={setGenre}>
            <Trigger
              value={genre}
              placeholder="Choose a genre"
              invalid={missing}
            />
            <SelectMenu>
              <Items values={genres} />
            </SelectMenu>
          </Select>
          {missing && <FieldError>Choose a genre.</FieldError>}
        </Field>
        <Field>
          <FieldLabel>Format</FieldLabel>
          <Select value={format} onChange={setFormat}>
            <Trigger value={format} placeholder="Choose a format" />
            <SelectSheet>
              <Items values={formats} />
            </SelectSheet>
          </Select>
        </Field>
        <Button onPress={() => setSent(true)}>
          <ButtonText>Save</ButtonText>
        </Button>
      </View>
    </Preview>
  );
}

/** The Select screen: a menu and a sheet, one and several choices, the states of the field, its own items, a long list and the placement. */
export function SelectScreen() {
  const [container, setContainer] = useState<Container>('SelectMenu');
  const [variant, setVariant] = useState<Variant>('filled');
  const [count, setCount] = useState<Count>('4');
  const [flags, setFlags] = useState({
    multiple: false,
    invalid: false,
    disabled: false,
    SelectChevron: true,
    SelectItemCheck: true,
  });
  const [one, setOne] = useState<string | null>(null);
  const [several, setSeveral] = useState<string[]>([]);
  const [half, setHalf] = useState<Format | null>('Paper');
  const placement = useRef<LayerRef>(null);

  const text = flags.multiple ? several.join(', ') : (one ?? '');
  const parts = (
    <>
      <SelectTrigger
        variant={variant}
        invalid={flags.invalid}
        disabled={flags.disabled}
      >
        <SelectValue placeholder="Choose">{text}</SelectValue>
        {flags.SelectChevron && <SelectChevron />}
      </SelectTrigger>
      <List container={container}>
        {(count === '4' ? genres : chapters).map((value) => (
          <SelectItem key={value} value={value}>
            <SelectItemText>{value}</SelectItemText>
            {flags.SelectItemCheck && <SelectItemCheck />}
          </SelectItem>
        ))}
      </List>
    </>
  );

  return (
    <DemoScreen
      title="Select"
      description="A field that shows the chosen value, and opens a list of choices in a menu or in a bottom sheet."
    >
      <Playground
        align="stretch"
        result={`value: ${flags.multiple ? JSON.stringify(several) : JSON.stringify(one)}`}
        controls={
          <>
            <Control label="The part that holds the items">
              <SegmentedControl
                options={containers}
                value={container}
                onChange={setContainer}
              />
            </Control>
            <Control label="variant of SelectTrigger">
              <SegmentedControl
                options={variants}
                value={variant}
                onChange={setVariant}
              />
            </Control>
            <Control label="Props and parts">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
            <Control label="Items">
              <SegmentedControl
                options={counts}
                value={count}
                onChange={setCount}
              />
            </Control>
          </>
        }
      >
        {flags.multiple ? (
          <Select multiple value={several} onChange={setSeveral}>
            {parts}
          </Select>
        ) : (
          <Select value={one} onChange={setOne}>
            {parts}
          </Select>
        )}
      </Playground>

      <Section
        title="One choice"
        description="A press calls onChange, then closes the list. A press on the chosen item, or beside the list, only closes it. Poetry is disabled."
      >
        <OneChoice container="SelectMenu" />
        <OneChoice container="SelectSheet" />
      </Section>

      <Section
        title="Several choices"
        description="multiple: each press adds an item at the end, or removes it, and the list stays open. Press several items quickly."
      >
        <SeveralChoices container="SelectMenu" />
        <SeveralChoices container="SelectSheet" />
        <SeveralChoices
          container="SelectMenu"
          max={2}
          label="The app accepts two genres: it ignores the third one"
        />
      </Section>

      <Section title="States">
        <Preview>
          <Field>
            <FieldLabel>Placeholder</FieldLabel>
            <GenreSelect />
          </Field>
          <Field>
            <FieldLabel>With a value</FieldLabel>
            <GenreSelect initial="Mystery" />
          </Field>
          <Field>
            <FieldLabel>variant="outline"</FieldLabel>
            <GenreSelect variant="outline" />
          </Field>
          <Field>
            <FieldLabel>invalid</FieldLabel>
            <GenreSelect invalid />
            <FieldError>Choose a genre.</FieldError>
          </Field>
          <Field>
            <FieldLabel>variant="outline", invalid</FieldLabel>
            <GenreSelect variant="outline" invalid />
          </Field>
          <Field>
            <FieldLabel>disabled</FieldLabel>
            <GenreSelect disabled />
          </Field>
          <Field>
            <FieldLabel>disabled, with a value</FieldLabel>
            <GenreSelect disabled variant="outline" initial="Poetry" />
          </Field>
        </Preview>
      </Section>

      <Section
        title="In a form"
        description="Save with no genre: its field takes the error look. Open a list while the keyboard is open."
      >
        <BookForm />
      </Section>

      <Section
        title="Placement"
        description="The menu is as wide as the field. It opens under it, or above it when there is more room there."
      >
        <Preview align="center">
          <Button variant="outline" onPress={() => placement.current?.open()}>
            <ButtonText>Open the three places</ButtonText>
          </Button>
          <Layer ref={placement}>
            <PlacementScreen onClose={() => placement.current?.close()} />
          </Layer>
        </Preview>
      </Section>

      <Section
        title="Long list"
        description="Thirty items: the list scrolls when it is taller than the room."
      >
        <LongList container="SelectMenu" />
        <LongList container="SelectSheet" />
      </Section>

      <Section
        title="Items of its own"
        description="A row takes any children: here a Checkbox, drawn from useSelectItem, in place of SelectItemCheck. The field has an Icon."
      >
        <CustomItems container="SelectMenu" />
        <CustomItems container="SelectSheet" />
      </Section>

      <Section title="Edge cases">
        <Control label="A long value is cut in the field, and wraps in the list">
          <LongValue />
        </Control>
        <Control label="Two fields in a row, with layout flex: 1. The second menu has a layout.width, and is aligned with the end of its field">
          <Preview>
            <View layout={{ flexDirection: 'row', gap: spacing.md }}>
              <GenreSelect layout={{ flex: 1 }} />
              <Select value={half} onChange={setHalf}>
                <Trigger value={half} layout={{ flex: 1 }} />
                <SelectMenu layout={{ width: sizes.hitTarget * 5 }}>
                  <Items values={formats} />
                </SelectMenu>
              </Select>
            </View>
          </Preview>
        </Control>
      </Section>
      <Section
        title="Style"
        description="A style on SelectItem or SelectTrigger keeps the pressed and the disabled looks."
      >
        <StyledParts />
      </Section>
    </DemoScreen>
  );
}

function LongValue() {
  const [genre, setGenre] = useState<string | null>(longGenre);
  return (
    <Preview>
      <Select value={genre} onChange={setGenre}>
        <Trigger value={genre} />
        <SelectMenu>
          <Items values={[longGenre, ...genres]} />
        </SelectMenu>
      </Select>
    </Preview>
  );
}
