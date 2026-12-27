import {
  createSnackbar,
  snackbar,
  type Snackbar,
  type SnackbarOptions,
} from '@kit/components/snackbar';
import { Text } from '@kit/components/text';
import { expect, mock, test } from 'bun:test';
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from 'nitro-ui-testing-library';
import { drag, setSize } from '../helpers';

/** A new snackbar for each test, so that no message is left from the one before. */
function createTextSnackbar(options?: SnackbarOptions) {
  return createSnackbar<string>({
    ...options,
    component: ({ data }) => <Text>{data}</Text>,
  });
}

async function show(
  target: Snackbar<string>,
  text: string,
  options?: SnackbarOptions,
) {
  let id = -1;
  await act(() => {
    id = target.show(text, options);
  });
  return id;
}

test('a snackbar leaves at the end of its duration', async () => {
  const target = createTextSnackbar({ duration: 100 });
  await render(<target.Host />);

  await show(target, 'Saved');
  expect(screen.queryByText('Saved')).not.toBeNull();

  await waitFor(() => expect(screen.queryByText('Saved')).toBeNull());
});

test('the options of show win over those of createSnackbar', async () => {
  const target = createTextSnackbar({ duration: 50 });
  await render(<target.Host />);

  await show(target, 'Saved', { duration: Infinity });
  // Longer than 50 ms and the exit.
  await Bun.sleep(500);

  expect(screen.queryByText('Saved')).not.toBeNull();
});

test('a new snackbar replaces the one on the screen', async () => {
  const target = createTextSnackbar({ duration: Infinity });
  await render(<target.Host />);
  await show(target, 'First');

  await show(target, 'Second');

  await waitFor(() => expect(screen.queryByText('First')).toBeNull());
  expect(screen.queryByText('Second')).not.toBeNull();
});

test('close closes a snackbar before the end of its duration', async () => {
  const target = createTextSnackbar({ duration: Infinity });
  await render(<target.Host />);
  const id = await show(target, 'Saved');

  await act(() => target.close(id));

  await waitFor(() => expect(screen.queryByText('Saved')).toBeNull());
});

test('a swipe down closes it', async () => {
  const target = createTextSnackbar({ duration: Infinity });
  await render(<target.Host />);
  await show(target, 'Saved');
  const text = screen.getByText('Saved');
  setSize(text.parent!, { width: 300, height: 40 });

  await drag(text, [{ y: 10 }, { y: 30 }]);

  await waitFor(() => expect(screen.queryByText('Saved')).toBeNull());
});

test('a swipe that is too short does not close it', async () => {
  const target = createTextSnackbar({ duration: Infinity });
  await render(<target.Host />);
  await show(target, 'Saved');
  const text = screen.getByText('Saved');
  setSize(text.parent!, { width: 300, height: 40 });

  await drag(text, [{ y: 10 }]);
  await Bun.sleep(400);

  expect(screen.queryByText('Saved')).not.toBeNull();
});

test('with swipeToClose={false}, a swipe does not close it', async () => {
  const target = createTextSnackbar({
    duration: Infinity,
    swipeToClose: false,
  });
  await render(<target.Host />);
  await show(target, 'Saved');
  const text = screen.getByText('Saved');
  setSize(text.parent!, { width: 300, height: 40 });

  await drag(text, [{ y: 10 }, { y: 30 }]);
  await Bun.sleep(400);

  expect(screen.queryByText('Saved')).not.toBeNull();
});

test('the action of the default snackbar runs, then the snackbar leaves', async () => {
  const onPress = mock();
  await render(<snackbar.Host />);
  await act(() => {
    snackbar.show(
      { message: 'Deleted', action: { label: 'Undo', onPress } },
      { duration: Infinity },
    );
  });

  await userEvent.tap(screen.getByText('Undo'));

  await waitFor(() => expect(screen.queryByText('Deleted')).toBeNull());
  expect(onPress).toHaveBeenCalledTimes(1);
});
