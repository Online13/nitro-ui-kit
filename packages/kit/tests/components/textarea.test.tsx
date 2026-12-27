import { Textarea } from '@kit/components/textarea';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent } from 'nitro-ui-testing-library';

test('typing calls onChangeText with the new text', async () => {
  const onChangeText = mock();
  await render(<Textarea value="ab" onChangeText={onChangeText} />);

  await userEvent.type(screen.getByDisplayValue('ab'), 'c');

  expect(onChangeText.mock.calls).toEqual([['abc']]);
});

test('an edit that the app rejects does not stay in the field', async () => {
  // The app keeps `value` unchanged.
  await render(<Textarea value="ab" onChangeText={() => {}} />);
  const field = screen.getByDisplayValue('ab');

  await userEvent.type(field, 'c');

  expect(field).toHaveDisplayValue('ab');
});

test('the field shows a new value given by the app', async () => {
  await render(<Textarea value="ab" onChangeText={() => {}} />);
  const field = screen.getByDisplayValue('ab');

  await screen.rerender(<Textarea value="" onChangeText={() => {}} />);

  expect(field).toHaveDisplayValue('');
});
