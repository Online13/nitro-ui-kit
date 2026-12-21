import { useLayoutEffect, useRef, useState } from 'react';
import {
  AnimationCurve,
  GestureRecognizerState,
  PanGestureRecognizer,
  View,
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

export interface SliderProps {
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
  /** Dimmed, and takes no drag. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the control. */
  layout?: ViewProps['layout'];
}

/** Height of the rail. */
const railHeight = spacing.xs; // 4
/** Diameter of the thumb, as the Radio circle. */
const thumbSize = sizes.icon; // 24
/** Ring of the thumb, as the Radio border. */
const thumbBorder = spacing.xxs; // 2
/** Top of the thumb, centered in the area that takes the drag. */
const thumbTop = (sizes.hitTarget - thumbSize) / 2; // 10

/**
 * Picks a number between `min` and `max` by dragging a thumb along a rail.
 *
 * Controlled: it draws `value`. A drag calls `onChange` each time the value changes, and the thumb
 * follows when the app sets `value`. A drag that starts mostly vertical is left to the scroll view
 * around the Slider. A press on the rail does not move the thumb: the gesture recognizers of
 * NitroUI 0.7.0 do not give where the finger touched.
 *
 * The thumb and the filled part are placed by layout, in percent of the rail, so they follow the
 * width of the Slider. When `value` changes outside a drag, they slide to it in `motion.press`
 * seconds: a translation from the old place, animated back to zero. The first render does not
 * animate.
 */
export function Slider({
  value,
  onChange,
  onChangeEnd,
  min = 0,
  max = 1,
  step,
  disabled = false,
  layout,
}: SliderProps) {
  const theme = useTheme();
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

  /** The rail without the thumb ends: the distance the thumb center travels. */
  const travel = useRef<ViewRef>(null);
  const fill = useRef<ViewRef>(null);
  const thumb = useRef<ViewRef>(null);
  /**
   * Whether a drag is in progress, and the last value it sent. The changes of a drag are not
   * animated: the thumb follows the finger. The last value is kept after the drag, for an app that
   * sets it after the drag has ended.
   */
  const drag = useRef<DragState>({ active: false });

  // The recognizer is created in the same effect that disposes it, as in `Pressable`.
  const [recognizers, setRecognizers] = useState<PanGestureRecognizer[]>([]);
  useLayoutEffect(() => {
    const pan = createDragRecognizer(handlers, travel, drag);
    setRecognizers([pan]);
    return () => pan.dispose();
  }, []);

  // Without `onChange`, the Slider takes no drag, and is not dimmed.
  const draggable = !disabled && onChange !== undefined;
  useLayoutEffect(() => {
    for (const pan of recognizers) pan.isEnabled = draggable;
  }, [recognizers, draggable]);

  /** The fraction the views show. Undefined until the first layout effect. */
  const shown = useRef<number | undefined>(undefined);

  // The layout has placed the thumb and the fill at `fraction` when this effect runs. To slide
  // them, they are moved back to the place they had with a translation, then the translation is
  // animated to zero. Only the translation is animated, as `animate` does on both platforms.
  useLayoutEffect(() => {
    const previous = shown.current;
    shown.current = fraction;
    const views = [thumb.current, fill.current];
    const travelView = travel.current;
    if (previous === undefined || previous === fraction) return;
    if (drag.current.active || drag.current.sent === value) return;
    if (travelView === null) return;
    const offset = (previous - fraction) * travelView.getFrame().width;
    for (const view of views) view?.setTranslation(offset, 0, 0);
    travelView
      .animate(motion.press, AnimationCurve.EaseOut, () => {
        for (const view of views) view?.setTranslation(0, 0, 0);
      })
      .startAnimation();
  }, [fraction, value]);

  return (
    <View
      gestureRecognizers={recognizers}
      layout={{
        height: sizes.hitTarget,
        justifyContent: 'center',
        ...layout,
      }}
      style={{ opacity: disabled ? opacity.disabled : 1 }}
    >
      {/* The rail runs between the centers of the thumb at `min` and at `max`. */}
      <View
        ref={travel}
        layout={{
          height: railHeight,
          marginHorizontal: thumbSize / 2,
          overflow: 'hidden',
        }}
        style={{
          background: theme.border,
          cornerRadius: radius.full(railHeight),
        }}
      >
        {/* As wide as the rail, and moved left so that its right end is at the thumb center. Its
            left end stays out of the rail during a slide, so the rail clips it. */}
        <View
          ref={fill}
          layout={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: '100%',
            left: `${(fraction - 1) * 100}%`,
          }}
          style={{ background: theme.primary }}
        />
      </View>
      {/* The places of the thumb: as wide as the rail, from the left edge of the area. */}
      <View
        layout={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          right: thumbSize,
        }}
      >
        <View
          ref={thumb}
          layout={{
            position: 'absolute',
            top: thumbTop,
            left: `${fraction * 100}%`,
            width: thumbSize,
            height: thumbSize,
            borderWidth: thumbBorder,
          }}
          style={{
            background: theme.onPrimary,
            borderColor: theme.primary,
            cornerRadius: radius.full(thumbSize),
          }}
        />
      </View>
    </View>
  );
}

interface DragState {
  active: boolean;
  sent?: number;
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
  handlers: { current: DragHandlers },
  travel: { current: ViewRef | null },
  shared: { current: DragState },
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
      const width = travel.current?.getFrame().width ?? 0;
      drag = {
        fraction: toFraction(value, min, max),
        x: recognizer.translation(view).x,
        width,
        value,
      };
      shared.current = { active: true };
    } else if (drag === undefined) {
      return;
    } else if (state === GestureRecognizerState.Changed) {
      if (drag.width <= 0) return;
      const moved = (recognizer.translation(view).x - drag.x) / drag.width;
      const next = toValue(drag.fraction + moved, min, max, step);
      if (next === drag.value) return;
      drag.value = next;
      shared.current.sent = next;
      onChange?.(next);
    } else if (
      state === GestureRecognizerState.Ended ||
      state === GestureRecognizerState.Cancelled
    ) {
      const last = drag.value;
      drag = undefined;
      shared.current.active = false;
      onChangeEnd?.(last);
    }
  };

  return pan;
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
