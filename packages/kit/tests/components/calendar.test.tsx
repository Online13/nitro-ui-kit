import { Calendar, CalendarGrid } from '@kit/components/calendar';
import { Pressable } from '@kit/components/pressable';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { tapAndWait } from '../helpers';

/** The labels of the 42 days, in order. */
function labels() {
  return screen.getAllByText(/^\d+$/).map((day) => day.children.join(''));
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => String(from + index));

test('the grid is six weeks from Monday, with the days of the months around', async () => {
  // 1 December 2026 is a Tuesday.
  await render(
    <Calendar value={null} month="2026-12">
      <CalendarGrid />
    </Calendar>,
  );

  expect(labels()).toEqual(['30', ...range(1, 31), ...range(1, 10)]);
});

test('weekStartsOn sets the first day of the week', async () => {
  await render(
    <Calendar value={null} month="2026-12" weekStartsOn={0}>
      <CalendarGrid />
    </Calendar>,
  );

  expect(labels()).toEqual(['29', '30', ...range(1, 31), ...range(1, 9)]);
});

test('February of a leap year has 29 days', async () => {
  // 1 February 2028 is a Tuesday.
  await render(
    <Calendar value={null} month="2028-02">
      <CalendarGrid />
    </Calendar>,
  );

  expect(labels()).toEqual(['31', ...range(1, 29), ...range(1, 12)]);
});

test('without month, the month of value is shown, and a press gives the day', async () => {
  const onChange = mock();
  await render(
    <Calendar value="2026-12-23" onChange={onChange}>
      <CalendarGrid />
    </Calendar>,
  );

  await userEvent.tap(screen.getByText('15'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['2026-12-15']]));
});

test('a press on the chosen day gives it again', async () => {
  const onChange = mock();
  await render(
    <Calendar value="2026-12-23" onChange={onChange}>
      <CalendarGrid />
    </Calendar>,
  );

  await userEvent.tap(screen.getByText('23'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['2026-12-23']]));
});

test('after a change of month, a press gives a day of the new month', async () => {
  const onChange = mock();
  const calendar = (month: string) => (
    <Calendar value={null} onChange={onChange} month={month}>
      <CalendarGrid />
    </Calendar>
  );
  const { rerender } = await render(calendar('2026-12'));
  await rerender(calendar('2027-01'));

  await userEvent.tap(screen.getByText('15'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['2027-01-15']]));
});

test('a press on a day of another month does nothing', async () => {
  const onChange = mock();
  const onPressAround = mock();
  await render(
    <Pressable onPress={onPressAround}>
      <Calendar value={null} onChange={onChange} month="2026-12">
        <CalendarGrid />
      </Calendar>
    </Pressable>,
  );

  // 30 November, then 30 December.
  await tapAndWait(screen.getAllByText('30')[0]!);

  // The day takes no press, so the view around the calendar gets it.
  expect(onPressAround).toHaveBeenCalledTimes(1);
  expect(onChange).not.toHaveBeenCalled();
});
