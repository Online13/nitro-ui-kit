import { Button, ButtonText } from '@kit/components/button';
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuItemText,
  MenuTrigger,
  placeMenu,
} from '@kit/components/menu';
import { describe, expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { layerDelay, tapAndWait, tapBackdrop } from '../helpers';

/** A menu with one item, `Rename`, opened by the button `Open`. */
function Example({
  onPress = () => {},
  disabled,
}: {
  onPress?: () => void;
  disabled?: boolean;
}) {
  return (
    <Menu>
      <MenuTrigger>
        {(open) => (
          <Button onPress={open}>
            <ButtonText>Open</ButtonText>
          </Button>
        )}
      </MenuTrigger>
      <MenuContent>
        <MenuItem onPress={onPress} disabled={disabled}>
          <MenuItemText>Rename</MenuItemText>
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

test('the trigger opens the menu', async () => {
  await render(<Example />);
  expect(screen.queryByText('Rename')).toBeNull();

  await userEvent.tap(screen.getByText('Open'));

  expect(await screen.findByText('Rename')).not.toBeNull();
});

test('onPress is called once the menu has left the screen', async () => {
  const isOnScreen: boolean[] = [];
  const onPress = () => {
    isOnScreen.push(screen.queryByText('Rename') !== null);
  };
  await render(<Example onPress={onPress} />);
  await userEvent.tap(screen.getByText('Open'));

  await userEvent.tap(await screen.findByText('Rename'));

  // One call, with no menu on the screen.
  await waitFor(() => expect(isOnScreen).toEqual([false]));
});

test('a press beside the menu closes it, and calls no onPress', async () => {
  const onPress = mock();
  await render(<Example onPress={onPress} />);
  await userEvent.tap(screen.getByText('Open'));
  await screen.findByText('Rename');

  await tapBackdrop();

  await waitFor(() => expect(screen.queryByText('Rename')).toBeNull());
  expect(onPress).not.toHaveBeenCalled();
});

test('a press on a disabled item does nothing, and the menu stays open', async () => {
  const onPress = mock();
  await render(<Example onPress={onPress} disabled />);
  await userEvent.tap(screen.getByText('Open'));

  await tapAndWait(await screen.findByText('Rename'), layerDelay);

  expect(onPress).not.toHaveBeenCalled();
  expect(screen.queryByText('Rename')).not.toBeNull();
});

describe('placeMenu', () => {
  // A window of 400 by 800, with a margin of 10 on each side.
  const room = {
    top: 10,
    right: 390,
    bottom: 790,
    left: 10,
    windowHeight: 800,
  };
  const panel = { width: 200, height: 300 };

  test('under the trigger, aligned with its start', () => {
    const trigger = { x: 50, y: 100, width: 40, height: 40 };

    // 4 points under the trigger, that ends at 140.
    expect(placeMenu(trigger, panel, room)).toEqual({
      left: 50,
      top: 144,
      maxWidth: 380,
      maxHeight: 646,
    });
  });

  test('above the trigger when there is no room under it', () => {
    const trigger = { x: 50, y: 700, width: 40, height: 40 };

    // `bottom` is from the bottom of the window: the menu ends at 696.
    expect(placeMenu(trigger, panel, room)).toEqual({
      left: 50,
      bottom: 104,
      maxWidth: 380,
      maxHeight: 686,
    });
  });

  test('on the side with more room when it fits on neither', () => {
    const tall = { width: 200, height: 1000 };

    const high = { x: 50, y: 100, width: 40, height: 40 };
    expect(placeMenu(high, tall, room)).toHaveProperty('top');

    const low = { x: 50, y: 600, width: 40, height: 40 };
    expect(placeMenu(low, tall, room)).toHaveProperty('bottom');
  });

  test('aligned with the end of the trigger near the right edge', () => {
    const trigger = { x: 340, y: 100, width: 40, height: 40 };

    // The menu ends with the trigger, at 380.
    expect(placeMenu(trigger, panel, room).left).toBe(180);
  });
});
