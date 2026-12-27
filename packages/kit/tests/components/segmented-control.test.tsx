import { SegmentedControl } from '@kit/components/segmented-control';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { tapAndWait } from '../helpers';

const options = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
] as const;

test('a press on another segment gives its value', async () => {
  const onChange = mock();
  await render(
    <SegmentedControl options={options} value="day" onChange={onChange} />,
  );

  await userEvent.tap(screen.getByText('Week'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['week']]));
});

test('a press on the selected segment does nothing', async () => {
  const onChange = mock();
  await render(
    <SegmentedControl options={options} value="day" onChange={onChange} />,
  );

  await tapAndWait(screen.getByText('Day'));

  expect(onChange).not.toHaveBeenCalled();
});
