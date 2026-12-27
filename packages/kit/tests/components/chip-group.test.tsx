import { ChipGroup } from '@kit/components/chip-group';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { tapAndWait } from '../helpers';

const options = [
  { value: 'a', label: 'Label a' },
  { value: 'b', label: 'Label b' },
] as const;

test('a press on another chip gives its value', async () => {
  const onChange = mock();
  await render(<ChipGroup options={options} value="a" onChange={onChange} />);

  await userEvent.tap(screen.getByText('Label b'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['b']]));
});

test('a press on the selected chip does nothing', async () => {
  const onChange = mock();
  await render(<ChipGroup options={options} value="a" onChange={onChange} />);

  await tapAndWait(screen.getByText('Label a'));

  expect(onChange).not.toHaveBeenCalled();
});

test('with deselectable, a press on the selected chip gives null', async () => {
  const onChange = mock();
  await render(
    <ChipGroup options={options} value="a" onChange={onChange} deselectable />,
  );

  await userEvent.tap(screen.getByText('Label a'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([[null]]));
});

test('with deselectable, a press on another chip gives its value', async () => {
  const onChange = mock();
  await render(
    <ChipGroup options={options} value="a" onChange={onChange} deselectable />,
  );

  await userEvent.tap(screen.getByText('Label b'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['b']]));
});
