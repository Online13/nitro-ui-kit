import { Chip } from '@kit/components/chip';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { childAt, tapAndWait } from '../helpers';

const removeIcon = { sfSymbol: 'xmark' };

test('a press on the label calls onPress, and not onRemove', async () => {
  const onPress = mock();
  const onRemove = mock();
  await render(
    <Chip
      label="Poetry"
      onPress={onPress}
      onRemove={onRemove}
      removeIcon={removeIcon}
    />,
  );

  await tapAndWait(screen.getByText('Poetry'));

  expect(onPress).toHaveBeenCalledTimes(1);
  expect(onRemove).not.toHaveBeenCalled();
});

test('a press on the close icon calls onRemove, and not onPress', async () => {
  const onPress = mock();
  const onRemove = mock();
  await render(
    <Chip
      label="Poetry"
      onPress={onPress}
      onRemove={onRemove}
      removeIcon={removeIcon}
    />,
  );

  // The label, then the close icon.
  await tapAndWait(childAt(screen.root, 1));

  expect(onRemove).toHaveBeenCalledTimes(1);
  expect(onPress).not.toHaveBeenCalled();
});

test('the close icon also works without onPress', async () => {
  const onRemove = mock();
  await render(
    <Chip label="Poetry" onRemove={onRemove} removeIcon={removeIcon} />,
  );

  await userEvent.tap(childAt(screen.root, 1));

  await waitFor(() => expect(onRemove).toHaveBeenCalledTimes(1));
});

test('without onRemove, there is no close icon', async () => {
  await render(<Chip label="Poetry" removeIcon={removeIcon} />);

  expect(screen.root!.children).toHaveLength(1);
});
