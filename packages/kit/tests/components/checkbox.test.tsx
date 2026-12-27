import { Checkbox } from '@kit/components/checkbox';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';

test('a press on an unchecked box gives true', async () => {
  const onChange = mock();
  await render(<Checkbox checked={false} onChange={onChange} />);

  await userEvent.tap(screen.root!);

  await waitFor(() => expect(onChange).toHaveBeenCalledWith(true));
});

test('a press on a checked box gives false', async () => {
  const onChange = mock();
  await render(<Checkbox checked onChange={onChange} />);

  await userEvent.tap(screen.root!);

  await waitFor(() => expect(onChange).toHaveBeenCalledWith(false));
});

test('a press on a disabled box does not call onChange', async () => {
  const onChange = mock();
  await render(<Checkbox checked={false} onChange={onChange} disabled />);

  await userEvent.tap(screen.root!);
  await Bun.sleep(500);

  expect(onChange).not.toHaveBeenCalled();
});
