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

/** One choice of the `options` of a RangeSlider. */
export interface RangeSliderOption<
  T extends string | number = string | number,
> {
  /** What `value` and `onChange` use. Unique in the list. */
  value: T;
  /** What `RangeSliderSteps` shows for this choice. A string or a number is drawn as a caption. */
  label: ReactNode;
}

interface RangeSliderBaseProps {
  /**
   * The smallest distance a drag leaves between the two values: in the unit of `value`, or in number
   * of choices with `options`. Default: 0, they can be equal.
   */
  minDistance?: number;
  /**
   * The parts: `RangeSliderTrack`, `RangeSliderRange`, `RangeSliderSteps` and two
   * `RangeSliderThumb`. Default: the rail, the filled part and the two thumbs, and the steps with
   * `options`.
   */
  children?: ReactNode;
  /** Width and height of the thumbs. The rail ends at their centers. Default: `sizes.icon`. */
  thumbSize?: number;
  /** Dimmed, and takes no drag. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the control. */
  layout?: ViewProps['layout'];
}

/** A RangeSlider on a range of numbers. */
export interface RangeSliderRangeModeProps extends RangeSliderBaseProps {
  /** The low and the high value. Kept between `min` and `max` when drawn. */
  value: readonly [number, number];
  /** Called during a drag, each time a value changes. Not set: the RangeSlider only shows `value` and takes no drag. */
  onChange?: (value: [number, number]) => void;
  /** Called once when a drag ends, with the last values. */
  onChangeEnd?: (value: [number, number]) => void;
  /** Default: 0. */
  min?: number;
  /** Default: 1. */
  max?: number;
  /** The values are `min`, `min + step`, `min + 2 * step`... up to `max`. Not set: any value. */
  step?: number;
  options?: never;
}

/** A RangeSlider on a list of choices. */
export interface RangeSliderOptionsModeProps<
  T extends string | number,
> extends RangeSliderBaseProps {
  /** The choices, at equal distances along the rail. */
  options: readonly RangeSliderOption<T>[];
  /** The `value` of the two choices, in the order of the list. */
  value: readonly [T, T];
  /** Called during a drag with the `value` of the two choices, each time one changes. Not set: takes no drag. */
  onChange?: (value: [T, T]) => void;
  /** Called once when a drag ends, with the `value` of the last two choices. */
  onChangeEnd?: (value: [T, T]) => void;
  min?: never;
  max?: never;
  step?: never;
}

export type RangeSliderProps<T extends string | number = string | number> =
  RangeSliderRangeModeProps | RangeSliderOptionsModeProps<T>;

/** The rail. Its children are drawn inside it and clipped by it. */
export type RangeSliderTrackProps = ViewProps;

/** The part of the rail between the thumbs. */
export type RangeSliderRangeProps = ViewProps;

/** One thumb. Its children are drawn inside it. */
export interface RangeSliderThumbProps extends ViewProps {
  /** The value this thumb moves. */
  bound: 'low' | 'high';
}

/** What `renderItem` receives for one step. */
export interface RangeSliderStep {
  /** The `value` of the choice, or the number at this mark. */
  value: string | number;
  /** The `label` of the choice, or the number as text. */
  label: ReactNode;
  index: number;
  /** This step is between the two thumbs, or under one. */
  inRange: boolean;
  /** A thumb is on this step. */
  selected: boolean;
}

export interface RangeSliderStepsProps extends Omit<ViewProps, 'children'> {
  /** The number of marks on a range, at equal distances. Ignored with `options`. Default: 2, the ends. */
  count?: number;
  /** Draws one step, centered on its place. Default: its `label`. */
  renderItem?: (step: RangeSliderStep) => ReactNode;
}

/** The low then the high one: values, places from 0 to 1, or offsets in points. */
type Pair = readonly [low: number, high: number];

/** The views a drag moves. */
interface MovedViews {
  low: RefObject<ViewRef | null>;
  high: RefObject<ViewRef | null>;
  /** What cuts the filled part at the low thumb. */
  rangeStart: RefObject<ViewRef | null>;
  /** The filled part, whose right end is at the high thumb. */
  range: RefObject<ViewRef | null>;
}

/** What `RangeSlider` gives to its parts. It does not change while the finger moves. */
interface RangeSliderParts {
  track: RefObject<ViewRef | null>;
  rail: RefObject<ViewRef | null>;
  views: MovedViews;
  thumbSize: number;
  /** Height of the area around the rail, which holds the thumbs. */
  height: number;
  /** Top of that area in the RangeSlider. */
  top: number;
  /** Where the layout puts the thumbs, from 0 to 1. During a drag, a translation moves one from there. */
  low: number;
  high: number;
}

/** What `RangeSlider` gives to `RangeSliderSteps`. It changes with the values. */
interface RangeSliderPosition {
  /** From 0 to 1. Undefined when the value is not in `options`. */
  low: number | undefined;
  high: number | undefined;
  min: number;
  max: number;
  options: readonly RangeSliderOption[] | undefined;
}

const PartsContext = createContext<RangeSliderParts | undefined>(undefined);
const PositionContext = createContext<RangeSliderPosition | undefined>(
  undefined,
);

function useRangeSlider(part: string): RangeSliderParts {
  const parts = use(PartsContext);
  if (parts === undefined) {
    throw new Error(`${part} must be inside a RangeSlider.`);
  }
  return parts;
}

/** Height of the rail. */
const railHeight = spacing.xs; // 4
/** Ring of a thumb, as the Radio border. */
const thumbBorder = spacing.xxs; // 2

/**
 * Picks a low and a high value by dragging two thumbs along a rail: two numbers between `min` and
 * `max`, or two of the choices of `options`.
 *
 * It is built from parts: `RangeSliderTrack`, `RangeSliderRange`, `RangeSliderSteps` and two
 * `RangeSliderThumb`. Without children, it draws them in their default look.
 *
 * Controlled: it draws `value`. A drag moves the thumb that is the nearest to the finger when it
 * begins, and calls `onChange` each time its value changes. The thumbs do not cross. When they are at
 * the same place, a drag to the left moves the low one, and a drag to the right the high one. A drag
 * that starts mostly vertical is left to the scroll view around the RangeSlider.
 *
 * A press on the rail or on the label of a step moves the nearest thumb there, to the nearest step
 * when there are steps.
 *
 * The thumbs and the filled part are placed by layout, in percent of the rail, so they follow the
 * width of the RangeSlider. During a drag, the RangeSlider moves them with a translation, through
 * their refs, and they do not render. When the drag ends, the layout takes the place they reached.
 *
 * A free drag follows the finger. With steps, the thumb slides to each step in `motion.press`
 * seconds, as both do when `value` changes outside a drag. A slide that is interrupted goes on from
 * where it is on the screen. The first render does not animate.
 */
export function RangeSlider(props: RangeSliderRangeModeProps): ReactNode;
export function RangeSlider<T extends string | number>(
  props: RangeSliderOptionsModeProps<T>,
): ReactNode;
// One signature per mode, so that an `onChange` written inline gets the type of its value. This one
// is for a component that passes on the `RangeSliderProps` it received.
export function RangeSlider<T extends string | number>(
  props: RangeSliderProps<T>,
): ReactNode;
export function RangeSlider<T extends string | number>(
  props: RangeSliderProps<T>,
) {
  const {
    children,
    thumbSize = sizes.icon,
    disabled = false,
    layout,
    options,
  } = props;
  // Both modes are a range of numbers: with `options`, the indexes of the choices.
  const range = toRange(props);
  const { value, min, max, step, onChange } = range;
  const [lowValue, highValue] = value;
  const [low, high] = toFractions(value, min, max);

  // The recognizer callbacks read the latest props from this ref.
  const handlers = useRef<DragHandlers>(range);
  useLayoutEffect(() => {
    handlers.current = range;
  });

  const track = useRef<ViewRef>(null);
  /** Between the centers of a thumb at both ends: the distance a thumb travels. */
  const rail = useRef<ViewRef>(null);
  const lowThumb = useRef<ViewRef>(null);
  const highThumb = useRef<ViewRef>(null);
  const rangeStart = useRef<ViewRef>(null);
  const rangeFill = useRef<ViewRef>(null);
  const views = useMemo<MovedViews>(
    () => ({ low: lowThumb, high: highThumb, rangeStart, range: rangeFill }),
    [],
  );

  /** Where the thumbs were when the drag in progress began. Undefined outside a drag. */
  const [dragPlaces, setDragPlaces] = useState<Pair | undefined>(undefined);
  /**
   * The last values a drag sent. They are kept after the drag, for an app that sets them after the
   * drag has ended: the thumb is already there, and does not slide.
   */
  const sent = useRef<Pair | undefined>(undefined);

  // The recognizers are created in the same effect that disposes them, as in `Pressable`.
  const [recognizers, setRecognizers] = useState<GestureRecognizer[]>([]);
  useLayoutEffect(() => {
    const pan = createDragRecognizer(handlers, rail, sent, setDragPlaces);
    const tap = createTapRecognizer(handlers, rail, sent);
    setRecognizers([pan, tap]);
    return () => {
      pan.dispose();
      tap.dispose();
    };
  }, []);

  // Without `onChange`, the RangeSlider takes no drag and no press, and is not dimmed.
  const draggable = !disabled && onChange !== undefined;
  useLayoutEffect(() => {
    for (const recognizer of recognizers) recognizer.isEnabled = draggable;
  }, [recognizers, draggable]);

  const dragging = draggable && dragPlaces !== undefined;
  const [lowPlace, highPlace] = dragging ? dragPlaces : [low, high];
  /** The places of the last layout. Undefined until the first layout effect. */
  const laidOut = useRef<Pair | undefined>(undefined);
  const slide = useRef<Animator>(undefined);

  // The layout has put the thumbs and the filled part at their places when this effect runs. Only
  // the translations are animated, as `animate` does on both platforms.
  useLayoutEffect(() => {
    const previous = laidOut.current;
    laidOut.current = [lowPlace, highPlace];
    const railView = rail.current;
    if (previous === undefined || railView === null) return;
    const { width } = railView.getFrame();
    // Stopped, the views stay where they are on the screen: a slide starts from there.
    slide.current?.stopAnimation(true);
    slide.current = undefined;
    const [lowOffset, highOffset] = readOffsets(views);
    const from: Pair = [
      (previous[0] - lowPlace) * width + lowOffset,
      (previous[1] - highPlace) * width + highOffset,
    ];
    const to: Pair = [(low - lowPlace) * width, (high - highPlace) * width];
    // Steps closer than half a thumb follow the finger as a free drag does: a slide would trail.
    const apart = step === undefined ? 0 : (step / (max - min)) * width;
    const follows = apart < thumbSize / 2;
    const isSent =
      sent.current?.[0] === lowValue && sent.current[1] === highValue;
    const isThere =
      Math.abs(from[0] - to[0]) < 0.5 && Math.abs(from[1] - to[1]) < 0.5;
    if (isThere || (follows && (dragging || isSent))) {
      moveTo(views, to);
      return;
    }
    // A later return to the values of the last drag slides too.
    sent.current = undefined;
    moveTo(views, from);
    slide.current = railView.animate(motion.press, AnimationCurve.EaseOut, () =>
      moveTo(views, to),
    );
    slide.current.startAnimation();
  }, [
    views,
    low,
    high,
    lowPlace,
    highPlace,
    dragging,
    lowValue,
    highValue,
    step,
    min,
    max,
    thumbSize,
  ]);

  // The thumbs are on the rail wherever the app puts `RangeSliderTrack` among the parts.
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const y = track.current?.getFrame().y ?? 0;
    // Not `!==`: it runs at each render, and must stop there for a rounding error, or in unit tests,
    // where a view has no frame.
    if (Math.abs(y - top) > 0.5) setTop(y);
  });

  const height = Math.max(sizes.hitTarget, thumbSize);
  const parts = useMemo<RangeSliderParts>(
    () => ({
      track,
      rail,
      views,
      thumbSize,
      height,
      top,
      low: lowPlace,
      high: highPlace,
    }),
    [views, thumbSize, height, top, lowPlace, highPlace],
  );
  const position = useMemo<RangeSliderPosition>(
    () => ({
      low: options !== undefined && lowValue < 0 ? undefined : low,
      high: options !== undefined && highValue < 0 ? undefined : high,
      min,
      max,
      options,
    }),
    [lowValue, highValue, low, high, min, max, options],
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
 * The rail, in `border`. It runs between the centers of a thumb at both ends, and clips its
 * children. Put `RangeSliderRange` in it.
 */
export function RangeSliderTrack({
  layout,
  style,
  ...props
}: RangeSliderTrackProps) {
  const theme = useTheme();
  const { track, rail, thumbSize, height } = useRangeSlider('RangeSliderTrack');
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

/** The part of the rail between the thumbs, in `primary`. It goes inside `RangeSliderTrack`. */
export function RangeSliderRange({
  layout,
  style,
  ...props
}: RangeSliderRangeProps) {
  const theme = useTheme();
  const { views, low, high } = useRangeSlider('RangeSliderRange');
  return (
    // Two views as wide as the rail, so that a translation is enough to move each end. This one
    // starts at the low thumb, and clips the left of the other one. The rail clips its right.
    <View
      ref={views.rangeStart}
      layout={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: '100%',
        left: `${low * 100}%`,
        overflow: 'hidden',
      }}
    >
      {/* Its right end is at the high thumb. */}
      <View
        {...props}
        ref={views.range}
        layout={{
          top: 0,
          bottom: 0,
          ...layout,
          position: 'absolute',
          width: '100%',
          left: `${(high - low - 1) * 100}%`,
        }}
        style={{ background: theme.primary, ...style }}
      />
    </View>
  );
}

/**
 * The thumb of the `low` or of the `high` value: an `onPrimary` circle with a `primary` ring.
 * `layout`, `style` and children change its look. Its size is the `thumbSize` of `RangeSlider`,
 * because the rail depends on it.
 */
export function RangeSliderThumb({
  bound,
  layout,
  style,
  ...props
}: RangeSliderThumbProps) {
  const theme = useTheme();
  const parts = useRangeSlider('RangeSliderThumb');
  const { views, thumbSize, height, top } = parts;
  return (
    // The places of the thumb: as wide as the rail, from the left edge of the RangeSlider.
    <View
      layout={{ position: 'absolute', top, height, left: 0, right: thumbSize }}
    >
      <View
        {...props}
        ref={views[bound]}
        layout={{
          borderWidth: thumbBorder,
          ...layout,
          position: 'absolute',
          top: (height - thumbSize) / 2,
          left: `${parts[bound] * 100}%`,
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
 * a range. Each is centered on its place, so the first and the last can be wider than the
 * RangeSlider.
 *
 * During a drag, a step renders only when its `inRange` or its `selected` changes.
 */
export function RangeSliderSteps({
  count = 2,
  renderItem,
  layout,
  ...props
}: RangeSliderStepsProps) {
  const { thumbSize } = useRangeSlider('RangeSliderSteps');
  const { low, high, min, max, options } = use(PositionContext)!;
  const total = options?.length ?? count;
  const steps = options ?? toMarks(count, min, max);
  const last = Math.max(total - 1, 1);
  const isAt = (place: number | undefined, at: number) =>
    place !== undefined && Math.abs(place - at) <= tolerance;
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
              inRange={
                low !== undefined &&
                high !== undefined &&
                at >= low - tolerance &&
                at <= high + tolerance
              }
              selected={isAt(low, at) || isAt(high, at)}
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

interface StepProps extends RangeSliderStep {
  renderItem: RangeSliderStepsProps['renderItem'];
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
// RangeSlider.
const defaultTrack = (
  <RangeSliderTrack>
    <RangeSliderRange />
  </RangeSliderTrack>
);
const defaultThumbs = (
  <>
    <RangeSliderThumb bound="low" />
    <RangeSliderThumb bound="high" />
  </>
);
const defaultParts = (
  <>
    {defaultTrack}
    {defaultThumbs}
  </>
);
const defaultOptionsParts = (
  <>
    {defaultTrack}
    <RangeSliderSteps />
    {defaultThumbs}
  </>
);

/** Moves the thumbs and the ends of the filled part, in points from where the layout puts them. */
function moveTo(views: MovedViews, [low, high]: Pair) {
  views.low.current?.setTranslation(low, 0, 0);
  views.high.current?.setTranslation(high, 0, 0);
  views.rangeStart.current?.setTranslation(low, 0, 0);
  // It is inside `rangeStart`, and moves with it.
  views.range.current?.setTranslation(high - low, 0, 0);
}

/** How far `moveTo` has moved the views, read on those the app draws. */
function readOffsets(views: MovedViews): Pair {
  const start = views.rangeStart.current?.translation.x ?? 0;
  const end = start + (views.range.current?.translation.x ?? 0);
  return [
    views.low.current?.translation.x ?? start,
    views.high.current?.translation.x ?? end,
  ];
}

/** The number each mark of a range stands for, and its text. */
function toMarks(count: number, min: number, max: number): RangeSliderOption[] {
  return Array.from({ length: count }, (_, index) => {
    const place = toValue(index / Math.max(count - 1, 1), min, max);
    const value = Number(place.toPrecision(12));
    return { value, label: value };
  });
}

/** The props of a drag as a range of numbers. A choice of `options` is its index, -1 for none. */
function toRange<T extends string | number>(
  props: RangeSliderProps<T>,
): DragHandlers {
  const { minDistance = 0 } = props;
  if (props.options === undefined) {
    const { value, onChange, onChangeEnd, min = 0, max = 1, step } = props;
    return { value, onChange, onChangeEnd, min, max, step, minDistance };
  }
  const { options, value, onChange, onChangeEnd } = props;
  const indexOf = (choice: T) =>
    options.findIndex((item) => item.value === choice);
  const send = (call?: (value: [T, T]) => void) =>
    call &&
    (([low, high]: [number, number]) => {
      const first = options[low];
      const last = options[high];
      if (first !== undefined && last !== undefined) {
        call([first.value, last.value]);
      }
    });
  return {
    value: [indexOf(value[0]), indexOf(value[1])],
    onChange: send(onChange),
    onChangeEnd: send(onChangeEnd),
    min: 0,
    max: options.length - 1,
    step: 1,
    minDistance,
  };
}

interface DragHandlers {
  value: Pair;
  onChange?: (value: [number, number]) => void;
  onChangeEnd?: (value: [number, number]) => void;
  min: number;
  max: number;
  step?: number;
  minDistance: number;
}

/** The drag in progress. */
interface Drag {
  /** The thumb it moves. Undefined until the direction of the finger chooses it. */
  bound: 'low' | 'high' | undefined;
  /** Where the thumbs were when it began, from 0 to 1. */
  places: Pair;
  /** The translation of the finger when it began. */
  x: number;
  /** The width of the rail. */
  width: number;
  /** The last values sent. */
  value: Pair;
}

/**
 * The pan of a drag.
 *
 * The drag moves one thumb, by the distance of the finger along the rail, from the value it had when
 * the drag began: the thumb does not jump to the finger. The rail width is read when the drag begins.
 *
 * It begins only when the finger moves more sideways than up or down. Otherwise it does not
 * begin, and the scroll view around the RangeSlider scrolls: on iOS, the scroll view pan takes the
 * touch; on Android, the scroll view takes a vertical drag past the touch slop. Once it has begun,
 * the scroll view no longer takes the touch.
 */
function createDragRecognizer(
  handlers: RefObject<DragHandlers>,
  rail: RefObject<ViewRef | null>,
  sent: RefObject<Pair | undefined>,
  setDragPlaces: (places: Pair | undefined) => void,
): PanGestureRecognizer {
  const pan = new PanGestureRecognizer();
  pan.maximumNumberOfTouches = 1;

  let drag: Drag | undefined;

  pan.gestureRecognizerShouldBegin = (recognizer, view) =>
    isSideways(recognizer, view);

  pan.onPan = (recognizer, view) => {
    const { state } = recognizer;
    const { value, onChange, onChangeEnd, min, max } = handlers.current;
    if (state === GestureRecognizerState.Began) {
      const { x } = recognizer.translation(view);
      const places = toFractions(value, min, max);
      const width = rail.current?.getFrame().width ?? 0;
      // Where the finger went down: it has already moved when the drag begins.
      const down =
        rail.current === null ? 0 : recognizer.location(rail.current).x - x;
      drag = {
        bound: nearestThumb(down, places, width),
        places,
        x,
        width,
        value: toDrawn(value, min, max),
      };
      sent.current = undefined;
      setDragPlaces(places);
    } else if (drag === undefined) {
      return;
    } else if (state === GestureRecognizerState.Changed) {
      if (drag.width <= 0) return;
      const { x } = recognizer.translation(view);
      if (drag.bound === undefined) {
        if (x === 0) return;
        drag.bound = x < 0 ? 'low' : 'high';
      }
      const start = drag.places[drag.bound === 'low' ? 0 : 1];
      const next = moveThumb(
        drag.bound,
        drag.value,
        start + (x - drag.x) / drag.width,
        handlers.current,
      );
      if (next[0] === drag.value[0] && next[1] === drag.value[1]) return;
      drag.value = next;
      sent.current = next;
      onChange?.([...next]);
    } else if (
      state === GestureRecognizerState.Ended ||
      state === GestureRecognizerState.Cancelled
    ) {
      const last = drag.value;
      drag = undefined;
      onChangeEnd?.([...last]);
      setDragPlaces(undefined);
    }
  };

  return pan;
}

/**
 * The tap of a press: the nearest thumb goes to where the finger pressed along the rail, and the low
 * one at the same distance. The steps are placed along the rail too, so a press on a label gives its
 * step. A press that does not change the values calls nothing.
 */
function createTapRecognizer(
  handlers: RefObject<DragHandlers>,
  rail: RefObject<ViewRef | null>,
  sent: RefObject<Pair | undefined>,
): TapGestureRecognizer {
  const tap = new TapGestureRecognizer();
  tap.onTap = (recognizer) => {
    // On Android, TalkBack activates the view with no finger, and the location is its center.
    if (recognizer.numberOfTouches === 0) return;
    const { value, onChange, onChangeEnd, min, max } = handlers.current;
    const width = rail.current?.getFrame().width ?? 0;
    if (rail.current === null || width <= 0) return;
    const { x } = recognizer.location(rail.current);
    const places = toFractions(value, min, max);
    const bound =
      nearestThumb(x, places, width) ??
      (x < places[0] * width ? 'low' : 'high');
    const drawn = toDrawn(value, min, max);
    const next = moveThumb(bound, drawn, x / width, handlers.current);
    // `drawn` itself: there is no room for `minDistance`.
    if (next === drawn) return;
    if (next[0] === value[0] && next[1] === value[1]) return;
    // Not the values of a drag: the thumb is not there yet, and slides.
    sent.current = undefined;
    onChange?.([...next]);
    onChangeEnd?.([...next]);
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

/** The thumb nearest to `x`, a place in points on the rail. Undefined when both are at the same place. */
function nearestThumb(x: number, [low, high]: Pair, width: number) {
  if ((high - low) * width < 1) return undefined;
  return Math.abs(x - low * width) <= Math.abs(x - high * width)
    ? 'low'
    : 'high';
}

/**
 * The values once the thumb `bound` has moved to `place`, from 0 to 1 on the rail. It stops at
 * `minDistance` of the other one, on the last step that respects it. When there is no room for that
 * distance, the values do not change.
 */
function moveThumb(
  bound: 'low' | 'high',
  value: Pair,
  place: number,
  { min, max, step, minDistance }: DragHandlers,
): Pair {
  const distance = Math.max(minDistance, 0);
  const [low, high] = value;
  const wanted = toValue(place, min, max, step);
  let next: Pair;
  if (bound === 'low') {
    const limit = high - distance;
    next = [
      wanted > limit
        ? Math.max(toStep(limit, min, step, Math.floor), min)
        : wanted,
      high,
    ];
  } else {
    const limit = low + distance;
    const end = toValue(1, min, max, step);
    next = [
      low,
      wanted < limit
        ? Math.min(toStep(limit, min, step, Math.ceil), end)
        : wanted,
    ];
  }
  const isTooClose = next[1] - next[0] < distance - tolerance * (max - min);
  return isTooClose ? value : next;
}

/** The two values as they are drawn: between `min` and `max`, and the low one first. */
function toDrawn([low, high]: Pair, min: number, max: number): Pair {
  const clamp = (value: number) => Math.max(Math.min(value, max), min);
  return [clamp(low), Math.max(clamp(low), clamp(high))];
}

/** The places of the two values on the rail, from 0 at `min` to 1 at `max`. */
function toFractions(value: Pair, min: number, max: number): Pair {
  if (!(max > min)) return [0, 0];
  const [low, high] = toDrawn(value, min, max);
  return [(low - min) / (max - min), (high - min) / (max - min)];
}

/** The value at a place on the rail, on a step when there is one. */
function toValue(fraction: number, min: number, max: number, step?: number) {
  const clamped = Math.min(Math.max(fraction, 0), 1);
  const value = min + clamped * (max - min);
  return Math.min(toStep(value, min, step, Math.round), max);
}

/** The step that `round` gives for a value. The value itself without a step. */
function toStep(
  value: number,
  min: number,
  step: number | undefined,
  round: (steps: number) => number,
) {
  if (step === undefined || !(step > 0)) return value;
  // Both `toPrecision` round away the float error, as 0.3 - 0.1 and 0.1 * 3.
  const steps = round(Number(((value - min) / step).toPrecision(12)));
  return Number((min + steps * step).toPrecision(12));
}
