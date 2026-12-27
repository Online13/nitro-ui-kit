import { EmptyState } from '@kit/blocks/empty-state';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';

test('a press on the button calls the action', async () => {
  const onPress = mock();
  await render(
    <EmptyState title="No favorites" action={{ label: 'Discover', onPress }} />,
  );

  await userEvent.tap(screen.getByText('Discover'));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});

test('with only a title, it draws nothing else', async () => {
  await render(<EmptyState title="No favorites" />);

  expect(screen.queryByText('No favorites')).not.toBeNull();
  expect(screen.root!.children).toHaveLength(1);
});
