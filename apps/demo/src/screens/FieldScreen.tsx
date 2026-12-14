import { useState } from 'react';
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
import { Example } from '../components/molecules/Example';

type Format = 'paper' | 'ebook' | 'audio';
const formats: readonly SegmentedControlOption<Format>[] = [
  { value: 'paper', label: 'Paper' },
  { value: 'ebook', label: 'E-book' },
  { value: 'audio', label: 'Audio' },
];

/** The Field fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

/** The Field screen: the label, the description and the error around a control, an empty part, and the layout prop. */
export function FieldScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('not an email');
  const [format, setFormat] = useState<Format>('paper');
  const [note, setNote] = useState('');
  const [title, setTitle] = useState('');
  const [publisher, setPublisher] = useState('');
  const [narrow, setNarrow] = useState('');

  const emailError = email.includes('@')
    ? undefined
    : 'Enter a valid email address.';

  return (
    <DemoScreen
      title="Field"
      description="Label, help text and error message around a form control, built from parts. It passes nothing to the control."
    >
      <Example
        caption="FieldLabel, an Input, FieldDescription"
        result={`Value: "${name}"`}
        layout={fill}
      >
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input
            placeholder="Jim Hawkins"
            value={name}
            onChangeText={setName}
          />
          <FieldDescription>Shown on your reviews.</FieldDescription>
        </Field>
      </Example>

      <Example
        caption="FieldError, with invalid on the Input: the email needs an @. Without a message, FieldError draws nothing."
        result={`Value: "${email}"`}
        layout={fill}
      >
        <Field>
          <FieldLabel>Email</FieldLabel>
          <Input
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            invalid={emailError !== undefined}
          />
          <FieldError>{emailError}</FieldError>
        </Field>
      </Example>

      <Example
        caption="Another control: a SegmentedControl"
        result={`Selected: ${format}`}
        layout={fill}
      >
        <Field>
          <FieldLabel>Format</FieldLabel>
          <SegmentedControl
            options={formats}
            value={format}
            onChange={setFormat}
          />
          <FieldDescription>The format you read most.</FieldDescription>
        </Field>
      </Example>

      <Example
        caption="The parts in another order: FieldLabel, FieldDescription, then the Input"
        result={`Value: "${note}"`}
        layout={fill}
      >
        <Field>
          <FieldLabel>Note</FieldLabel>
          <FieldDescription>Only you can read it.</FieldDescription>
          <Input
            variant="outline"
            placeholder="A thought about the book"
            value={note}
            onChangeText={setNote}
          />
        </Field>
      </Example>

      <Example
        caption="A long FieldLabel is cut on one line. FieldDescription and FieldError wrap."
        result={`Value: "${title}"`}
        layout={fill}
      >
        <Field>
          <FieldLabel>
            The title of the book as it is printed on the cover of your edition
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
            This message is long enough to take two lines, and it wraps like the
            description above it.
          </FieldError>
        </Field>
      </Example>

      <Example
        caption={'FieldLabel color="secondary": the default is primary'}
        result={`Value: "${publisher}"`}
        layout={fill}
      >
        <Field>
          <FieldLabel color="secondary">Publisher</FieldLabel>
          <Input
            placeholder="Cassell and Company"
            value={publisher}
            onChangeText={setPublisher}
          />
        </Field>
      </Example>

      <Example
        caption="layout: merged into the column layout, here width: 240"
        result={`Value: "${narrow}"`}
      >
        <Field layout={{ width: 240 }}>
          <FieldLabel>Year</FieldLabel>
          <Input placeholder="1883" value={narrow} onChangeText={setNarrow} />
          <FieldDescription>The year of the first edition.</FieldDescription>
        </Field>
      </Example>
    </DemoScreen>
  );
}
