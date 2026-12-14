import { useRef, useState } from 'react';
import { Button, ButtonText } from '../lib/ui/button';
import { Icon } from '../lib/ui/icon';
import { Input, type InputHandle } from '../lib/ui/input';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Row } from '../components/atoms/Row';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { useTheme } from '../lib/theme/theme';

/** The Input fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

/** The Input screen: both variants, the error message, invalid, the leading slot, a press-only field and the ref. */
export function InputScreen() {
  const theme = useTheme();
  const [filled, setFilled] = useState('');
  const [outline, setOutline] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('not an email');
  const [invalid, setInvalid] = useState('');
  const [invalidOutline, setInvalidOutline] = useState('');
  const [search, setSearch] = useState('');
  const [focused, setFocused] = useState('');
  const field = useRef<InputHandle>(null);
  const open = usePressLog();
  const focus = usePressLog();

  const nameError =
    name.length > 0 && name.length < 3 ? 'At least 3 characters.' : undefined;
  const emailError = email.includes('@')
    ? undefined
    : 'Enter a valid email address.';

  return (
    <DemoScreen
      title="Input"
      description="Text field with a placeholder, an error message and an optional leading slot. The screen keeps the value."
    >
      <Example
        caption={'variant="filled" (the default), with a placeholder'}
        result={`Value: "${filled}"`}
        layout={fill}
      >
        <Input
          placeholder="Type something"
          value={filled}
          onChangeText={setFilled}
        />
      </Example>

      <Example
        caption={'variant="outline"'}
        result={`Value: "${outline}"`}
        layout={fill}
      >
        <Input
          variant="outline"
          placeholder="Type something"
          value={outline}
          onChangeText={setOutline}
        />
      </Example>

      <Example
        caption="error: the message shows under the field. The name needs 3 characters, the email an @."
        layout={fill}
      >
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
      </Example>

      <Example
        caption="invalid: the error look with no message, for a message written elsewhere, as in a FieldError"
        layout={fill}
      >
        <Input
          placeholder="Name"
          value={invalid}
          onChangeText={setInvalid}
          invalid
        />
        <Input
          variant="outline"
          placeholder="Email"
          value={invalidOutline}
          onChangeText={setInvalidOutline}
          invalid
        />
      </Example>

      <Example
        caption="leading: an Icon before the text"
        result={`Value: "${search}"`}
        layout={fill}
      >
        <Input
          placeholder="Search"
          value={search}
          onChangeText={setSearch}
          leading={<Icon source={icons.search} color={theme.onMuted} />}
        />
      </Example>

      <Example
        caption="onPress: a press-only field, it does not edit"
        result={open.result}
        layout={fill}
      >
        <Input
          placeholder="Search books"
          onPress={open.press('Empty field')}
          leading={<Icon source={icons.search} color={theme.onMuted} />}
        />
        <Input
          variant="outline"
          value="Treasure Island"
          onPress={open.press('Field with a value')}
        />
      </Example>

      <Example
        caption="ref: focus() and blur()"
        result={`${focus.result} Value: "${focused}"`}
        layout={fill}
      >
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
      </Example>
    </DemoScreen>
  );
}
