import { Input, type InputRef } from '@kit/components/input';
import { expect, mock, test } from 'bun:test';
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from 'nitro-ui-testing-library';
import { createRef, useState } from 'react';

test('typing calls onChangeText with the new text', async () => {
  const onChangeText = mock();
  await render(<Input value="ab" onChangeText={onChangeText} />);

  await userEvent.type(screen.getByDisplayValue('ab'), 'c');

  expect(onChangeText.mock.calls).toEqual([['abc']]);
});

test('an edit that the app rejects does not stay in the field', async () => {
  // The app keeps `value` unchanged.
  await render(<Input value="ab" onChangeText={() => {}} />);
  const field = screen.getByDisplayValue('ab');

  await userEvent.type(field, 'c');

  expect(field).toHaveDisplayValue('ab');
});

test('an edit that the app changes shows the text of the app', async () => {
  function UpperCaseInput() {
    const [value, setValue] = useState('');
    return (
      <Input
        value={value}
        onChangeText={(text) => setValue(text.toUpperCase())}
        placeholder="Code"
      />
    );
  }
  await render(<UpperCaseInput />);
  const field = screen.getByPlaceholderText('Code');

  await userEvent.type(field, 'abc');

  expect(field).toHaveDisplayValue('ABC');
});

test('the field shows a new value given by the app', async () => {
  await render(<Input value="ab" onChangeText={() => {}} />);
  const field = screen.getByDisplayValue('ab');

  await screen.rerender(<Input value="" onChangeText={() => {}} />);

  expect(field).toHaveDisplayValue('');
});

test('the ref gives and takes the focus', async () => {
  const ref = createRef<InputRef>();
  await render(<Input ref={ref} value="ab" onChangeText={() => {}} />);
  const field = screen.getByDisplayValue('ab').refValue;

  await act(() => ref.current!.focus());
  expect(field).toHaveProperty('isFocused', true);

  await act(() => ref.current!.blur());
  expect(field).toHaveProperty('isFocused', false);
});

test('with onPress, a press calls it', async () => {
  const onPress = mock();
  await render(<Input onPress={onPress} placeholder="Search" />);

  await userEvent.tap(screen.getByText('Search'));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});

test('with onPress, the value takes the place of the placeholder', async () => {
  await render(<Input onPress={() => {}} value="Dune" placeholder="Search" />);

  expect(screen.queryByText('Dune')).not.toBeNull();
  expect(screen.queryByText('Search')).toBeNull();
});
