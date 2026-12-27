import { Item } from '@kit/components/item';
import { Radio } from '@kit/components/radio';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { childAt, tapAndWait } from '../helpers';

test('a press on a radio that is not selected calls onPress', async () => {
  const onPress = mock();
  await render(<Radio selected={false} onPress={onPress} />);

  await userEvent.tap(screen.root!);

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});

test('a press on the selected radio does nothing', async () => {
  const onPress = mock();
  await render(<Radio selected onPress={onPress} />);

  await tapAndWait(screen.root!);

  expect(onPress).not.toHaveBeenCalled();
});

test('a press on a disabled radio does nothing', async () => {
  const onPress = mock();
  await render(<Radio selected={false} onPress={onPress} disabled />);

  await tapAndWait(screen.root!);

  expect(onPress).not.toHaveBeenCalled();
});

test('without onPress, the press goes to the Item around the radio', async () => {
  const onPress = mock();
  await render(
    <Item onPress={onPress}>
      <Radio selected={false} />
    </Item>,
  );

  await userEvent.tap(childAt(screen.root, 0));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});
