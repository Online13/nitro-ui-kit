import { useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Result } from '../components/atoms/Result';
import { useRenderTime, type RenderTime } from '../hooks/useRenderTime';
import { sizes, spacing } from '../lib/theme/theme';
import { Button, ButtonText } from '../lib/ui/button';
import { Calendar, CalendarGrid } from '../lib/ui/calendar';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { toOptions } from '../utils/options';

const months = ['2026-11', '2026-12', '2027-01'] as const;
const weekStarts = ['Monday', 'Sunday'] as const;

/** Updates per measure. The first opening is also shown apart: its views are not warm. */
const RUNS = 10;

const ms = (value: number) => `${value.toFixed(1)} ms`;

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]!
    : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** "render 4.1 ms (max 6.0 ms), on screen 33.4 ms". */
function summary(times: RenderTime[]) {
  const renders = times.map((time) => time.render);
  return `render ${ms(median(renders))} (max ${ms(Math.max(...renders))}), on screen ${ms(median(times.map((time) => time.shown)))}`;
}

/** Opens a calendar, changes its month and its day, `RUNS` times each, and shows the times. */
function RenderTimes() {
  const measure = useRenderTime();
  const [shown, setShown] = useState(false);
  const [month, setMonth] = useState('2027-01');
  const [value, setValue] = useState('2027-01-10');
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<string[]>([]);

  const run = async () => {
    setResults([]);
    setRunning(true);
    const openings: RenderTime[] = [];
    for (let index = 0; index < RUNS; index += 1) {
      await measure(() => setShown(false));
      openings.push(await measure(() => setShown(true)));
    }
    const changes: RenderTime[] = [];
    for (let index = 0; index < RUNS; index += 1) {
      const next = `2027-${String(index + 2).padStart(2, '0')}`;
      changes.push(await measure(() => setMonth(next)));
    }
    await measure(() => setMonth('2027-01'));
    const choices: RenderTime[] = [];
    for (let index = 0; index < RUNS; index += 1) {
      choices.push(await measure(() => setValue(`2027-01-${index + 11}`)));
    }
    await measure(() => setValue('2027-01-10'));
    setResults([
      `First opening: ${summary(openings.slice(0, 1))}`,
      `Opening: ${summary(openings)}`,
      `Change of month: ${summary(changes)}`,
      `Choice of a day: ${summary(choices)}`,
    ]);
    setShown(false);
    setRunning(false);
  };

  return (
    <View layout={{ gap: spacing.md }}>
      <Button onPress={run} disabled={running}>
        <ButtonText>{running ? 'Measuring' : 'Measure'}</ButtonText>
      </Button>
      {results.map((result) => (
        <Result key={result}>{result}</Result>
      ))}
      {/* As high as the six weeks, so the screen does not move during the measure. */}
      <Preview flush height={sizes.hitTarget * 6}>
        {shown && (
          <Calendar value={value} month={month} onChange={setValue}>
            <CalendarGrid />
          </Calendar>
        )}
      </Preview>
    </View>
  );
}

/** The Calendar screen: a month and its props, then the time it takes to show one. */
export function CalendarScreen() {
  const [value, setValue] = useState<string | null>(null);
  const [month, setMonth] = useState<(typeof months)[number]>('2027-01');
  const [weekStart, setWeekStart] =
    useState<(typeof weekStarts)[number]>('Monday');
  return (
    <DemoScreen
      title="Calendar"
      description="A month to choose a day in. The days are strings, with no time."
    >
      <Playground
        align="stretch"
        result={`value: ${value ?? 'null'}`}
        controls={
          <>
            <Control label="month">
              <SegmentedControl
                options={toOptions(months)}
                value={month}
                onChange={setMonth}
              />
            </Control>
            <Control label="weekStartsOn: 1 (Monday) or 0 (Sunday)">
              <SegmentedControl
                options={toOptions(weekStarts)}
                value={weekStart}
                onChange={setWeekStart}
              />
            </Control>
          </>
        }
      >
        <Calendar
          value={value}
          onChange={setValue}
          month={month}
          weekStartsOn={weekStart === 'Monday' ? 1 : 0}
        >
          <CalendarGrid />
        </Calendar>
      </Playground>

      <Section
        title="Render time"
        description={`The median of ${RUNS} runs. "On screen" counts two frames after the render, about 33 ms at 60 Hz.`}
      >
        <RenderTimes />
      </Section>

      <Section title="Read only" description="Without onChange.">
        <Preview>
          <Calendar value="2026-12-23">
            <CalendarGrid />
          </Calendar>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
