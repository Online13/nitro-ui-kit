import { Fab, FabText } from '@kit/components/fab';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { tapAndWait } from '../helpers';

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
