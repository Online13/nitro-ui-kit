import {
  BottomSheet,
  BottomSheetBackdrop,
  BottomSheetContent,
  BottomSheetFloating,
  BottomSheetPage,
  BottomSheetStack,
  useBottomSheetStack,
  type BottomSheetProps,
  type BottomSheetRef,
} from '@kit/components/bottom-sheet';
import { Button, ButtonText } from '@kit/components/button';
import { Text } from '@kit/components/text';
import { describe, expect, mock, test } from 'bun:test';
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from 'nitro-ui-testing-library';
import { createRef, useState } from 'react';
import { pressBack, tapBackdrop } from '../helpers';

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

describe('BottomSheetStack', () => {
  /** Milliseconds of the fade between two pages, and a margin. */
  const fadeDelay = 400;

  /** A count that a press increases: it is lost when the page is unmounted. */
  function Counter({ label }: { label: string }) {
    const [count, setCount] = useState(0);
    return (
      <Button onPress={() => setCount(count + 1)}>
        <ButtonText>{`${label}: ${count}`}</ButtonText>
      </Button>
    );
  }

  /** Goes to a page with `useBottomSheetStack`. */
  function PushButton({ page }: { page: string }) {
    const { push } = useBottomSheetStack();
    return (
      <Button onPress={() => push(page)}>
        <ButtonText>{`Go to ${page}`}</ButtonText>
      </Button>
    );
  }

  /** What `useBottomSheetStack` gives, and its `pop`. */
  function StackState({ label }: { label: string }) {
    const { page, canGoBack, pop } = useBottomSheetStack();
    return (
      <Button onPress={pop}>
        <ButtonText>{`${label}: ${page}, ${canGoBack ? 'can' : 'cannot'} go back`}</ButtonText>
      </Button>
    );
  }

  /**
   * Renders a closed sheet with the pages `options`, `move` and `confirm`, and returns its ref. The
   * state of the stack is shown above the panel and above the stack.
   */
  async function renderStack(
    props: Omit<BottomSheetProps, 'children' | 'ref'> = {},
    onIndexChange?: (index: number) => void,
  ) {
    const ref = createRef<BottomSheetRef>();
    await render(
      <BottomSheet {...props} ref={ref}>
        <BottomSheetBackdrop />
        <BottomSheetFloating>
          <StackState label="Floating" />
        </BottomSheetFloating>
        <BottomSheetContent>
          <StackState label="Above" />
          <BottomSheetStack initialPage="options">
            <BottomSheetPage name="options">
              <Counter label="Options" />
              <PushButton page="move" />
            </BottomSheetPage>
            <BottomSheetPage
              name="move"
              snapPoints={['50%', '90%']}
              index={1}
              onIndexChange={onIndexChange}
            >
              <Counter label="Move" />
              <PushButton page="confirm" />
            </BottomSheetPage>
            <BottomSheetPage name="confirm">
              <Text>Confirm the move</Text>
            </BottomSheetPage>
          </BottomSheetStack>
        </BottomSheetContent>
      </BottomSheet>,
    );
    return ref;
  }

  /** Waits until `text` is shown, and the other pages are hidden. */
  async function expectPage(text: RegExp, hidden: RegExp[]) {
    await waitFor(() => expect(screen.queryByText(text)).not.toBeNull());
    await waitFor(() => {
      for (const other of hidden) expect(screen.queryByText(other)).toBeNull();
    });
  }

  test('the sheet opens on initialPage', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.open());

    await expectPage(/^Options/, [/^Move/, /^Confirm/]);
    expect(screen.queryByText('Above: options, cannot go back')).not.toBeNull();
  });

  test('push from a page shows the next page, and pop from the ref goes back', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.open());

    await userEvent.tap(screen.getByText('Go to move'));
    await expectPage(/^Move/, [/^Options/]);
    expect(screen.queryByText('Above: move, can go back')).not.toBeNull();

    await act(() => ref.current!.pop());
    await expectPage(/^Options/, [/^Move/]);
    expect(screen.queryByText('Above: options, cannot go back')).not.toBeNull();
  });

  test('push from the ref, and pop from BottomSheetFloating and from a view above the stack', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.open());
    await act(() => ref.current!.push('move'));
    await act(() => ref.current!.push('confirm'));
    await expectPage(/^Confirm/, [/^Move/, /^Options/]);

    await userEvent.tap(screen.getByText('Floating: confirm, can go back'));
    await expectPage(/^Move/, [/^Confirm/]);

    await userEvent.tap(screen.getByText('Above: move, can go back'));
    await expectPage(/^Options/, [/^Move/]);
  });

  test('a page under the current one keeps its state, and a popped page loses it', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.open());
    await userEvent.tap(screen.getByText('Options: 0'));
    await waitFor(() =>
      expect(screen.queryByText('Options: 1')).not.toBeNull(),
    );

    await act(() => ref.current!.push('move'));
    await expectPage(/^Move: 0/, [/^Options/]);
    await userEvent.tap(screen.getByText('Move: 0'));
    await waitFor(() => expect(screen.queryByText('Move: 1')).not.toBeNull());

    await act(() => ref.current!.pop());
    await expectPage(/^Options: 1/, [/^Move/]);

    await act(() => ref.current!.push('move'));
    await expectPage(/^Move: 0/, [/^Options/]);
  });

  test('the back action goes back one page, then closes the sheet', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.open());
    await act(() => ref.current!.push('move'));
    await expectPage(/^Move/, [/^Options/]);

    await pressBack();
    await expectPage(/^Options/, [/^Move/]);

    await pressBack();
    await waitFor(() => expect(screen.queryByText(/^Options/)).toBeNull());
  });

  test("with backBehavior 'block', the back action goes back one page, and does not close the sheet", async () => {
    const ref = await renderStack({ backBehavior: 'block' });
    await act(() => ref.current!.open());
    await act(() => ref.current!.push('move'));
    await expectPage(/^Move/, [/^Options/]);

    await pressBack();
    await expectPage(/^Options/, [/^Move/]);

    await pressBack();
    // Longer than the exit animation.
    await Bun.sleep(fadeDelay);
    expect(screen.queryByText(/^Options/)).not.toBeNull();
  });

  test('a press on the backdrop closes the sheet from any page', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.open());
    await act(() => ref.current!.push('move'));
    await expectPage(/^Move/, [/^Options/]);

    await tapBackdrop();

    await waitFor(() => expect(screen.queryByText(/^Move/)).toBeNull());
  });

  test('the sheet opens again on initialPage, and its pages lost their state', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.open());
    await userEvent.tap(screen.getByText('Options: 0'));
    await waitFor(() =>
      expect(screen.queryByText('Options: 1')).not.toBeNull(),
    );
    await act(() => ref.current!.push('move'));
    await expectPage(/^Move/, [/^Options/]);

    await act(() => ref.current!.close());
    await waitFor(() => expect(screen.queryByText(/^Move/)).toBeNull());
    await act(() => ref.current!.open());

    await expectPage(/^Options: 0/, [/^Move/]);
    expect(screen.queryByText('Above: options, cannot go back')).not.toBeNull();
  });

  test('push and pop do nothing while the sheet is closed', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.push('move'));
    await act(() => ref.current!.pop());

    await act(() => ref.current!.open());

    await expectPage(/^Options/, [/^Move/]);
  });

  test('push and pop during a fade leave the sheet on the right page', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.open());

    await act(() => ref.current!.push('move'));
    await act(() => ref.current!.push('confirm'));
    await act(() => ref.current!.pop());

    await expectPage(/^Move/, [/^Options/, /^Confirm/]);
    expect(screen.queryByText('Above: move, can go back')).not.toBeNull();
  });

  test('a change of page does not call onIndexChange', async () => {
    const onIndexChange = mock();
    const ref = await renderStack({}, onIndexChange);
    await act(() => ref.current!.open());

    await act(() => ref.current!.push('move'));
    await expectPage(/^Move/, [/^Options/]);
    await Bun.sleep(fadeDelay);

    expect(onIndexChange).not.toHaveBeenCalled();
  });

  test('push throws for a page that is not in the stack', async () => {
    const ref = await renderStack();
    await act(() => ref.current!.open());

    expect(() => ref.current!.push('unknown')).toThrow(
      "there is no BottomSheetPage named 'unknown'",
    );
  });
});
