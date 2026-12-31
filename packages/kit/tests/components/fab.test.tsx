import { createRef } from 'react';
import type { ViewRef } from 'nitro-ui-renderer';
import { Fab, FabIcon, FabText } from '@kit/components/fab';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { tapAndWait, type Element } from '../helpers';

test('a press calls onPress', async () => {
  const onPress = mock();
  await render(
    <Fab onPress={onPress}>
      <FabText>New</FabText>
    </Fab>,
  );

  await userEvent.tap(screen.getByText('New'));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});

test('a press on a disabled fab does nothing', async () => {
  const onPress = mock();
  await render(
    <Fab onPress={onPress} disabled>
      <FabText>New</FabText>
    </Fab>,
  );

  await tapAndWait(screen.getByText('New'));

  expect(onPress).not.toHaveBeenCalled();
});

test('an edge given in layout replaces the opposite one', async () => {
  await render(
    <Fab onPress={mock()} layout={{ left: 8, top: 12 }}>
      <FabText>New</FabText>
    </Fab>,
  );

  expect(screen.root).toHaveLayout({
    left: 8,
    right: undefined,
    top: 12,
    bottom: undefined,
  });
});

/** The images on the screen, the icons included. */
function images(): Element[] {
  const found: Element[] = [];
  const walk = (element: Element) => {
    if (element.type === 'Image') found.push(element);
    for (const child of element.children) {
      if (typeof child !== 'string') walk(child);
    }
  };
  walk(screen.container);
  return found;
}

test('a new FabIcon source fades in over the old one, which then leaves', async () => {
  const { rerender } = await render(
    <Fab onPress={mock()}>
      <FabIcon source={{ sfSymbol: 'plus' }} />
    </Fab>,
  );
  expect(images()).toHaveLength(1);

  await rerender(
    <Fab onPress={mock()}>
      <FabIcon source={{ sfSymbol: 'xmark' }} />
    </Fab>,
  );

  // The two icons during the fade, then the new one alone.
  expect(images()).toHaveLength(2);
  await waitFor(() => expect(images()).toHaveLength(1));
});

test('the same source again does not fade', async () => {
  const { rerender } = await render(
    <Fab onPress={mock()}>
      <FabIcon source={{ sfSymbol: 'plus' }} />
    </Fab>,
  );

  // A new object with the same SF Symbol name.
  await rerender(
    <Fab onPress={mock()}>
      <FabIcon source={{ sfSymbol: 'plus' }} />
    </Fab>,
  );

  expect(images()).toHaveLength(1);
});

test('ref gives the native view of the button', async () => {
  const ref = createRef<ViewRef>();
  await render(
    <Fab ref={ref} onPress={mock()}>
      <FabText>New</FabText>
    </Fab>,
  );

  expect(ref.current).not.toBeNull();
  expect(ref.current).toBe(screen.root.refValue as ViewRef);
});
