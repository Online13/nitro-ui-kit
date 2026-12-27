import { useState } from 'react';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';

type Period = 'day' | 'week' | 'month' | 'year';
const periods: readonly SegmentedControlOption<Period>[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

type Count = '2' | '3' | '4';
const counts: readonly SegmentedControlOption<Count>[] = [
  { value: '2', label: 'Two' },
  { value: '3', label: 'Three' },
  { value: '4', label: 'Four' },
];

type Sort = 'relevance' | 'newest' | 'title' | 'long';
const sorts: readonly SegmentedControlOption<Sort>[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'newest', label: 'Newest' },
  { value: 'title', label: 'Title' },
  { value: 'long', label: 'A very long label' },
];

type ViewMode = 'list' | 'grid';
const views: readonly SegmentedControlOption<ViewMode>[] = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
];

/** The SegmentedControl screen: two, three and four options, disabled, a long label, and the layout prop. */
export function SegmentedControlScreen() {
  const [count, setCount] = useState<Count>('3');
  const [period, setPeriod] = useState<Period>('day');
  const [sort, setSort] = useState<Sort>('relevance');
  const [flags, setFlags] = useState({ disabled: false });
  const [view, setView] = useState<ViewMode>('list');

  const shown = periods.slice(0, Number(count));

  return (
    <DemoScreen
      title="SegmentedControl"
      description="Single choice among a few options, as equal segments in one track. Pressing the selected segment does nothing."
    >
      <Playground
        align="stretch"
        result={`Selected: ${period}`}
        controls={
          <>
            <Control label="Number of options">
              <SegmentedControl
                options={counts}
                value={count}
                onChange={(next) => {
                  setCount(next);
                  // The selected option stays one of the options shown.
                  const kept = periods.slice(0, Number(next));
                  if (!kept.some((option) => option.value === period)) {
                    setPeriod('day');
                  }
                }}
              />
            </Control>
            <Control label="disabled: dimmed, takes no press">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
          </>
        }
      >
        <SegmentedControl
          options={shown}
          value={period}
          onChange={setPeriod}
          disabled={flags.disabled}
        />
      </Playground>

      <Section title="Edge cases">
        <Control label="Every segment has the same width: a long label is cut">
          <Preview result={`Selected: ${sort}`}>
            <SegmentedControl options={sorts} value={sort} onChange={setSort} />
          </Preview>
        </Control>
        <Control label="layout: merged into the track layout, here width: 200">
          <Preview align="start" result={`Selected: ${view}`}>
            <SegmentedControl
              options={views}
              value={view}
              onChange={setView}
              layout={{ width: 200 }}
            />
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
