import { Item, ItemGroup, ItemTitle } from '@kit/components/item';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { nextGesture } from '../__mocks__/fake-pressable';
import { tapAndWait } from '../helpers';

test('a press calls onPress', async () => {
  const onPress = mock();
  await render(
    <Item onPress={onPress}>
      <ItemTitle>Profile</ItemTitle>
    </Item>,
  );

  await userEvent.tap(screen.getByText('Profile'));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});

test('a long press works without onPress', async () => {
  const onLongPress = mock();
  await render(
    <Item onLongPress={onLongPress}>
      <ItemTitle>Profile</ItemTitle>
    </Item>,
  );

  nextGesture('long');
  await tapAndWait(screen.getByText('Profile'));

  expect(onLongPress).toHaveBeenCalledTimes(1);
});

test('a group draws a separator between two items only', async () => {
  await render(
    <ItemGroup>
      <Item>
        <ItemTitle>One</ItemTitle>
      </Item>
      {null}
      <Item>
        <ItemTitle>Two</ItemTitle>
      </Item>
    </ItemGroup>,
  );

  // The first item, the separator, the second item.
  expect(screen.root!.children).toHaveLength(3);
});
