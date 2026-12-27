import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  type DialogProps,
  type DialogRef,
} from '@kit/components/dialog';
import { expect, mock, test } from 'bun:test';
import { act, render, screen, waitFor } from 'nitro-ui-testing-library';
import { createRef } from 'react';
import { tapBackdrop } from '../helpers';

/** Renders a closed dialog with the title `Delete?`, and returns its ref. */
async function renderDialog(props: Omit<DialogProps, 'children' | 'ref'> = {}) {
  const ref = createRef<DialogRef>();
  await render(
    <Dialog {...props} ref={ref}>
      <DialogBackdrop />
      <DialogContent>
        <DialogTitle>Delete?</DialogTitle>
      </DialogContent>
    </Dialog>,
  );
  return ref;
}

test('the content is mounted only while the dialog is open', async () => {
  const ref = await renderDialog();
  expect(screen.queryByText('Delete?')).toBeNull();

  await act(() => ref.current!.open());
  expect(screen.queryByText('Delete?')).not.toBeNull();

  await act(() => ref.current!.close());
  await waitFor(() => expect(screen.queryByText('Delete?')).toBeNull());
});

test('onShow is called on opening, and onDismiss after the exit', async () => {
  const onShow = mock();
  const onDismiss = mock();
  const ref = await renderDialog({ onShow, onDismiss });

  await act(() => ref.current!.open());
  expect(onShow).toHaveBeenCalledTimes(1);

  await act(() => ref.current!.close());
  // The exit animation is running.
  expect(onDismiss).not.toHaveBeenCalled();
  await waitFor(() => expect(onDismiss).toHaveBeenCalledTimes(1));
});

test('a press beside the dialog closes it', async () => {
  const ref = await renderDialog();
  await act(() => ref.current!.open());

  await tapBackdrop();

  await waitFor(() => expect(screen.queryByText('Delete?')).toBeNull());
});

test("with backBehavior 'block', a press beside the dialog does nothing", async () => {
  const ref = await renderDialog({ backBehavior: 'block' });
  await act(() => ref.current!.open());

  await tapBackdrop();
  // Longer than the exit animation.
  await Bun.sleep(400);

  expect(screen.queryByText('Delete?')).not.toBeNull();
});
