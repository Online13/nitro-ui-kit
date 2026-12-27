import { AppBarBackButton } from '@kit/components/app-bar';
import { beforeEach, expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { tapAndWait } from '../helpers';

// The navigation of the app. There is no navigator in the tests.
const goBack = mock();
mock.module('nitro-ui-navigation', () => ({
  useNavigation: () => ({ goBack }),
}));
beforeEach(() => {
  goBack.mockClear();
});

const icon = { sfSymbol: 'chevron.backward' };

test('the back button goes back by default', async () => {
  await render(<AppBarBackButton icon={icon} />);

  await userEvent.tap(screen.root!);

  await waitFor(() => expect(goBack).toHaveBeenCalledTimes(1));
});

test('onPress replaces the default action of the back button', async () => {
  const onPress = mock();
  await render(<AppBarBackButton icon={icon} onPress={onPress} />);

  await tapAndWait(screen.root!);

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(goBack).not.toHaveBeenCalled();
});
