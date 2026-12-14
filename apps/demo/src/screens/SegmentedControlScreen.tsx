import { useState } from 'react';
import {
  SegmentedControl,
  type SegmentedControlOption,
} from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';

type ViewMode = 'list' | 'grid';
const views: readonly SegmentedControlOption<ViewMode>[] = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
];

type Sort = 'relevance' | 'newest' | 'title';
const sorts: readonly SegmentedControlOption<Sort>[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'newest', label: 'Newest' },
  { value: 'title', label: 'Title' },
];

type Period = 'day' | 'week' | 'month' | 'year';
const periods: readonly SegmentedControlOption<Period>[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'A very long label' },
];

/** The track fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

/** The SegmentedControl screen: two, three and four options, and the layout prop. */
export function SegmentedControlScreen() {
  const [view, setView] = useState<ViewMode>('list');
  const [sort, setSort] = useState<Sort>('relevance');
  const [period, setPeriod] = useState<Period>('week');

  return (
    <DemoScreen
      title="SegmentedControl"
      description="Single choice among a few options, as equal segments in one track. Pressing the selected segment does nothing."
    >
      <Example caption="Two options" result={`Selected: ${view}`} layout={fill}>
        <SegmentedControl options={views} value={view} onChange={setView} />
      </Example>

      <Example
        caption="Three options"
        result={`Selected: ${sort}`}
        layout={fill}
      >
        <SegmentedControl options={sorts} value={sort} onChange={setSort} />
      </Example>

      <Example
        caption="Four options: every segment has the same width, a long label is cut"
        result={`Selected: ${period}`}
        layout={fill}
      >
        <SegmentedControl
          options={periods}
          value={period}
          onChange={setPeriod}
        />
      </Example>

      <Example
        caption="layout: merged into the track layout, here width: 200. Same value as the first example."
        result={`Selected: ${view}`}
      >
        <SegmentedControl
          options={views}
          value={view}
          onChange={setView}
          layout={{ width: 200 }}
        />
      </Example>
    </DemoScreen>
  );
}
