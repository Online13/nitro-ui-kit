import {
  createContext,
  memo,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { View, type ViewProps } from 'nitro-ui-renderer';
import { opacity, radius, sizes, useTheme } from '@kit/theme/theme';
import { Pressable } from '@kit/components/pressable';
import { Text } from '@kit/components/text';

export interface CalendarProps extends ViewProps {
  /** The chosen day, `'2026-12-23'`. `null`: no day is chosen. */
  value: string | null;
  /**
   * Called with the pressed day, also when it is the chosen one. Without it, the calendar only
   * shows its value.
   */
  onChange?: (value: string) => void;
  /** The month shown, `'2026-12'`. Default: the month of `value` at the first render, or of today. */
  month?: string;
  /** First day of the week, from 0, Sunday, to 6, Saturday. Default: 1, Monday. */
  weekStartsOn?: number;
}

/** The props of the view around the weeks. */
export type CalendarGridProps = Omit<ViewProps, 'children'>;

/** What `Calendar` gives to its parts. */
interface CalendarState {
  value: string | null;
  month: string;
  weekStartsOn: number;
  /** Reports a press on a day to the app. Undefined when the calendar only shows its value. */
  choose: ((date: string) => void) | undefined;
}

const CalendarContext = createContext<CalendarState | undefined>(undefined);

function useCalendar(part: string): CalendarState {
  const calendar = use(CalendarContext);
  if (calendar === undefined) {
    throw new Error(`${part} must be inside a Calendar.`);
  }
  return calendar;
}

const daysInWeek = 7;
/** Every month fits in six weeks, so the grid keeps its height from one month to the next. */
const weeksShown = 6;
const dayMs = 24 * 60 * 60 * 1000;

/** The day on the clock of the device, as `'2026-12-23'`. */
function today(): string {
  const now = new Date();
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The six weeks that show `month`, from the first day of the week its first day is in. */
function weeksOf(month: string, weekStartsOn: number): string[][] {
  // In UTC every day has 24 hours, so adding days never skips or repeats one.
  const first = new Date(`${month}-01T00:00:00Z`);
  const before = (first.getUTCDay() - weekStartsOn + daysInWeek) % daysInWeek;
  const start = first.getTime() - before * dayMs;
  return Array.from({ length: weeksShown }, (_, week) =>
    Array.from({ length: daysInWeek }, (_, day) =>
      new Date(start + (week * daysInWeek + day) * dayMs)
        .toISOString()
        .slice(0, 10),
    ),
  );
}

/**
 * A month to choose a day in, built from parts.
 *
 * The app holds `value`. Days are strings, `'2026-12-23'`, with no time and no time zone.
 */
export function Calendar({
  value,
  onChange,
  month,
  weekStartsOn = 1,
  ...props
}: CalendarProps) {
  const [firstMonth] = useState(() => (value ?? today()).slice(0, 7));
  // `choose` never changes, so a new `onChange` does not render the days again.
  const latest = useRef(onChange);
  useLayoutEffect(() => {
    latest.current = onChange;
  });
  const [report] = useState(() => (date: string) => latest.current?.(date));
  const choose = onChange === undefined ? undefined : report;
  const shown = month ?? firstMonth;
  const calendar = useMemo(
    () => ({ value, month: shown, weekStartsOn, choose }),
    [value, shown, weekStartsOn, choose],
  );
  return (
    <CalendarContext value={calendar}>
      <View {...props} />
    </CalendarContext>
  );
}

/**
 * The days of the month, in six rows of seven. The days of the months around it fill the first and
 * the last rows: they are dimmed, and take no press.
 */
export function CalendarGrid(props: CalendarGridProps) {
  const { value, month, weekStartsOn, choose } = useCalendar('CalendarGrid');
  const weeks = useMemo(
    () => weeksOf(month, weekStartsOn),
    [month, weekStartsOn],
  );
  const now = today();
  return (
    <View {...props}>
      {/* The keys are places, not dates: another month changes the days and keeps their views. */}
      {weeks.map((week, row) => (
        <View key={row} layout={{ flexDirection: 'row' }}>
          {week.map((date, column) => (
            <CalendarDay
              key={column}
              date={date}
              outside={!date.startsWith(month)}
              selected={date === value}
              isToday={date === now}
              choose={choose}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

interface CalendarDayProps {
  date: string;
  /** In the month before or after the one shown. */
  outside: boolean;
  selected: boolean;
  isToday: boolean;
  choose: ((date: string) => void) | undefined;
}

const dayLayout: ViewProps['layout'] = {
  flex: 1,
  height: sizes.hitTarget,
  alignItems: 'center',
  justifyContent: 'center',
};

/** One day. Memoized: a choice renders the day that was chosen and the new one, not the 42. */
const CalendarDay = memo(function CalendarDay({
  date,
  outside,
  selected,
  isToday,
  choose,
}: CalendarDayProps) {
  const theme = useTheme();
  const label = String(Number(date.slice(8)));
  if (outside) {
    // A plain view: a `Pressable` has a native press detector, even when it is disabled.
    return (
      <View layout={dayLayout} style={{ opacity: opacity.disabled }}>
        <Text color="secondary">{label}</Text>
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => choose?.(date)}
      disabled={choose === undefined}
      layout={dayLayout}
      style={{
        background: selected
          ? theme.primary
          : isToday
            ? theme.muted
            : undefined,
        cornerRadius: radius.control(sizes.hitTarget),
        cornerCurve: 'continuous',
      }}
    >
      <Text color={selected ? 'onPrimary' : 'primary'}>{label}</Text>
    </Pressable>
  );
});
