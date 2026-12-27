import {
  createToast,
  type Toast,
  type ToastOptions,
} from '@kit/components/toast';
import { Text } from '@kit/components/text';
import { expect, test } from 'bun:test';
import { act, render, screen, waitFor } from 'nitro-ui-testing-library';
import { drag, setSize } from '../helpers';

/** A new toast for each test, so that no message is left from the one before. */
function createTextToast(options?: ToastOptions) {
  return createToast<string>({
    ...options,
    component: ({ data }) => <Text>{data}</Text>,
  });
}

async function show(
  target: Toast<string>,
  text: string,
  options?: ToastOptions,
) {
  let id = -1;
  await act(() => {
    id = target.show(text, options);
  });
  return id;
}

test('a toast leaves at the end of its duration', async () => {
  const target = createTextToast({ duration: 100 });
  await render(<target.Host />);

  await show(target, 'Saved');
  expect(screen.queryByText('Saved')).not.toBeNull();

  await waitFor(() => expect(screen.queryByText('Saved')).toBeNull());
});

test('the options of show win over those of createToast', async () => {
  const target = createTextToast({ duration: 50 });
  await render(<target.Host />);

  await show(target, 'Saved', { duration: Infinity });
  // Longer than 50 ms and the exit.
  await Bun.sleep(400);

  expect(screen.queryByText('Saved')).not.toBeNull();
});

test('a fourth toast closes the oldest', async () => {
  const target = createTextToast({ duration: Infinity });
  await render(<target.Host />);
  await show(target, 'One');
  await show(target, 'Two');
  await show(target, 'Three');
  expect(screen.queryByText('One')).not.toBeNull();

  await show(target, 'Four');

  await waitFor(() => expect(screen.queryByText('One')).toBeNull());
  expect(screen.queryByText('Two')).not.toBeNull();
  expect(screen.queryByText('Three')).not.toBeNull();
  expect(screen.queryByText('Four')).not.toBeNull();
});

test('close closes that toast only', async () => {
  const target = createTextToast({ duration: Infinity });
  await render(<target.Host />);
  const id = await show(target, 'One');
  await show(target, 'Two');

  await act(() => target.close(id));

  await waitFor(() => expect(screen.queryByText('One')).toBeNull());
  expect(screen.queryByText('Two')).not.toBeNull();
});

test('a swipe up closes it', async () => {
  const target = createTextToast({ duration: Infinity });
  await render(<target.Host />);
  await show(target, 'Saved');
  const text = screen.getByText('Saved');
  setSize(text.parent!, { width: 300, height: 40 });

  await drag(text, [{ y: -10 }, { y: -30 }]);

  await waitFor(() => expect(screen.queryByText('Saved')).toBeNull());
});

test('with swipeToClose={false}, a swipe does not close it', async () => {
  const target = createTextToast({ duration: Infinity, swipeToClose: false });
  await render(<target.Host />);
  await show(target, 'Saved');
  const text = screen.getByText('Saved');
  setSize(text.parent!, { width: 300, height: 40 });

  await drag(text, [{ y: -10 }, { y: -30 }]);
  await Bun.sleep(400);

  expect(screen.queryByText('Saved')).not.toBeNull();
});
