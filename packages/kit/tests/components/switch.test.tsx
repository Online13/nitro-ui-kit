import { Item } from '@kit/components/item';
import { Switch } from '@kit/components/switch';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { childAt, tapAndWait } from '../helpers';

test('a press on a switch that is off gives true', async () => {
  const onChange = mock();
  await render(<Switch value={false} onChange={onChange} />);

  await userEvent.tap(screen.root!);

  await waitFor(() => expect(onChange.mock.calls).toEqual([[true]]));
});

test('a press on a switch that is on gives false', async () => {
  const onChange = mock();
  await render(<Switch value onChange={onChange} />);

  await userEvent.tap(screen.root!);

  await waitFor(() => expect(onChange.mock.calls).toEqual([[false]]));
});

test('a press on a disabled switch does nothing', async () => {
  const onChange = mock();
  await render(<Switch value={false} onChange={onChange} disabled />);

  await tapAndWait(screen.root!);

  expect(onChange).not.toHaveBeenCalled();
});

test('without onChange, the press goes to the Item around the switch', async () => {
  const onPress = mock();
  await render(
    <Item onPress={onPress}>
      <Switch value={false} />
    </Item>,
  );

  await userEvent.tap(childAt(screen.root, 0));

  await waitFor(() => expect(onPress).toHaveBeenCalledTimes(1));
});
