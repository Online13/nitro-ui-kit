import {
  BottomSheet,
  BottomSheetBackdrop,
  BottomSheetContent,
  BottomSheetFloating,
  type BottomSheetProps,
  type BottomSheetRef,
} from '@kit/components/bottom-sheet';
import { Text } from '@kit/components/text';
import { expect, mock, test } from 'bun:test';
import { act, render, screen, waitFor } from 'nitro-ui-testing-library';
import { createRef } from 'react';
import { tapBackdrop } from '../helpers';

// The heights, the snap points and the drag of the handle need a real layout: they are checked on
// a device.

/** Renders a closed sheet with the text `Filters`, and returns its ref. */
async function renderSheet(
  props: Omit<BottomSheetProps, 'children' | 'ref'> = {},
) {
  const ref = createRef<BottomSheetRef>();
  await render(
    <BottomSheet {...props} ref={ref}>
      <BottomSheetBackdrop />
      <BottomSheetFloating>
        <Text>Map</Text>
      </BottomSheetFloating>
      <BottomSheetContent>
        <Text>Filters</Text>
      </BottomSheetContent>
    </BottomSheet>,
  );
  return ref;
}

test('the content is mounted only while the sheet is open', async () => {
  const ref = await renderSheet();
  expect(screen.queryByText('Filters')).toBeNull();

  await act(() => ref.current!.open());
  expect(screen.queryByText('Filters')).not.toBeNull();
  expect(screen.queryByText('Map')).not.toBeNull();

  await act(() => ref.current!.close());
  await waitFor(() => expect(screen.queryByText('Filters')).toBeNull());
  expect(screen.queryByText('Map')).toBeNull();
});

test('onDismiss is called after the exit', async () => {
  const onDismiss = mock();
  const ref = await renderSheet({ onDismiss });
  await act(() => ref.current!.open());

  await act(() => ref.current!.close());

  // The exit animation is running.
  expect(onDismiss).not.toHaveBeenCalled();
  await waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1));
});

test('a press beside the sheet closes it', async () => {
  const ref = await renderSheet();
  await act(() => ref.current!.open());

  await tapBackdrop();

  await waitFor(() => expect(screen.queryByText('Filters')).toBeNull());
});

test("with backBehavior 'block', a press beside the sheet does nothing", async () => {
  const ref = await renderSheet({ backBehavior: 'block' });
  await act(() => ref.current!.open());

  await tapBackdrop();
  // Longer than the exit animation.
  await Bun.sleep(400);

  expect(screen.queryByText('Filters')).not.toBeNull();
});
