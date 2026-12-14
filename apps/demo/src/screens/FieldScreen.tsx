import { useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { Button, ButtonText } from '../lib/ui/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '../lib/ui/field';
import { Input } from '../lib/ui/input';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { spacing } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

type Format = 'paper' | 'ebook' | 'audio';
const formats: readonly SegmentedControlOption<Format>[] = [
  { value: 'paper', label: 'Paper' },
  { value: 'ebook', label: 'E-book' },
  { value: 'audio', label: 'Audio' },
];

type Place = 'after' | 'before';
const places: readonly SegmentedControlOption<Place>[] = [
  { value: 'after', label: 'After the Input' },
  { value: 'before', label: 'Before it' },
];

const labelColors = toOptions(['primary', 'secondary'] as const);

/** The Field screen: its parts around an Input, a form of three Fields, long texts, and the layout prop. */
export function FieldScreen() {
  const [parts, setParts] = useState({
    FieldLabel: true,
    FieldDescription: true,
    FieldError: true,
  });
  const [place, setPlace] = useState<Place>('after');
  const [labelColor, setLabelColor] = useState<'primary' | 'secondary'>(
    'primary',
  );
  const [email, setEmail] = useState('not an email');
  const [name, setName] = useState('');
  const [format, setFormat] = useState<Format>('paper');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState<string>();
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');

  const emailError = email.includes('@')
    ? undefined
    : 'Enter a valid email address.';
  const description = parts.FieldDescription && (
    <FieldDescription>Used to sign in.</FieldDescription>
  );

  return (
    <DemoScreen
      title="Field"
      description="Label, help text and error message around a form control, built from parts. It passes nothing to the control."
    >
      <Playground
        align="stretch"
        result={`Value: "${email}"`}
        controls={
          <>
            <Control label="Parts inside the Field">
              <FlagChips flags={parts} onChange={setParts} />
            </Control>
            <Control label="FieldDescription is written">
              <SegmentedControl
                options={places}
                value={place}
                onChange={setPlace}
              />
            </Control>
            <Control label="color of FieldLabel">
              <SegmentedControl
                options={labelColors}
                value={labelColor}
                onChange={setLabelColor}
              />
            </Control>
          </>
        }
      >
        <Field>
          {parts.FieldLabel && (
            <FieldLabel color={labelColor}>Email</FieldLabel>
          )}
          {place === 'before' && description}
          <Input
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            invalid={emailError !== undefined}
          />
          {place === 'after' && description}
          {/* Without a message, FieldError draws nothing. */}
          {parts.FieldError && <FieldError>{emailError}</FieldError>}
        </Field>
      </Playground>

      <Section
        title="In a form"
        description="Three Fields, each around another control, spacing.lg apart."
      >
        <Preview
          result={
            saved === undefined ? 'Nothing saved yet.' : `Saved: ${saved}.`
          }
        >
          <View layout={{ gap: spacing.lg }}>
            <Field>
              <FieldLabel>Name</FieldLabel>
              <Input
                placeholder="Jim Hawkins"
                value={name}
                onChangeText={setName}
              />
              <FieldDescription>Shown on your reviews.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Format</FieldLabel>
              <SegmentedControl
                options={formats}
                value={format}
                onChange={setFormat}
              />
              <FieldDescription>The format you read most.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Note</FieldLabel>
              <Input
                variant="outline"
                placeholder="A thought about the book"
                value={note}
                onChangeText={setNote}
              />
            </Field>
            <Button onPress={() => setSaved(`"${name}", ${format}, "${note}"`)}>
              <ButtonText>Save</ButtonText>
            </Button>
          </View>
        </Preview>
      </Section>

      <Section title="Edge cases">
        <Control label="Long texts: FieldLabel is cut on one line, FieldDescription and FieldError wrap">
          <Preview>
            <Field>
              <FieldLabel>
                The title of the book as it is printed on the cover of your
                edition
              </FieldLabel>
              <Input
                placeholder="Treasure Island"
                value={title}
                onChangeText={setTitle}
                invalid
              />
              <FieldDescription>
                Write the title as it is printed on the cover, with its subtitle
                when it has one.
              </FieldDescription>
              <FieldError>
                This message is long enough to take two lines, and it wraps like
                the description above it.
              </FieldError>
            </Field>
          </Preview>
        </Control>
        <Control label="layout: merged into the column layout, here width: 240">
          <Preview align="start">
            <Field layout={{ width: 240 }}>
              <FieldLabel>Year</FieldLabel>
              <Input placeholder="1883" value={year} onChangeText={setYear} />
              <FieldDescription>
                The year of the first edition.
              </FieldDescription>
            </Field>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
