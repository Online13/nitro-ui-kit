import { useRef, useState } from 'react';
import { Button, ButtonText } from '../lib/ui/button';
import { Icon } from '../lib/ui/icon';
import { Input, type InputHandle, type InputVariant } from '../lib/ui/input';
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

/** The Input screen: both variants, the error message, invalid, the leading slot, a press-only field and the ref. */
export function InputScreen() {
  const theme = useTheme();
  const [variant, setVariant] = useState<InputVariant>('filled');
  const [flags, setFlags] = useState({
    leading: false,
    error: false,
    invalid: false,
  });
  const [value, setValue] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('not an email');
  const [focused, setFocused] = useState('');
  const field = useRef<InputHandle>(null);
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
      description="Text field with a placeholder, an error message and an optional leading slot. The screen keeps the value."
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
            <Control label="leading: an Icon before the text. error: a message under the field. invalid: the error look with no message.">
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
          error={flags.error ? 'This is the error message.' : undefined}
          invalid={flags.invalid}
        />
      </Playground>

      <Section
        title="Validation"
        description="error, set by the screen: the name needs 3 characters, the email an @."
      >
        <Preview>
          <Input
            placeholder="Name"
            value={name}
            onChangeText={setName}
            error={nameError}
          />
          <Input
            variant="outline"
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            error={emailError}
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
        </Preview>
      </Section>

      <Section title="Focus" description="ref: focus() and blur().">
        <Preview result={`${focus.result} Value: "${focused}"`}>
          <Input
            ref={field}
            placeholder="Focused from the buttons"
            value={focused}
            onChangeText={setFocused}
          />
          <Row>
            <Button
              variant="contained"
              size="small"
              onPress={() => {
                field.current?.focus();
                focus.press('focus()')();
              }}
            >
              <ButtonText>focus()</ButtonText>
            </Button>
            <Button
              variant="contained"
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
