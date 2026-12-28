import {
  Slider,
  SliderRange,
  SliderSteps,
  SliderThumb,
  SliderTrack,
  type SliderProps,
  type SliderStep,
} from '@kit/components/slider';
import { Text } from '@kit/components/text';
import { expect, mock, test } from 'bun:test';
import type { ViewRef } from 'nitro-ui-renderer';
import { render, screen } from 'nitro-ui-testing-library';
import { useState } from 'react';
import { childAt, drag, setSize, tapAt } from '../helpers';

/** Renders a slider whose thumb travels 100 points, so 10 points are 10% of the rail. */
async function renderSlider(props: SliderProps) {
  await render(<Slider {...props} />);
  setSize(rail(), { width: 100, height: 4 });
}

/** The rail of a slider whose first part is the `SliderTrack`. */
const rail = () => childAt(childAt(screen.root, 0), 0);

const textSizes = [
  { value: 's', label: 'Small' },
  { value: 'm', label: 'Medium' },
  { value: 'l', label: 'Large' },
];

test('a drag moves the value by the distance of the finger', async () => {
  const onChange = mock();
  await renderSlider({ value: 20, min: 0, max: 200, onChange });

  await drag(screen.root!, [{ x: 10 }, { x: 30 }]);

  // 10 points are 20, from the value 20.
  expect(onChange.mock.calls).toEqual([[40], [80]]);
});

test('the value stays between min and max', async () => {
  const onChange = mock();
  await renderSlider({ value: 50, min: 10, max: 90, onChange });

  await drag(screen.root!, [{ x: 500 }, { x: -500 }]);

  expect(onChange.mock.calls).toEqual([[90], [10]]);
});

test('with a step, the values are on the steps from min', async () => {
  const onChange = mock();
  await renderSlider({ value: 1, min: 1, max: 11, step: 3, onChange });

  await drag(screen.root!, [{ x: 28 }, { x: 65 }]);

  // 3.8 and 7.5, on the steps 1, 4, 7, 10.
  expect(onChange.mock.calls).toEqual([[4], [7]]);
});

test('a step has no float error', async () => {
  const onChange = mock();
  await renderSlider({ value: 0, step: 0.1, onChange });

  await drag(screen.root!, [{ x: 30 }]);

  // 0.1 * 3 is 0.30000000000000004.
  expect(onChange.mock.calls).toEqual([[0.3]]);
});

test('a move that stays on the same step does not call onChange again', async () => {
  const onChange = mock();
  await renderSlider({ value: 0, max: 10, step: 5, onChange });

  await drag(screen.root!, [{ x: 50 }, { x: 52 }, { x: 55 }]);

  expect(onChange.mock.calls).toEqual([[5]]);
});

test('onChangeEnd is called once, with the last value', async () => {
  const onChangeEnd = mock();
  await renderSlider({ value: 0, max: 100, onChange: () => {}, onChangeEnd });

  await drag(screen.root!, [{ x: 10 }, { x: 40 }]);

  expect(onChangeEnd.mock.calls).toEqual([[40]]);
});

test('a drag that starts up or down is left to the scroll view', async () => {
  const onChange = mock();
  await renderSlider({ value: 0, max: 100, onChange });

  await drag(screen.root!, [
    { x: 5, y: 20 },
    { x: 50, y: 20 },
  ]);

  expect(onChange).not.toHaveBeenCalled();
});

test('a disabled slider takes no drag', async () => {
  const onChange = mock();
  await renderSlider({ value: 0, max: 100, onChange, disabled: true });

  await drag(screen.root!, [{ x: 50 }]);

  expect(onChange).not.toHaveBeenCalled();
});

test('without onChange, the slider takes no drag', async () => {
  const onChangeEnd = mock();
  await renderSlider({ value: 0, max: 100, onChangeEnd });

  await drag(screen.root!, [{ x: 50 }]);

  expect(onChangeEnd).not.toHaveBeenCalled();
});

test('with options, a drag gives the value of the choices it reaches', async () => {
  const onChange = mock();
  const onChangeEnd = mock();
  await renderSlider({
    options: textSizes,
    value: 's',
    onChange,
    onChangeEnd,
  });

  // The choices are at 0, 50 and 100.
  await drag(screen.root!, [{ x: 20 }, { x: 45 }, { x: 90 }]);

  expect(onChange.mock.calls).toEqual([['m'], ['l']]);
  expect(onChangeEnd.mock.calls).toEqual([['l']]);
});

test('options at irregular values are at equal distances', async () => {
  const onChange = mock();
  const options = [13, 17, 24].map((value) => ({ value, label: value }));
  await renderSlider({ options, value: 13, onChange });

  await drag(screen.root!, [{ x: 50 }, { x: 100 }]);

  expect(onChange.mock.calls).toEqual([[17], [24]]);
});

test('without children, options show their labels and a range shows none', async () => {
  await render(<Slider options={textSizes} value="m" />);
  for (const { label } of textSizes) {
    expect(screen.queryByText(label)).not.toBeNull();
  }

  await render(<Slider min={0} max={100} value={0} />);
  expect(screen.queryByText('0')).toBeNull();
});

test('a step is reached up to the thumb, and selected under it', async () => {
  const steps: SliderStep[] = [];
  await render(
    <Slider options={textSizes} value="m">
      <SliderSteps
        renderItem={(step) => {
          steps[step.index] = step;
          return null;
        }}
      />
    </Slider>,
  );

  expect(
    steps.map(({ value, reached, selected }) => [value, reached, selected]),
  ).toEqual([
    ['s', true, false],
    ['m', true, true],
    ['l', false, false],
  ]);
});

test('count puts marks at equal distances on a range', async () => {
  await render(
    <Slider value={0} min={0} max={100}>
      <SliderSteps
        count={5}
        renderItem={({ value }) => <Text>{`${value}%`}</Text>}
      />
    </Slider>,
  );

  for (const label of ['0%', '25%', '50%', '75%', '100%']) {
    expect(screen.queryByText(label)).not.toBeNull();
  }
});

test('a change renders only the steps that become or stop being reached or selected', async () => {
  const options = Array.from({ length: 20 }, (_, value) => ({
    value,
    label: String(value),
  }));
  const rendered: number[] = [];
  const renderItem = ({ index }: SliderStep) => {
    rendered.push(index);
    return null;
  };
  const slider = (value: number) => (
    <Slider options={options} value={value}>
      <SliderSteps renderItem={renderItem} />
    </Slider>
  );
  await render(slider(5));
  rendered.length = 0;

  await screen.rerender(slider(6));

  expect([...new Set(rendered)].sort()).toEqual([5, 6]);
});

test('without SliderSteps, SliderRange and SliderThumb, a drag still moves the value', async () => {
  const onChange = mock();
  await renderSlider({
    value: 0,
    max: 100,
    onChange,
    children: <SliderTrack />,
  });

  await drag(screen.root!, [{ x: 30 }]);

  expect(onChange.mock.calls).toEqual([[30]]);
});

/** Makes the translation of the thumb and the animations of the rail work. */
function trackSlides() {
  setSize(rail(), { width: 100, height: 4 });
  const thumb = childAt(childAt(screen.root, 1), 0).refValue as ViewRef;
  const at = { x: 0, y: 0, z: 0 };
  Object.defineProperty(thumb, 'translation', { get: () => ({ ...at }) });
  thumb.setTranslation = (x) => void (at.x = x);
  /** Where each slide starts and ends, as translations. */
  const slides: [number, number][] = [];
  const view = rail().refValue as ViewRef;
  const animate = view.animate.bind(view);
  view.animate = (duration, curve, changes) => {
    const from = at.x;
    changes();
    slides.push([from, at.x]);
    return animate(duration, curve, () => {});
  };
  return { at, slides };
}

test('a value set by the app slides, also back to the value of the last drag', async () => {
  const slider = (value: number) => (
    <Slider value={value} max={100} onChange={() => {}} />
  );
  await render(slider(0));
  const { slides } = trackSlides();

  await drag(screen.root!, [{ x: 50 }]);
  await screen.rerender(slider(50));
  // The value of the drag, set late: no slide.
  expect(slides).toEqual([]);

  await screen.rerender(slider(0));
  await screen.rerender(slider(50));
  expect(slides).toEqual([
    [50, 0],
    [-50, 0],
  ]);
});

function StatefulSlider({ step }: { step?: number }) {
  const [value, setValue] = useState(0);
  return <Slider value={value} max={100} step={step} onChange={setValue} />;
}

test('a drag slides to each step', async () => {
  await render(<StatefulSlider step={50} />);
  const { slides } = trackSlides();

  await drag(screen.root!, [{ x: 30 }, { x: 40 }, { x: 80 }]);

  expect(slides).toEqual([
    [0, 50],
    [50, 100],
  ]);
});

test('a slide that is interrupted goes on from where the thumb is', async () => {
  const slider = (value: number) => (
    <Slider value={value} max={100} step={50} onChange={() => {}} />
  );
  await render(slider(0));
  const { at, slides } = trackSlides();

  await screen.rerender(slider(50));
  // The layout is at 50, and the thumb is stopped 20 points before it.
  at.x = -20;
  await screen.rerender(slider(100));

  expect(slides).toEqual([
    [-50, 0],
    [-70, 0],
  ]);
});

test('a free drag and close steps follow the finger, with no slide', async () => {
  for (const step of [undefined, 5]) {
    await render(<StatefulSlider step={step} />);
    const { slides } = trackSlides();

    await drag(screen.root!, [{ x: 30 }, { x: 80 }]);

    expect(slides).toEqual([]);
  }
});

test('a part outside a Slider says so', async () => {
  for (const part of [
    <SliderTrack />,
    <SliderRange />,
    <SliderSteps />,
    <SliderThumb />,
  ]) {
    await expect(render(part)).rejects.toThrow('must be inside a Slider');
  }
});

test('the types refuse options together with min, max or step', () => {
  const props = { options: textSizes, value: 's' };
  // Never rendered: `bun run typecheck` reads these lines.
  void (() => [
    // @ts-expect-error
    <Slider {...props} min={0} />,
    // @ts-expect-error
    <Slider {...props} max={1} />,
    // @ts-expect-error
    <Slider {...props} step={1} />,
  ]);
});

test('a press moves the thumb to where the finger pressed', async () => {
  const onChange = mock();
  const onChangeEnd = mock();
  await renderSlider({ value: 25, max: 100, onChange, onChangeEnd });

  await tapAt(screen.root!, 75);

  expect(onChange.mock.calls).toEqual([[75]]);
  expect(onChangeEnd.mock.calls).toEqual([[75]]);
});

test('a press goes to the nearest step', async () => {
  const onChange = mock();
  await renderSlider({ value: 0, max: 100, step: 25, onChange });

  await tapAt(screen.root!, 60);
  await tapAt(screen.root!, 65);

  expect(onChange.mock.calls).toEqual([[50], [75]]);
});

test('a press on the label of a choice gives its value', async () => {
  const onChange = mock();
  await render(
    <Slider
      value="a"
      options={[
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
        { value: 'c', label: 'C' },
      ]}
      onChange={onChange}
    />,
  );
  setSize(childAt(childAt(screen.root, 0), 0), { width: 100, height: 4 });

  await tapAt(screen.getByText('B'), 52);

  expect(onChange.mock.calls).toEqual([['b']]);
});

test('a press beside the rail gives min or max', async () => {
  const onChange = mock();
  await renderSlider({ value: 50, max: 100, onChange });

  await tapAt(screen.root!, -8);
  await tapAt(screen.root!, 108);

  expect(onChange.mock.calls).toEqual([[0], [100]]);
});

test('a press that does not change the value calls nothing', async () => {
  const onChange = mock();
  const onChangeEnd = mock();
  await renderSlider({ value: 50, max: 100, step: 25, onChange, onChangeEnd });

  await tapAt(screen.root!, 55);

  expect(onChange).not.toHaveBeenCalled();
  expect(onChangeEnd).not.toHaveBeenCalled();
});

test('a screen reader that activates the Slider does not change the value', async () => {
  const onChange = mock();
  await renderSlider({ value: 25, max: 100, onChange });

  await tapAt(screen.root!, 50, 0);

  expect(onChange).not.toHaveBeenCalled();
});

test('a disabled Slider takes no press', async () => {
  const onChange = mock();
  await renderSlider({ value: 25, max: 100, disabled: true, onChange });

  await tapAt(screen.root!, 75);

  expect(onChange).not.toHaveBeenCalled();
});
