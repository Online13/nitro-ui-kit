import {
  createContext,
  memo,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  AnimationCurve,
  GestureRecognizerState,
  PanGestureRecognizer,
  TapGestureRecognizer,
  View,
  type Animator,
  type GestureRecognizer,
  type ViewProps,
  type ViewRef,
  type ViewSpec,
} from 'nitro-ui-renderer';
import {
  motion,
  opacity,
  radius,
  sizes,
  spacing,
  useTheme,
} from '@kit/theme/theme';
import { Text } from '@kit/components/text';

/** One choice of the `options` of a Slider. */
export interface SliderOption<T extends string | number = string | number> {
  /** What `value` and `onChange` use. Unique in the list. */
  value: T;
  /** What `SliderSteps` shows for this choice. A string or a number is drawn as a caption. */
  label: ReactNode;
}

interface SliderBaseProps {
  /**
   * The parts: `SliderTrack`, `SliderRange`, `SliderSteps` and `SliderThumb`. Default: the rail
   * and the thumb, and the steps with `options`.
   */
  children?: ReactNode;
  /** Width and height of the thumb. The rail ends at its center. Default: `sizes.icon`. */
  thumbSize?: number;
  /** Dimmed, and takes no drag. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the control. */
  layout?: ViewProps['layout'];
}

/** A Slider on a range of numbers. */
export interface SliderRangeModeProps extends SliderBaseProps {
  /** The value shown. Kept between `min` and `max` when drawn. */
  value: number;
  /** Called during a drag, each time the value changes. Not set: the Slider only shows `value` and takes no drag. */
  onChange?: (value: number) => void;
  /** Called once when a drag ends, with the last value. */
  onChangeEnd?: (value: number) => void;
  /** Default: 0. */
  min?: number;
  /** Default: 1. */
  max?: number;
  /** The values are `min`, `min + step`, `min + 2 * step`... up to `max`. Not set: any value. */
  step?: number;
  options?: never;
}

/** A Slider on a list of choices. */
export interface SliderOptionsModeProps<
  T extends string | number,
> extends SliderBaseProps {
  /** The choices, at equal distances along the rail. */
  options: readonly SliderOption<T>[];
  /** The `value` of the selected choice. */
  value: T;
  /** Called during a drag with the `value` of each choice it reaches. Not set: takes no drag. */
  onChange?: (value: T) => void;
  /** Called once when a drag ends, with the `value` of the last choice. */
  onChangeEnd?: (value: T) => void;
  min?: never;
  max?: never;
  step?: never;
}

export type SliderProps<T extends string | number = string | number> =
  SliderRangeModeProps | SliderOptionsModeProps<T>;

/** The rail. Its children are drawn inside it and clipped by it. */
export type SliderTrackProps = ViewProps;

/** The part of the rail before the thumb. */
export type SliderRangeProps = ViewProps;

/** The thumb. Its children are drawn inside it. */
export type SliderThumbProps = ViewProps;

/** What `renderItem` receives for one step. */
export interface SliderStep {
  /** The `value` of the choice, or the number at this mark. */
  value: string | number;
  /** The `label` of the choice, or the number as text. */
  label: ReactNode;
  index: number;
  /** The thumb is on this step or after it. */
  reached: boolean;
  /** The thumb is on this step. */
  selected: boolean;
}

export interface SliderStepsProps extends Omit<ViewProps, 'children'> {
  /** The number of marks on a range, at equal distances. Ignored with `options`. Default: 2, the ends. */
  count?: number;
  /** Draws one step, centered on its place. Default: its `label`. */
  renderItem?: (step: SliderStep) => ReactNode;
}

/** What `Slider` gives to its parts. It does not change while the finger moves. */
interface SliderParts {
  track: RefObject<ViewRef | null>;
  rail: RefObject<ViewRef | null>;
  range: RefObject<ViewRef | null>;
  thumb: RefObject<ViewRef | null>;
  thumbSize: number;
  /** Height of the area around the rail, which holds the thumb. */
  height: number;
  /** Top of that area in the Slider. */
  top: number;
  /** Where the layout puts the thumb, from 0 to 1. During a drag, a translation moves it from there. */
  place: number;
}

/** What `Slider` gives to `SliderSteps`. It changes with the value. */
interface SliderPosition {
  /** From 0 to 1. Undefined when `value` is not in `options`. */
  fraction: number | undefined;
  min: number;
  max: number;
  options: readonly SliderOption[] | undefined;
}

const PartsContext = createContext<SliderParts | undefined>(undefined);
const PositionContext = createContext<SliderPosition | undefined>(undefined);

function useSlider(part: string): SliderParts {
  const parts = use(PartsContext);
  if (parts === undefined) throw new Error(`${part} must be inside a Slider.`);
  return parts;
}

/** Height of the rail. */
const railHeight = spacing.xs; // 4
/** Ring of the thumb, as the Radio border. */
const thumbBorder = spacing.xxs; // 2

/**
 * Picks a value by dragging a thumb along a rail, or by a press on it: a number between `min` and `max`, or one of the
 * choices of `options`.
 *
 * It is built from parts: `SliderTrack`, `SliderRange`, `SliderSteps` and `SliderThumb`. Without
 * children, it draws them in their default look.
 *
 * Controlled: it draws `value`. A drag calls `onChange` each time the value changes, and the thumb
 * follows when the app sets `value`. A drag that starts mostly vertical is left to the scroll view
 * around the Slider.
 *
 * A press on the rail or on the label of a step moves the thumb there, to the nearest step when there
 * are steps.
 *
 * The thumb and the range are placed by layout, in percent of the rail, so they follow the width
 * of the Slider. During a drag, the Slider moves them with a translation, through their refs, and
 * they do not render. When the drag ends, the layout takes the place they reached.
 *
 * A free drag follows the finger. With steps, they slide to each step in `motion.press` seconds, as
 * they do when `value` changes outside a drag. A slide that is interrupted goes on from where it is
 * on the screen. The first render does not animate.
 */
export function Slider(props: SliderRangeModeProps): ReactNode;
export function Slider<T extends string | number>(
  props: SliderOptionsModeProps<T>,
): ReactNode;
// One signature per mode, so that an `onChange` written inline gets the type of its value. This one
// is for a component that passes on the `SliderProps` it received.
export function Slider<T extends string | number>(
  props: SliderProps<T>,
): ReactNode;
export function Slider<T extends string | number>(props: SliderProps<T>) {
  const {
    children,
    thumbSize = sizes.icon,
    disabled = false,
    layout,
    options,
  } = props;
  // Both modes are a range of numbers: with `options`, the index of the choice.
  const { value, min, max, step, onChange, onChangeEnd } = toRange(props);
  const fraction = toFraction(value, min, max);

  // The recognizer callbacks read the latest props from this ref.
  const handlers = useRef<DragHandlers>({
    value,
    onChange,
    onChangeEnd,
    min,
    max,
    step,
  });
  useLayoutEffect(() => {
    handlers.current = { value, onChange, onChangeEnd, min, max, step };
  });

  const track = useRef<ViewRef>(null);
  /** Between the centers of the thumb at both ends: the distance the thumb travels. */
  const rail = useRef<ViewRef>(null);
  const range = useRef<ViewRef>(null);
  const thumb = useRef<ViewRef>(null);

  /** Where the thumb was when the drag in progress began. Undefined outside a drag. */
  const [dragPlace, setDragPlace] = useState<number | undefined>(undefined);
  /**
   * The last value a drag sent. It is kept after the drag, for an app that sets it after the drag
   * has ended: the thumb is already there, and does not slide.
   */
  const sent = useRef<number | undefined>(undefined);

  // The recognizers are created in the same effect that disposes them, as in `Pressable`.
  const [recognizers, setRecognizers] = useState<GestureRecognizer[]>([]);
  useLayoutEffect(() => {
    const pan = createDragRecognizer(handlers, rail, sent, setDragPlace);
    const tap = createTapRecognizer(handlers, rail, sent);
    setRecognizers([pan, tap]);
    return () => {
      pan.dispose();
      tap.dispose();
    };
  }, []);

  // Without `onChange`, the Slider takes no drag and no press, and is not dimmed.
  const draggable = !disabled && onChange !== undefined;
  useLayoutEffect(() => {
    for (const recognizer of recognizers) recognizer.isEnabled = draggable;
  }, [recognizers, draggable]);

  const dragging = draggable && dragPlace !== undefined;
  const place = dragging ? dragPlace : fraction;
  /** The `place` of the last layout. Undefined until the first layout effect. */
  const laidOut = useRef<number | undefined>(undefined);
  const slide = useRef<Animator>(undefined);

  // The layout has put the thumb and the range at `place` when this effect runs. Only the
  // translation is animated, as `animate` does on both platforms.
  useLayoutEffect(() => {
    const previous = laidOut.current;
    laidOut.current = place;
    const railView = rail.current;
    const view = thumb.current ?? range.current;
    if (previous === undefined || railView === null || view === null) return;
    const { width } = railView.getFrame();
    const move = (offset: number) => {
      thumb.current?.setTranslation(offset, 0, 0);
      range.current?.setTranslation(offset, 0, 0);
    };
    // Stopped, the views stay where they are on the screen: a slide starts from there.
    slide.current?.stopAnimation(true);
    slide.current = undefined;
    const from = (previous - place) * width + view.translation.x;
    const to = (fraction - place) * width;
    // Steps closer than half a thumb follow the finger as a free drag does: a slide would trail.
    const apart = step === undefined ? 0 : (step / (max - min)) * width;
    const follows = apart < thumbSize / 2;
    if (
      Math.abs(from - to) < 0.5 ||
      (follows && (dragging || sent.current === value))
    ) {
      move(to);
      return;
    }
    // A later return to the value of the last drag slides too.
    sent.current = undefined;
    move(from);
    slide.current = railView.animate(motion.press, AnimationCurve.EaseOut, () =>
      move(to),
    );
    slide.current.startAnimation();
  }, [fraction, place, dragging, value, step, min, max, thumbSize]);

  // The thumb is on the rail wherever the app puts `SliderTrack` among the parts.
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const y = track.current?.getFrame().y ?? 0;
    // Not `!==`: it runs at each render, and must stop there for a rounding error, or in unit tests,
    // where a view has no frame.
    if (Math.abs(y - top) > 0.5) setTop(y);
  });

  const height = Math.max(sizes.hitTarget, thumbSize);
  const parts = useMemo<SliderParts>(
    () => ({ track, rail, range, thumb, thumbSize, height, top, place }),
    [thumbSize, height, top, place],
  );
  const position = useMemo<SliderPosition>(
    () => ({
      fraction: options !== undefined && value < 0 ? undefined : fraction,
      min,
      max,
      options,
    }),
    [value, fraction, min, max, options],
  );

  return (
    <PartsContext value={parts}>
      <PositionContext value={position}>
        <View
          gestureRecognizers={recognizers}
          layout={{ justifyContent: 'center', ...layout }}
          style={{ opacity: disabled ? opacity.disabled : 1 }}
        >
          {children ??
            (options === undefined ? defaultParts : defaultOptionsParts)}
        </View>
      </PositionContext>
    </PartsContext>
  );
}

/**
 * The rail, in `border`. It runs between the centers of the thumb at both ends, and clips its
 * children. Put `SliderRange` in it.
 */
export function SliderTrack({ layout, style, ...props }: SliderTrackProps) {
  const theme = useTheme();
  const { track, rail, thumbSize, height } = useSlider('SliderTrack');
  const thickness =
    typeof layout?.height === 'number' ? layout.height : railHeight;
  return (
    <View
      ref={track}
      layout={{
        height,
        justifyContent: 'center',
        paddingHorizontal: thumbSize / 2,
      }}
    >
      <View
        {...props}
        ref={rail}
        layout={{ height: railHeight, overflow: 'hidden', ...layout }}
        style={{
          background: theme.border,
          cornerRadius: radius.full(thickness),
          ...style,
        }}
      />
    </View>
  );
}

/** The part of the rail before the thumb, in `primary`. It goes inside `SliderTrack`. */
export function SliderRange({ layout, style, ...props }: SliderRangeProps) {
  const theme = useTheme();
  const { range, place } = useSlider('SliderRange');
  return (
    // As wide as the rail, and moved left so that its right end is at the thumb center. Its left
    // end stays out of the rail when it moves, so the rail clips it.
    <View
      {...props}
      ref={range}
      layout={{
        top: 0,
        bottom: 0,
        ...layout,
        position: 'absolute',
        width: '100%',
        left: `${(place - 1) * 100}%`,
      }}
      style={{ background: theme.primary, ...style }}
    />
  );
}

/**
 * The thumb: an `onPrimary` circle with a `primary` ring. `layout`, `style` and children change
 * its look. Its size is the `thumbSize` of `Slider`, because the rail depends on it.
 */
export function SliderThumb({ layout, style, ...props }: SliderThumbProps) {
  const theme = useTheme();
  const { thumb, thumbSize, height, top, place } = useSlider('SliderThumb');
  return (
    // The places of the thumb: as wide as the rail, from the left edge of the Slider.
    <View
      layout={{ position: 'absolute', top, height, left: 0, right: thumbSize }}
    >
      <View
        {...props}
        ref={thumb}
        layout={{
          borderWidth: thumbBorder,
          ...layout,
          position: 'absolute',
          top: (height - thumbSize) / 2,
          left: `${place * 100}%`,
          width: thumbSize,
          height: thumbSize,
        }}
        style={{
          background: theme.onPrimary,
          borderColor: theme.primary,
          cornerRadius: radius.full(thumbSize),
          ...style,
        }}
      />
    </View>
  );
}

/**
 * The steps, at equal distances along the rail: one for each choice of `options`, or `count` marks on
 * a range. Each is centered on its place, so the first and the last can be wider than the Slider.
 *
 * During a drag, a step renders only when it becomes reached or selected, or stops being so.
 */
export function SliderSteps({
  count = 2,
  renderItem,
  layout,
  ...props
}: SliderStepsProps) {
  const { thumbSize } = useSlider('SliderSteps');
  const { fraction, min, max, options } = use(PositionContext)!;
  const total = options?.length ?? count;
  const steps = options ?? toMarks(count, min, max);
  const last = Math.max(total - 1, 1);
  return (
    <View {...props} layout={{ ...layout, paddingHorizontal: thumbSize / 2 }}>
      {/* Equal cells, wider than the rail by half a cell at each end: their centers are the steps. */}
      <View
        layout={{
          flexDirection: 'row',
          width: `${(100 * total) / last}%`,
          left: `${-50 / last}%`,
        }}
      >
        {steps.map((item, index) => {
          const at = index / last;
          return (
            <Step
              key={options === undefined ? index : item.value}
              value={item.value}
              label={item.label}
              index={index}
              reached={fraction !== undefined && fraction >= at - tolerance}
              selected={
                fraction !== undefined && Math.abs(fraction - at) <= tolerance
              }
              renderItem={renderItem}
            />
          );
        })}
      </View>
    </View>
  );
}

/** Two places closer than this are the same: it absorbs the float error of the fractions. */
const tolerance = 1e-9;

interface StepProps extends SliderStep {
  renderItem: SliderStepsProps['renderItem'];
}

/** One step. Memoized: the steps whose state does not change do not render during a drag. */
const Step = memo(function Step({ renderItem, label, ...state }: StepProps) {
  const drawn =
    typeof label === 'string' || typeof label === 'number' ? (
      <Text variant="caption" numberOfLines={1}>
        {String(label)}
      </Text>
    ) : (
      label
    );
  return (
    <View layout={{ flex: 1, alignItems: 'center' }}>
      {renderItem === undefined
        ? drawn
        : renderItem({ ...state, label: drawn })}
    </View>
  );
});

// Outside the components: the same elements at each render, so the parts do not render with the
// Slider.
const defaultTrack = (
  <SliderTrack>
    <SliderRange />
  </SliderTrack>
);
const defaultParts = (
  <>
    {defaultTrack}
    <SliderThumb />
  </>
);
const defaultOptionsParts = (
  <>
    {defaultTrack}
    <SliderSteps />
    <SliderThumb />
  </>
);

/** The number each mark of a range stands for, and its text. */
function toMarks(count: number, min: number, max: number): SliderOption[] {
  return Array.from({ length: count }, (_, index) => {
    const place = toValue(index / Math.max(count - 1, 1), min, max);
    const value = Number(place.toPrecision(12));
    return { value, label: value };
  });
}

/** The props of a drag as a range of numbers. A choice of `options` is its index, -1 for none. */
function toRange<T extends string | number>(
  props: SliderProps<T>,
): DragHandlers {
  if (props.options === undefined) {
    const { value, onChange, onChangeEnd, min = 0, max = 1, step } = props;
    return { value, onChange, onChangeEnd, min, max, step };
  }
  const { options, value, onChange, onChangeEnd } = props;
  const send = (call?: (value: T) => void) =>
    call &&
    ((index: number) => {
      const item = options[index];
      if (item !== undefined) call(item.value);
    });
  return {
    value: options.findIndex((item) => item.value === value),
    onChange: send(onChange),
    onChangeEnd: send(onChangeEnd),
    min: 0,
    max: options.length - 1,
    step: 1,
  };
}

interface DragHandlers {
  value: number;
  onChange?: (value: number) => void;
  onChangeEnd?: (value: number) => void;
  min: number;
  max: number;
  step?: number;
}

/**
 * The pan of a drag.
 *
 * The drag moves the value by the distance of the finger along the rail, from the value it had
 * when the drag began: the thumb does not jump to the finger. The rail width is read when the drag
 * begins.
 *
 * It begins only when the finger moves more sideways than up or down. Otherwise it does not
 * begin, and the scroll view around the Slider scrolls: on iOS, the scroll view pan takes the
 * touch; on Android, the scroll view takes a vertical drag past the touch slop. Once it has begun,
 * the scroll view no longer takes the touch.
 */
function createDragRecognizer(
  handlers: RefObject<DragHandlers>,
  rail: RefObject<ViewRef | null>,
  sent: RefObject<number | undefined>,
  setDragPlace: (place: number | undefined) => void,
): PanGestureRecognizer {
  const pan = new PanGestureRecognizer();
  pan.maximumNumberOfTouches = 1;

  /** The drag in progress: where it began, and the last value sent. */
  let drag:
    { fraction: number; x: number; width: number; value: number } | undefined;

  pan.gestureRecognizerShouldBegin = (recognizer, view) =>
    isSideways(recognizer, view);

  pan.onPan = (recognizer, view) => {
    const { state } = recognizer;
    const { value, onChange, onChangeEnd, min, max, step } = handlers.current;
    if (state === GestureRecognizerState.Began) {
      const width = rail.current?.getFrame().width ?? 0;
      drag = {
        fraction: toFraction(value, min, max),
        x: recognizer.translation(view).x,
        width,
        value,
      };
      sent.current = undefined;
      setDragPlace(drag.fraction);
    } else if (drag === undefined) {
      return;
    } else if (state === GestureRecognizerState.Changed) {
      if (drag.width <= 0) return;
      const moved = (recognizer.translation(view).x - drag.x) / drag.width;
      const next = toValue(drag.fraction + moved, min, max, step);
      if (next === drag.value) return;
      drag.value = next;
      sent.current = next;
      onChange?.(next);
    } else if (
      state === GestureRecognizerState.Ended ||
      state === GestureRecognizerState.Cancelled
    ) {
      const last = drag.value;
      drag = undefined;
      onChangeEnd?.(last);
      setDragPlace(undefined);
    }
  };

  return pan;
}

/**
 * The tap of a press: the value goes to where the finger pressed along the rail. The steps are
 * placed along the rail too, so a press on a label gives its step. A press that does not change the
 * value calls nothing.
 */
function createTapRecognizer(
  handlers: RefObject<DragHandlers>,
  rail: RefObject<ViewRef | null>,
  sent: RefObject<number | undefined>,
): TapGestureRecognizer {
  const tap = new TapGestureRecognizer();
  tap.onTap = (recognizer) => {
    // On Android, TalkBack activates the view with no finger, and the location is its center.
    if (recognizer.numberOfTouches === 0) return;
    const { value, onChange, onChangeEnd, min, max, step } = handlers.current;
    const width = rail.current?.getFrame().width ?? 0;
    if (rail.current === null || width <= 0) return;
    const { x } = recognizer.location(rail.current);
    const next = toValue(x / width, min, max, step);
    if (next === value) return;
    // Not a value of a drag: the thumb is not there yet, and slides.
    sent.current = undefined;
    onChange?.(next);
    onChangeEnd?.(next);
  };
  return tap;
}

/** Whether the finger moved more sideways than up or down. */
function isSideways(recognizer: PanGestureRecognizer, view: ViewSpec) {
  const moved = recognizer.translation(view);
  if (moved.x !== 0 || moved.y !== 0) {
    return Math.abs(moved.x) > Math.abs(moved.y);
  }
  const speed = recognizer.velocity(view);
  return Math.abs(speed.x) > Math.abs(speed.y);
}

/** The place of `value` on the rail, from 0 at `min` to 1 at `max`. */
function toFraction(value: number, min: number, max: number) {
  if (!(max > min)) return 0;
  return Math.min(Math.max((value - min) / (max - min), 0), 1);
}

/** The value at a place on the rail, on a step when there is one. */
function toValue(fraction: number, min: number, max: number, step?: number) {
  const clamped = Math.min(Math.max(fraction, 0), 1);
  const value = min + clamped * (max - min);
  if (step === undefined || !(step > 0)) return value;
  const stepped = min + Math.round((value - min) / step) * step;
  // Rounds away the float error of the multiplication, as 0.1 * 3.
  return Math.min(Number(stepped.toPrecision(12)), max);
}
