import { useRef, useState } from 'react';
import { Button, ButtonText } from '../lib/ui/button';
import { Field, FieldError } from '../lib/ui/field';
import { Icon } from '../lib/ui/icon';
import { Input, type InputRef, type InputVariant } from '../lib/ui/input';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Row } from '../components/atoms/Row';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const variantOptions = toOptions<InputVariant>(['filled', 'outline']);

/** The Input screen: both variants, invalid with a FieldError, a rejected edit, the leading slot, a press-only field and the ref. */
export function InputScreen() {
  const theme = useTheme();
  const [variant, setVariant] = useState<InputVariant>('filled');
  const [flags, setFlags] = useState({
    leading: false,
    invalid: false,
    disabled: false,
  });
  const [value, setValue] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('not an email');
  const [year, setYear] = useState('');
  const [focused, setFocused] = useState('');
  const [locked, setLocked] = useState(false);
  const [zip, setZip] = useState('');
  const field = useRef<InputRef>(null);
  const open = usePressLog();
  const focus = usePressLog();

  const nameError =
    name.length > 0 && name.length < 3 ? 'At least 3 characters.' : undefined;
  const emailError = email.includes('@')
    ? undefined
    : 'Enter a valid email address.';
  const search = <Icon source={icons.search} color={theme.onMuted} />;

  return (
    <DemoScreen
      title="Input"
      description="Text field with a placeholder and an optional leading slot. The screen keeps the value."
    >
      <Playground
        align="stretch"
        result={`Value: "${value}"`}
        controls={
          <>
            <Control label="variant">
              <SegmentedControl
                options={variantOptions}
                value={variant}
                onChange={setVariant}
              />
            </Control>
            <Control label="leading: an Icon before the text. invalid: the error look. disabled: dimmed, does not edit.">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <Input
          variant={variant}
          placeholder="Type something"
          value={value}
          onChangeText={setValue}
          leading={flags.leading ? search : undefined}
          invalid={flags.invalid}
          disabled={flags.disabled}
        />
      </Playground>

      <Section
        title="Validation"
        description="invalid, and a FieldError in a Field, set by the screen: the name needs 3 characters, the email an @."
      >
        <Preview>
          <Field>
            <Input
              placeholder="Name"
              value={name}
              onChangeText={setName}
              invalid={nameError !== undefined}
            />
            <FieldError>{nameError}</FieldError>
          </Field>
          <Field>
            <Input
              variant="outline"
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              invalid={emailError !== undefined}
            />
            <FieldError>{emailError}</FieldError>
          </Field>
        </Preview>
      </Section>

      <Section
        title="Rejected edit"
        description="The screen takes digits only. When it keeps its value, the field puts the previous text back."
      >
        <Preview result={`Year: "${year}"`}>
          <Input
            placeholder="Year"
            value={year}
            onChangeText={(text) => {
              if (/^\d*$/.test(text)) setYear(text);
            }}
          />
        </Preview>
      </Section>

      <Section
        title="Press-only"
        description="onPress: the field does not edit, it takes the press."
      >
        <Preview result={open.result}>
          <Input
            placeholder="Search books"
            onPress={open.press('Empty field')}
            leading={search}
          />
          <Input
            variant="outline"
            value="Treasure Island"
            onPress={open.press('Field with a value')}
          />
          <Input
            value="disabled"
            onPress={open.press('Disabled field')}
            disabled
          />
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="layout: merged into the layout of the field row, here width: 160."
      >
        <Preview align="start">
          <Input
            placeholder="Zip code"
            value={zip}
            onChangeText={setZip}
            layout={{ width: 160 }}
          />
        </Preview>
      </Section>

      <Section
        title="Focus"
        description="ref: focus() and blur(). On a disabled field, focus() does nothing. A field that becomes disabled loses the focus."
      >
        <Preview result={`${focus.result} Value: "${focused}"`}>
          <Input
            ref={field}
            placeholder="Focused from the buttons"
            value={focused}
            onChangeText={setFocused}
            disabled={locked}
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
            <Button
              variant="outline"
              size="small"
              onPress={() => setLocked((current) => !current)}
            >
              <ButtonText>{locked ? 'Enable' : 'Disable'}</ButtonText>
            </Button>
          </Row>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
