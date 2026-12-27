import { Button, ButtonText } from '@kit/components/button';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { tapAndWait } from '../helpers';

test('a press calls onPress', async () => {
  const onPress = mock();
  await render(
    <Button onPress={onPress}>
      <ButtonText>Save</ButtonText>
    </Button>,
  );

  await userEvent.tap(screen.getByText('Save'));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});

test('a press on a disabled button does nothing', async () => {
  const onPress = mock();
  await render(
    <Button onPress={onPress} disabled>
      <ButtonText>Save</ButtonText>
    </Button>,
  );

  await tapAndWait(screen.getByText('Save'));

  expect(onPress).not.toHaveBeenCalled();
});
