import { Slider, type SliderProps } from '@kit/components/slider';
import { expect, mock, test } from 'bun:test';
import { render, screen } from 'nitro-ui-testing-library';
import { childAt, drag, setSize } from '../helpers';

/** Renders a slider whose thumb travels 100 points, so 10 points are 10% of the rail. */
async function renderSlider(props: SliderProps) {
  await render(<Slider {...props} />);
  setSize(childAt(screen.root, 0), { width: 100, height: 4 });
}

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
