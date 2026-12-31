import { FabText } from '@kit/components/fab';
import {
  FabGroup,
  FabGroupContent,
  FabGroupItem,
  FabGroupItemIcon,
  FabGroupItemText,
  FabGroupTrigger,
  useFabGroup,
} from '@kit/components/fab-group';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { layerDelay, pressBack, tapAndWait, tapBackdrop } from '../helpers';

const camera = { sfSymbol: 'camera' };
const pencil = { sfSymbol: 'pencil' };

/** The text of the button: `Add`, or `Close` while the group is open. */
function TriggerText() {
  const { isOpen } = useFabGroup();
  return <FabText>{isOpen ? 'Close' : 'Add'}</FabText>;
}

/** A group with two actions, `Scan a book` and `Add by hand`. */
function Example({
  onScan = () => {},
  onAdd = () => {},
}: {
  onScan?: () => void;
  onAdd?: () => void;
}) {
  return (
    <FabGroup>
      <FabGroupTrigger>
        <TriggerText />
      </FabGroupTrigger>
      <FabGroupContent>
        <FabGroupItem onPress={onScan}>
          <FabGroupItemText>Scan a book</FabGroupItemText>
          <FabGroupItemIcon source={camera} />
        </FabGroupItem>
        <FabGroupItem onPress={onAdd}>
          <FabGroupItemText>Add by hand</FabGroupItemText>
          <FabGroupItemIcon source={pencil} />
        </FabGroupItem>
      </FabGroupContent>
    </FabGroup>
  );
}

async function open() {
  await userEvent.tap(screen.getByText('Add'));
  await screen.findByText('Scan a book');
}

test('the button opens the actions', async () => {
  await render(<Example />);
  expect(screen.queryByText('Scan a book')).toBeNull();

  await userEvent.tap(screen.getByText('Add'));

  expect(await screen.findByText('Scan a book')).not.toBeNull();
  expect(screen.getByText('Add by hand')).not.toBeNull();
});

test('useFabGroup gives isOpen to the button, and its copy above the backdrop', async () => {
  await render(<Example />);

  await open();

  // The button of the screen, and its copy in the layer.
  await waitFor(() => expect(screen.getAllByText('Close')).toHaveLength(2));
});

test('the press on an action calls its onPress only, once the group has left the screen', async () => {
  const isOnScreen: boolean[] = [];
  const onScan = () => {
    isOnScreen.push(screen.queryByText('Scan a book') !== null);
  };
  const onAdd = mock();
  await render(<Example onScan={onScan} onAdd={onAdd} />);
  await open();

  await userEvent.tap(screen.getByText('Scan a book'));

  await waitFor(() => expect(isOnScreen).toEqual([false]));
  expect(onAdd).not.toHaveBeenCalled();
  expect(screen.getByText('Add')).not.toBeNull();
});

test('a press beside the actions closes them, and calls no onPress', async () => {
  const onScan = mock();
  await render(<Example onScan={onScan} />);
  await open();

  await tapBackdrop();

  await waitFor(() => expect(screen.queryByText('Scan a book')).toBeNull());
  expect(onScan).not.toHaveBeenCalled();
});

test('a press on the button closes the actions', async () => {
  const onScan = mock();
  await render(<Example onScan={onScan} />);
  await open();
  await waitFor(() => expect(screen.getAllByText('Close')).toHaveLength(2));

  // The copy above the backdrop is the one that takes the press.
  const copy = screen.getAllByText('Close').at(-1);
  if (copy === undefined) throw new Error('There is no copy of the button.');
  await tapAndWait(copy, layerDelay);

  expect(screen.queryByText('Scan a book')).toBeNull();
  expect(screen.getByText('Add')).not.toBeNull();
  expect(onScan).not.toHaveBeenCalled();
});

test('the back action closes the actions', async () => {
  await render(<Example />);
  await open();

  await pressBack();

  await waitFor(() => expect(screen.queryByText('Scan a book')).toBeNull());
  expect(screen.getByText('Add')).not.toBeNull();
});

test('the parts throw outside a FabGroup', async () => {
  // React logs the error it catches: the test only checks the message.
  const error = console.error;
  console.error = () => {};
  try {
    await expect(
      render(<FabGroupItemText>Alone</FabGroupItemText>),
    ).rejects.toThrow('FabGroupItemText must be inside a FabGroupItem.');
  } finally {
    console.error = error;
  }
});
