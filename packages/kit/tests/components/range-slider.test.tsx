import {
  RangeSlider,
  RangeSliderRange,
  RangeSliderSteps,
  RangeSliderThumb,
  RangeSliderTrack,
  type RangeSliderProps,
  type RangeSliderStep,
} from '@kit/components/range-slider';
import { Text } from '@kit/components/text';
import { expect, mock, test } from 'bun:test';
import type { ViewRef } from 'nitro-ui-renderer';
import { render, screen } from 'nitro-ui-testing-library';
import { useState } from 'react';
import { childAt, drag, setSize, tapAt, type Element } from '../helpers';

/** Renders a range slider whose thumbs travel 100 points, so 10 points are 10% of the rail. */
async function renderRangeSlider(props: RangeSliderProps) {
  await render(<RangeSlider {...props} />);
  setSize(rail(), { width: 100, height: 4 });
}

/** The rail of a range slider whose first part is the `RangeSliderTrack`. */
const rail = () => childAt(childAt(screen.root, 0), 0);

const sizes = ['xs', 's', 'm', 'l', 'xl'].map((value) => ({
  value,
  label: value.toUpperCase(),
}));

test('a drag moves the thumb that is the nearest to where the finger went down', async () => {
  const onChange = mock();
  await renderRangeSlider({ value: [25, 75], max: 100, onChange });

  await drag(screen.root!, [{ x: 10 }], 45);
  await drag(screen.root!, [{ x: 10 }], 55);

  // It moves by the distance of the finger, and does not jump to it.
  expect(onChange.mock.calls).toEqual([[[35, 75]], [[25, 85]]]);
});

test('a drag keeps its thumb when the finger comes nearer to the other one', async () => {
  const onChange = mock();
  await renderRangeSlider({ value: [25, 60], max: 100, onChange });

  await drag(screen.root!, [{ x: 25 }, { x: 10 }], 25);

  expect(onChange.mock.calls).toEqual([[[50, 60]], [[35, 60]]]);
});

test('the thumbs do not cross', async () => {
  const onChange = mock();
  await renderRangeSlider({ value: [20, 60], max: 100, onChange });

  await drag(screen.root!, [{ x: 70 }], 20);
  await drag(screen.root!, [{ x: -70 }], 60);

  expect(onChange.mock.calls).toEqual([[[60, 60]], [[20, 20]]]);
});

test('the values stay between min and max', async () => {
  const onChange = mock();
  await renderRangeSlider({ value: [30, 70], min: 10, max: 90, onChange });

  await drag(screen.root!, [{ x: -500 }], 25);
  await drag(screen.root!, [{ x: 500 }], 75);

  expect(onChange.mock.calls).toEqual([[[10, 70]], [[30, 90]]]);
});

test('thumbs at the same place are separated by the direction of the drag', async () => {
  // Also at the ends, where one of them cannot move.
  for (const [at, x, expected] of [
    [50, -10, [40, 50]],
    [50, 10, [50, 60]],
    [0, 10, [0, 10]],
    [100, -10, [90, 100]],
  ] as const) {
    const onChange = mock();
    await renderRangeSlider({ value: [at, at], max: 100, onChange });

    await drag(screen.root!, [{ x }], at);

    expect(onChange.mock.calls).toEqual([[expected]]);
  }
});

test('with a step, the values are on the steps from min', async () => {
  const onChange = mock();
  await renderRangeSlider({
    value: [1, 10],
    min: 1,
    max: 11,
    step: 3,
    onChange,
  });

  await drag(screen.root!, [{ x: 28 }, { x: 32 }, { x: 65 }], 0);

  // 3.8, 4.2 and 7.5, on the steps 1, 4, 7, 10. The second is on the same step: no call.
  expect(onChange.mock.calls).toEqual([[[4, 10]], [[7, 10]]]);
});

test('minDistance stops the thumb before the other one', async () => {
  const onChange = mock();
  await renderRangeSlider({
    value: [20, 60],
    max: 100,
    minDistance: 15,
    onChange,
  });

  await drag(screen.root!, [{ x: 70 }], 20);
  await drag(screen.root!, [{ x: -70 }], 60);

  expect(onChange.mock.calls).toEqual([[[45, 60]], [[20, 35]]]);
});

test('with a step, minDistance stops on the last step that respects it', async () => {
  const onChange = mock();
  await renderRangeSlider({
    value: [20, 60],
    max: 100,
    step: 10,
    minDistance: 12,
    onChange,
  });

  await drag(screen.root!, [{ x: 70 }], 20);
  await drag(screen.root!, [{ x: -70 }], 60);

  expect(onChange.mock.calls).toEqual([[[40, 60]], [[20, 40]]]);
});

test('minDistance has no float error', async () => {
  const onChange = mock();
  await renderRangeSlider({
    value: [0, 0.3],
    step: 0.1,
    minDistance: 0.1,
    onChange,
  });

  await drag(screen.root!, [{ x: 90 }], 0);

  // 0.3 - 0.1 is 0.19999999999999998, which is before the step 0.2.
  expect(onChange.mock.calls).toEqual([[[0.2, 0.3]]]);
});

test('with no room for minDistance, a drag changes nothing', async () => {
  const onChange = mock();
  await renderRangeSlider({
    value: [95, 98],
    max: 100,
    minDistance: 10,
    onChange,
  });

  await drag(screen.root!, [{ x: 50 }], 98);

  expect(onChange).not.toHaveBeenCalled();
});

test('onChangeEnd is called once, with the last values', async () => {
  const onChangeEnd = mock();
  await renderRangeSlider({
    value: [20, 80],
    max: 100,
    onChange: () => {},
    onChangeEnd,
  });

  await drag(screen.root!, [{ x: 10 }, { x: 30 }], 20);

  expect(onChangeEnd.mock.calls).toEqual([[[50, 80]]]);
});

test('a drag that starts up or down is left to the scroll view', async () => {
  const onChange = mock();
  await renderRangeSlider({ value: [20, 80], max: 100, onChange });

  await drag(screen.root!, [
    { x: 5, y: 20 },
    { x: 50, y: 20 },
  ]);

  expect(onChange).not.toHaveBeenCalled();
});

test('disabled or without onChange, it takes no drag', async () => {
  const onChange = mock();
  const onChangeEnd = mock();
  await renderRangeSlider({
    value: [20, 80],
    max: 100,
    onChange,
    onChangeEnd,
    disabled: true,
  });
  await drag(screen.root!, [{ x: 50 }]);

  await renderRangeSlider({ value: [20, 80], max: 100, onChangeEnd });
  await drag(screen.root!, [{ x: 50 }]);

  expect(onChange).not.toHaveBeenCalled();
  expect(onChangeEnd).not.toHaveBeenCalled();
});

test('with options, a drag gives the value of the two choices', async () => {
  const onChange = mock();
  const onChangeEnd = mock();
  await renderRangeSlider({
    options: sizes,
    value: ['s', 'l'],
    onChange,
    onChangeEnd,
  });

  // The choices are at 0, 25, 50, 75 and 100.
  await drag(screen.root!, [{ x: 20 }, { x: 90 }], 25);

  expect(onChange.mock.calls).toEqual([[['m', 'l']], [['l', 'l']]]);
  expect(onChangeEnd.mock.calls).toEqual([[['l', 'l']]]);
});

test('with options, minDistance is a number of choices', async () => {
  const onChange = mock();
  await renderRangeSlider({
    options: sizes,
    value: ['xs', 'l'],
    minDistance: 2,
    onChange,
  });

  await drag(screen.root!, [{ x: 90 }], 0);

  expect(onChange.mock.calls).toEqual([[['s', 'l']]]);
});

test('without children, options show their labels and a range shows none', async () => {
  await render(<RangeSlider options={sizes} value={['s', 'l']} />);
  for (const { label } of sizes) {
    expect(screen.queryByText(label)).not.toBeNull();
  }

  await render(<RangeSlider min={0} max={100} value={[0, 100]} />);
  expect(screen.queryByText('0')).toBeNull();
});

test('a step is in range from one thumb to the other, and selected under one', async () => {
  const steps: RangeSliderStep[] = [];
  await render(
    <RangeSlider options={sizes} value={['s', 'l']}>
      <RangeSliderSteps
        renderItem={(step) => {
          steps[step.index] = step;
          return null;
        }}
      />
    </RangeSlider>,
  );

  expect(
    steps.map(({ value, inRange, selected }) => [value, inRange, selected]),
  ).toEqual([
    ['xs', false, false],
    ['s', true, true],
    ['m', true, false],
    ['l', true, true],
    ['xl', false, false],
  ]);
});

test('count puts marks at equal distances on a range', async () => {
  await render(
    <RangeSlider value={[0, 100]} min={0} max={100}>
      <RangeSliderSteps
        count={5}
        renderItem={({ value }) => <Text>{`${value}%`}</Text>}
      />
    </RangeSlider>,
  );

  for (const label of ['0%', '25%', '50%', '75%', '100%']) {
    expect(screen.queryByText(label)).not.toBeNull();
  }
});

test('a change renders only the steps whose inRange or selected changes', async () => {
  const options = Array.from({ length: 20 }, (_, value) => ({
    value,
    label: String(value),
  }));
  const rendered: number[] = [];
  const renderItem = ({ index }: RangeSliderStep) => {
    rendered.push(index);
    return null;
  };
  const slider = (low: number) => (
    <RangeSlider options={options} value={[low, 9]}>
      <RangeSliderSteps renderItem={renderItem} />
    </RangeSlider>
  );
  await render(slider(5));
  rendered.length = 0;

  await screen.rerender(slider(6));

  expect([...new Set(rendered)].sort()).toEqual([5, 6]);
});

test('without the other parts, a drag still moves the values', async () => {
  const onChange = mock();
  await renderRangeSlider({
    value: [25, 75],
    max: 100,
    onChange,
    children: <RangeSliderTrack />,
  });

  await drag(screen.root!, [{ x: 10 }], 25);

  expect(onChange.mock.calls).toEqual([[[35, 75]]]);
});

/** Makes the translation of a view work. */
function trackTranslation(element: Element) {
  const view = element.refValue as ViewRef;
  const at = { x: 0, y: 0, z: 0 };
  Object.defineProperty(view, 'translation', { get: () => ({ ...at }) });
  view.setTranslation = (x) => void (at.x = x);
  return at;
}

/** Makes the translations of the parts and the animations of the rail work. */
function trackSlides() {
  setSize(rail(), { width: 100, height: 4 });
  const low = trackTranslation(childAt(childAt(screen.root, 1), 0));
  const high = trackTranslation(childAt(childAt(screen.root, 2), 0));
  const start = trackTranslation(childAt(rail(), 0));
  const fill = trackTranslation(childAt(childAt(rail(), 0), 0));
  /** Where each slide starts and ends, as translations of the low then the high thumb. */
  const slides: { from: number[]; to: number[] }[] = [];
  const view = rail().refValue as ViewRef;
  const animate = view.animate.bind(view);
  view.animate = (duration, curve, changes) => {
    const from = [low.x, high.x];
    changes();
    slides.push({ from, to: [low.x, high.x] });
    return animate(duration, curve, () => {});
  };
  return { low, high, start, fill, slides };
}

function StatefulRangeSlider({ step }: { step?: number }) {
  const [value, setValue] = useState<[number, number]>([0, 100]);
  return (
    <RangeSlider value={value} max={100} step={step} onChange={setValue} />
  );
}

test('values set by the app slide', async () => {
  const slider = (value: [number, number]) => (
    <RangeSlider value={value} max={100} onChange={() => {}} />
  );
  await render(slider([0, 100]));
  const { slides } = trackSlides();

  await screen.rerender(slider([20, 60]));

  // The layout is at the new values, and the thumbs come from the old ones.
  expect(slides).toEqual([{ from: [-20, 40], to: [0, 0] }]);
});

test('a drag slides one thumb to each step', async () => {
  await render(<StatefulRangeSlider step={50} />);
  const { slides } = trackSlides();

  await drag(screen.root!, [{ x: 30 }, { x: 80 }], 0);

  expect(slides).toEqual([
    { from: [0, 0], to: [50, 0] },
    { from: [50, 0], to: [100, 0] },
  ]);
});

test('a slide that is interrupted goes on from where the thumb is', async () => {
  const slider = (low: number) => (
    <RangeSlider value={[low, 100]} max={100} onChange={() => {}} />
  );
  await render(slider(0));
  const { low, slides } = trackSlides();

  await screen.rerender(slider(50));
  // The layout is at 50, and the thumb is stopped 20 points before it.
  low.x = -20;
  await screen.rerender(slider(80));

  expect(slides).toEqual([
    { from: [-50, 0], to: [0, 0] },
    { from: [-50, 0], to: [0, 0] },
  ]);
});

test('a free drag and close steps follow the finger, with no slide', async () => {
  for (const step of [undefined, 5]) {
    const moves: number[][] = [];
    await render(<StatefulRangeSlider step={step} />);
    const { low, high, start, fill, slides } = trackSlides();
    const view = childAt(childAt(screen.root, 2), 0).refValue as ViewRef;
    const setTranslation = view.setTranslation;
    view.setTranslation = (x, y, z) => {
      setTranslation(x, y, z);
      moves.push([low.x, high.x]);
    };

    await drag(screen.root!, [{ x: -20 }, { x: -40 }], 100);

    expect(slides).toEqual([]);
    expect(moves).toContainEqual([0, -40]);
    // The filled part ends where the high thumb is.
    expect(start.x + fill.x).toBe(high.x);
  }
});

test('a part outside a RangeSlider says so', async () => {
  for (const part of [
    <RangeSliderTrack />,
    <RangeSliderRange />,
    <RangeSliderSteps />,
    <RangeSliderThumb bound="low" />,
  ]) {
    await expect(render(part)).rejects.toThrow('must be inside a RangeSlider');
  }
});

test('the types refuse options together with min, max or step', () => {
  const props = { options: sizes, value: ['s', 'l'] as [string, string] };
  // Never rendered: `bun run typecheck` reads these lines.
  void (() => [
    // @ts-expect-error
    <RangeSlider {...props} min={0} />,
    // @ts-expect-error
    <RangeSlider {...props} max={1} />,
    // @ts-expect-error
    <RangeSlider {...props} step={1} />,
  ]);
});

test('a press moves the nearest thumb to where the finger pressed', async () => {
  const onChange = mock();
  const onChangeEnd = mock();
  const value: [number, number] = [25, 75];
  await renderRangeSlider({ value, max: 100, onChange, onChangeEnd });

  await tapAt(screen.root!, 40);
  await tapAt(screen.root!, 60);
  await tapAt(screen.root!, 5);
  // At the same distance from both, the low one.
  await tapAt(screen.root!, 50);

  const expected = [[[40, 75]], [[25, 60]], [[5, 75]], [[50, 75]]];
  expect(onChange.mock.calls).toEqual(expected);
  expect(onChangeEnd.mock.calls).toEqual(expected);
});

test('with both thumbs at the same place, the side of the press chooses the thumb', async () => {
  const onChange = mock();
  await renderRangeSlider({ value: [50, 50], max: 100, onChange });

  await tapAt(screen.root!, 20);
  await tapAt(screen.root!, 80);

  expect(onChange.mock.calls).toEqual([[[20, 50]], [[50, 80]]]);
});

test('a press on the label of a choice gives its value', async () => {
  const onChange = mock();
  await render(
    <RangeSlider value={['s', 'xl']} options={sizes} onChange={onChange} />,
  );
  setSize(rail(), { width: 100, height: 4 });

  await tapAt(screen.getByText('M'), 52);

  expect(onChange.mock.calls).toEqual([[['m', 'xl']]]);
});

test('a press keeps minDistance between the values', async () => {
  const onChange = mock();
  const props = { max: 100, step: 5, minDistance: 30, onChange };
  await renderRangeSlider({ value: [20, 60], ...props });
  await tapAt(screen.root!, 38);
  expect(onChange.mock.calls).toEqual([[[30, 60]]]);

  // No room: the values are already closer than that, at the end of the rail.
  onChange.mockClear();
  await renderRangeSlider({ value: [0, 10], ...props });
  await tapAt(screen.root!, 2);
  await renderRangeSlider({ value: [-10, 10], ...props });
  await tapAt(screen.root!, 2);
  expect(onChange).not.toHaveBeenCalled();
});

test('a press that does not change the values calls nothing', async () => {
  const onChange = mock();
  const onChangeEnd = mock();
  const value: [number, number] = [25, 75];
  await renderRangeSlider({ value, max: 100, step: 25, onChange, onChangeEnd });

  await tapAt(screen.root!, 30);

  expect(onChange).not.toHaveBeenCalled();
  expect(onChangeEnd).not.toHaveBeenCalled();
});

test('a screen reader that activates the RangeSlider does not change the values', async () => {
  const onChange = mock();
  await renderRangeSlider({ value: [20, 75], max: 100, onChange });

  await tapAt(screen.root!, 50, 0);

  expect(onChange).not.toHaveBeenCalled();
});

test('a disabled RangeSlider takes no press', async () => {
  const onChange = mock();
  const value: [number, number] = [25, 75];
  await renderRangeSlider({ value, max: 100, disabled: true, onChange });

  await tapAt(screen.root!, 50);

  expect(onChange).not.toHaveBeenCalled();
});
