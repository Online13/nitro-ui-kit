import { Card, CardTitle } from '@kit/components/card';
import { Pressable } from '@kit/components/pressable';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';

test('a press calls onPress', async () => {
  const onPress = mock();
  await render(
    <Card onPress={onPress}>
      <CardTitle>Dune</CardTitle>
    </Card>,
  );

  await userEvent.tap(screen.getByText('Dune'));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});

test('without onPress, the press goes to the Pressable around the card', async () => {
  const onPress = mock();
  await render(
    <Pressable onPress={onPress}>
      <Card>
        <CardTitle>Dune</CardTitle>
      </Card>
    </Pressable>,
  );

  await userEvent.tap(screen.getByText('Dune'));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});
