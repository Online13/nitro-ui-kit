import { Pressable } from '@kit/components/pressable';
import { mock, test, expect } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { nextGesture } from '../__mocks__/fake-pressable';

test('a press on a pressable calls the onPress callback', async () => {
  const onPress = mock();
  await render(<Pressable onPress={onPress} />);

  await userEvent.tap(screen.root!);

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});

test('a press on a disabled pressable does not call the onPress callback', async () => {
  const onPress = mock();
  await render(<Pressable onPress={onPress} disabled />);

  await userEvent.tap(screen.root!);
  await Bun.sleep(500);

  expect(onPress).not.toHaveBeenCalled();
});

test('a press on a pressable calls the onPressedChange callback', async () => {
  const onPressedChange = mock();
  await render(<Pressable onPressedChange={onPressedChange} />);

  await userEvent.tap(screen.root!);

  await waitFor(() =>
    expect(onPressedChange.mock.calls).toEqual([[true], [false]]),
  );
});

test('a cancelled press does not call the onPress callback', async () => {
  const onPress = mock();
  await render(<Pressable onPress={onPress} />);

  nextGesture('cancel');
  await userEvent.tap(screen.root!);
  // onPress runs after the press animation: leave it the time to run.
  await Bun.sleep(500);

  expect(onPress).not.toHaveBeenCalled();
});

test('a long press calls the onLongPress callback, and not onPress', async () => {
  const onPress = mock();
  const onLongPress = mock();
  await render(<Pressable onPress={onPress} onLongPress={onLongPress} />);

  nextGesture('long');
  await userEvent.tap(screen.root!);
  await Bun.sleep(500);

  expect(onLongPress).toHaveBeenCalledTimes(1);
  expect(onPress).not.toHaveBeenCalled();
});
