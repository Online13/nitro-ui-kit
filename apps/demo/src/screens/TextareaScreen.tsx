import { useRef, useState } from 'react';
import { Button, ButtonText } from '../lib/ui/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '../lib/ui/field';
import { SegmentedControl } from '../lib/ui/segmented-control';
import {
  Textarea,
  type TextareaRef,
  type TextareaVariant,
} from '../lib/ui/textarea';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Row } from '../components/atoms/Row';
import { usePressLog } from '../hooks/usePressLog';
import { toOptions } from '../utils/options';

const variantOptions = toOptions<TextareaVariant>(['filled', 'outline']);

const minRowsValues = ['1', '3', '5'] as const;
type MinRows = (typeof minRowsValues)[number];
const minRowsOptions = toOptions(minRowsValues);

const maxRowsValues = ['none', '3', '5', '8'] as const;
type MaxRows = (typeof maxRowsValues)[number];
const maxRowsOptions = toOptions(maxRowsValues);

/** Longest note of the form example. */
const NOTE_LIMIT = 140;

const longText =
  'Ishmael signs on to the whaler Pequod. Its captain, Ahab, hunts the white whale that took his leg, and will risk the whole crew to find it.\n\nType more lines to see the field grow.';

/** The number of lines of a text, counted by its line breaks. */
function lineCount(text: string): number {
  return text === '' ? 0 : text.split('\n').length;
}

/** The Textarea screen: both variants, minRows and maxRows, the error look, in a Field, and the ref. */
export function TextareaScreen() {
  const [variant, setVariant] = useState<TextareaVariant>('filled');
  const [minRows, setMinRows] = useState<MinRows>('3');
  const [maxRows, setMaxRows] = useState<MaxRows>('5');
  const [flags, setFlags] = useState({ invalid: false, disabled: false });
  const [value, setValue] = useState('');
  const [growing, setGrowing] = useState(longText);
  const [bounded, setBounded] = useState(longText);
  const [fixed, setFixed] = useState(longText);
  const [review, setReview] = useState('');
  const [comment, setComment] = useState('Too short');
  const [note, setNote] = useState('');
  const [focused, setFocused] = useState('');
  const [half, setHalf] = useState('');
  const field = useRef<TextareaRef>(null);
  const focus = usePressLog();

  const reviewError =
    review.length > 0 && review.length < 20
      ? 'At least 20 characters.'
      : undefined;
  const noteError =
    note.length > NOTE_LIMIT
      ? `${note.length - NOTE_LIMIT} characters too many.`
      : undefined;

  return (
    <DemoScreen
      title="Textarea"
      description="Text field of several lines. It grows with its text from minRows to maxRows, then scrolls inside. The screen keeps the value."
    >
      <Playground
        align="stretch"
        result={`${value.length} characters, ${lineCount(value)} lines.`}
        controls={
          <>
            <Control label="variant">
              <SegmentedControl
                options={variantOptions}
                value={variant}
                onChange={setVariant}
              />
            </Control>
            <Control label="minRows">
              <SegmentedControl
                options={minRowsOptions}
                value={minRows}
                onChange={setMinRows}
              />
            </Control>
            <Control label="maxRows">
              <SegmentedControl
                options={maxRowsOptions}
                value={maxRows}
                onChange={setMaxRows}
              />
            </Control>
            <Control label="invalid: the error look. disabled: dimmed, does not edit.">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <Textarea
          variant={variant}
          minRows={Number(minRows)}
          maxRows={maxRows === 'none' ? undefined : Number(maxRows)}
          placeholder="Write a note"
          value={value}
          onChangeText={setValue}
          invalid={flags.invalid}
          disabled={flags.disabled}
        />
      </Playground>

      <Section
        title="Height"
        description="Each field starts with text: type new lines to see it grow."
      >
        <Control label="No maxRows: grows with its text, with no limit">
          <Preview>
            <Textarea value={growing} onChangeText={setGrowing} />
          </Preview>
        </Control>
        <Control label="minRows={2} maxRows={4}: grows to 4 lines, then scrolls">
          <Preview>
            <Textarea
              minRows={2}
              maxRows={4}
              value={bounded}
              onChangeText={setBounded}
            />
          </Preview>
        </Control>
        <Control label="minRows={3} maxRows={3}: a fixed height that scrolls">
          <Preview>
            <Textarea
              variant="outline"
              minRows={3}
              maxRows={3}
              value={fixed}
              onChangeText={setFixed}
            />
          </Preview>
        </Control>
      </Section>

      <Section
        title="Error state"
        description="invalid draws a destructive border. The message goes in a FieldError."
      >
        <Control label="invalid and a FieldError, set by the screen: at least 20 characters">
          <Preview>
            <Field>
              <Textarea
                placeholder="Your review"
                value={review}
                onChangeText={setReview}
                invalid={reviewError !== undefined}
              />
              <FieldError>{reviewError}</FieldError>
            </Field>
          </Preview>
        </Control>
        <Control label="invalid, in both variants">
          <Preview>
            <Textarea
              variant="outline"
              value={comment}
              onChangeText={setComment}
              invalid
            />
            <Textarea value={comment} onChangeText={setComment} invalid />
          </Preview>
        </Control>
      </Section>

      <Section
        title="In a form"
        description={`In a Field, with a FieldDescription, and a FieldError past ${NOTE_LIMIT} characters.`}
      >
        <Preview>
          <Field>
            <FieldLabel>Note</FieldLabel>
            <Textarea
              variant="outline"
              minRows={4}
              maxRows={8}
              placeholder="What did you think of it?"
              value={note}
              onChangeText={setNote}
              invalid={noteError !== undefined}
            />
            <FieldDescription>
              {`${note.length} / ${NOTE_LIMIT}. Only you can see it.`}
            </FieldDescription>
            <FieldError>{noteError}</FieldError>
          </Field>
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="layout: merged into the layout of the field, here width: '60%'."
      >
        <Preview>
          <Textarea
            minRows={2}
            placeholder="A short note"
            value={half}
            onChangeText={setHalf}
            layout={{ width: '60%' }}
          />
        </Preview>
      </Section>

      <Section title="Focus" description="ref: focus() and blur().">
        <Preview result={`${focus.result} Value: "${focused}"`}>
          <Textarea
            ref={field}
            minRows={2}
            placeholder="Focused from the buttons"
            value={focused}
            onChangeText={setFocused}
          />
          <Row>
            <Button
              variant="outline"
              size="small"
              onPress={() => {
                field.current?.focus();
                focus.press('focus()')();
              }}
            >
              <ButtonText>focus()</ButtonText>
            </Button>
            <Button
              variant="outline"
              size="small"
              onPress={() => {
                field.current?.blur();
                focus.press('blur()')();
              }}
            >
              <ButtonText>blur()</ButtonText>
            </Button>
          </Row>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
