import { ErrorState } from '@kit/blocks/error-state';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';

test('a press on "Try again" calls onRetry', async () => {
  const onRetry = mock();
  await render(<ErrorState onRetry={onRetry} />);

  await userEvent.tap(screen.getByText('Try again'));

  await waitFor(() => expect(onRetry).toHaveBeenCalledTimes(1));
});

test('a title replaces the default one', async () => {
  await render(<ErrorState onRetry={() => {}} title="Offline" />);

  expect(screen.queryByText('Offline')).not.toBeNull();
  expect(screen.queryByText('Something went wrong')).toBeNull();
});
