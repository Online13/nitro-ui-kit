import {
  Select,
  SelectItem,
  SelectItemText,
  SelectMenu,
  SelectSheet,
  SelectTrigger,
  SelectValue,
} from '@kit/components/select';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { layerDelay, tapAndWait } from '../helpers';

const field = (
  <SelectTrigger>
    <SelectValue placeholder="Choose" />
  </SelectTrigger>
);
const items = (
  <>
    <SelectItem value="a">
      <SelectItemText>Item a</SelectItemText>
    </SelectItem>
    <SelectItem value="b">
      <SelectItemText>Item b</SelectItemText>
    </SelectItem>
    <SelectItem value="c" disabled>
      <SelectItemText>Item c</SelectItemText>
    </SelectItem>
  </>
);

async function openList() {
  await userEvent.tap(screen.getByText('Choose'));
  await screen.findByText('Item a');
}

test('a press on an item gives its value, and closes the list', async () => {
  const onChange = mock();
  await render(
    <Select value={null} onChange={onChange}>
      {field}
      <SelectMenu>{items}</SelectMenu>
    </Select>,
  );
  await openList();

  await userEvent.tap(screen.getByText('Item b'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['b']]));
  await waitFor(() => expect(screen.queryByText('Item b')).toBeNull());
});

test('a press on the chosen item only closes the list', async () => {
  const onChange = mock();
  await render(
    <Select value="a" onChange={onChange}>
      {field}
      <SelectMenu>{items}</SelectMenu>
    </Select>,
  );
  await openList();

  await userEvent.tap(screen.getByText('Item a'));

  await waitFor(() => expect(screen.queryByText('Item a')).toBeNull());
  expect(onChange).not.toHaveBeenCalled();
});

test('with multiple, a press adds an item, and the list stays open', async () => {
  const onChange = mock();
  await render(
    <Select multiple value={['a']} onChange={onChange}>
      {field}
      <SelectMenu>{items}</SelectMenu>
    </Select>,
  );
  await openList();

  await tapAndWait(screen.getByText('Item b'), layerDelay);

  expect(onChange.mock.calls).toEqual([[['a', 'b']]]);
  expect(screen.queryByText('Item b')).not.toBeNull();
});

test('with multiple, a press on a chosen item removes it', async () => {
  const onChange = mock();
  await render(
    <Select multiple value={['a', 'b']} onChange={onChange}>
      {field}
      <SelectMenu>{items}</SelectMenu>
    </Select>,
  );
  await openList();

  await userEvent.tap(screen.getByText('Item a'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([[['b']]]));
});

test('a press on a disabled item does nothing, and the list stays open', async () => {
  const onChange = mock();
  await render(
    <Select value={null} onChange={onChange}>
      {field}
      <SelectMenu>{items}</SelectMenu>
    </Select>,
  );
  await openList();

  await tapAndWait(screen.getByText('Item c'), layerDelay);

  expect(onChange).not.toHaveBeenCalled();
  expect(screen.queryByText('Item c')).not.toBeNull();
});

test('a disabled field does not open the list', async () => {
  await render(
    <Select value={null} onChange={() => {}}>
      <SelectTrigger disabled>
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectMenu>{items}</SelectMenu>
    </Select>,
  );

  await tapAndWait(screen.getByText('Choose'));

  expect(screen.queryByText('Item a')).toBeNull();
});

test('the list can be a SelectSheet', async () => {
  const onChange = mock();
  await render(
    <Select value={null} onChange={onChange}>
      {field}
      <SelectSheet>{items}</SelectSheet>
    </Select>,
  );
  await openList();

  await userEvent.tap(screen.getByText('Item b'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['b']]));
  await waitFor(() => expect(screen.queryByText('Item b')).toBeNull());
});

test('the text of the value takes the place of the placeholder', async () => {
  await render(<SelectValue placeholder="Choose">French</SelectValue>);

  expect(screen.queryByText('French')).not.toBeNull();
  expect(screen.queryByText('Choose')).toBeNull();
});
