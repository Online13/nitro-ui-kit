import { IconButton } from '@kit/components/icon-button';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { tapAndWait } from '../helpers';

const icon = { sfSymbol: 'star' };

test('a press calls onPress', async () => {
  const onPress = mock();
  await render(<IconButton icon={icon} onPress={onPress} />);

  await userEvent.tap(screen.root!);

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});

test('a press on a disabled button does nothing', async () => {
  const onPress = mock();
  await render(<IconButton icon={icon} onPress={onPress} disabled />);

  await tapAndWait(screen.root!);

  expect(onPress).not.toHaveBeenCalled();
});
