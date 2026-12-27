import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from '@kit/components/context-menu';
import { Item, ItemTitle } from '@kit/components/item';
import { MenuItem, MenuItemText } from '@kit/components/menu';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { nextGesture } from '../__mocks__/fake-pressable';
import { tapBackdrop } from '../helpers';

/** The row `Dune`, whose long press opens a menu with one item, `Remove`. */
function Example({
  onPress = () => {},
  onShow,
  preview,
}: {
  onPress?: () => void;
  onShow?: () => void;
  preview?: boolean;
}) {
  return (
    <ContextMenu>
      <ContextMenuTrigger onShow={onShow} preview={preview}>
        {(open) => (
          <Item onLongPress={open}>
            <ItemTitle>Dune</ItemTitle>
          </Item>
        )}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <MenuItem onPress={onPress}>
          <MenuItemText>Remove</MenuItemText>
        </MenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

async function openMenu() {
  nextGesture('long');
  await userEvent.tap(screen.getByText('Dune'));
  await screen.findByText('Remove');
}

test('a long press opens the menu, and calls onShow', async () => {
  const onShow = mock();
  await render(<Example onShow={onShow} />);
  expect(screen.queryByText('Remove')).toBeNull();

  await openMenu();

  await waitFor(() => expect(onShow).toHaveBeenCalledTimes(1));
});

test('a copy of the element is shown while the menu is open', async () => {
  await render(<Example />);

  await openMenu();
  expect(screen.getAllByText('Dune')).toHaveLength(2);

  await tapBackdrop();
  await waitFor(() => expect(screen.getAllByText('Dune')).toHaveLength(1));
});

test('with preview={false}, there is no copy', async () => {
  await render(<Example preview={false} />);

  await openMenu();

  expect(screen.getAllByText('Dune')).toHaveLength(1);
});

test('a press on an item closes the menu, then calls its onPress', async () => {
  const onPress = mock();
  await render(<Example onPress={onPress} />);
  await openMenu();

  await userEvent.tap(screen.getByText('Remove'));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
  expect(screen.queryByText('Remove')).toBeNull();
});
