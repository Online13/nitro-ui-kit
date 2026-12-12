import { useLayoutEffect, useRef, useState } from 'react';
import { Platform } from 'nitro-ui-core';
import {
  AnimationCurve,
  GestureRecognizerState,
  LongPressGestureRecognizer,
  TapGestureRecognizer,
  View,
  type ViewProps,
  type ViewSpec,
} from 'nitro-ui-renderer';
import { motion } from '@kit/theme/theme';

/**
 * iOS: seconds a touch must stay down before the pressed look shows. A touch that starts a scroll
 * moves before this delay, so the look does not flash at the start of each scroll. The value is
 * the delay UIKit applies to touches inside a scroll view.
 */
const IOS_PRESS_DELAY = 0.15;

/** iOS: seconds between two checks that the finger of a held press is still down. */
const IOS_HOLD_CHECK = 0.05;

type Recognizers = NonNullable<ViewProps['gestureRecognizers']>;

export interface PressableProps extends ViewProps {
  /**
   * Called after the finger lifts without having moved, once the press animation has ended: the
   * view reaches its pressed look, goes back, and then `onPress` runs. A finger that moves more
   * than about 10 points cancels the press: `onPress` is not called, and on iOS the scroll view
   * around the view scrolls, even after the finger was held.
   */
  onPress?: () => void;
  /** Called with `true` on press-in, and `false` when the pressed look is released. */
  onPressedChange?: (pressed: boolean) => void;
  /** Stops handling presses. No disabled look: the component built on Pressable applies it. Default: false. */
  disabled?: boolean;
  /** Scale of the view while pressed. `1` turns the scale off. Default: `motion.pressScale`. */
  pressScale?: number;
  /**
   * Opacity of the view while pressed, as a factor of its own opacity. `1` turns it off.
   * `motion.pressOpacity` is the kit value. Default: 1.
   */
  pressOpacity?: number;
}

/** Base for anything tappable: press feedback and disabled state. */
export function Pressable({
  onPress,
  onPressedChange,
  disabled = false,
  pressScale = motion.pressScale,
  pressOpacity = 1,
  gestureRecognizers,
  ...props
}: PressableProps) {
  // The recognizer callback reads the latest props from this ref.
  const handlers = useRef({
    onPress,
    onPressedChange,
    pressScale,
    pressOpacity,
  });
  useLayoutEffect(() => {
    handlers.current = { onPress, onPressedChange, pressScale, pressOpacity };
  });

  // The recognizers are created in the same effect that disposes them, so a cleanup that does not
  // unmount (Fast Refresh, StrictMode) is followed by new recognizers, not disposed ones.
  // A layout effect re-renders before paint, so the view gets the recognizers before it shows.
  const [recognizers, setRecognizers] = useState<Recognizers>([]);
  useLayoutEffect(() => {
    const press = createPressRecognizers(handlers);
    setRecognizers(press.recognizers);
    return press.dispose;
  }, []);

  useLayoutEffect(() => {
    for (const recognizer of recognizers) recognizer.isEnabled = !disabled;
  }, [recognizers, disabled]);

  return (
    <View
      {...props}
      gestureRecognizers={
        gestureRecognizers === undefined
          ? recognizers
          : [...recognizers, ...gestureRecognizers]
      }
    />
  );
}

interface PressHandlers {
  onPress?: () => void;
  onPressedChange?: (pressed: boolean) => void;
  pressScale: number;
  pressOpacity: number;
}

/**
 * The pressed look of one `Pressable`, and the call of `onPress` after it.
 *
 * A press that ends plays the whole animation before `onPress`: the view reaches its pressed look
 * (`motion.press` seconds from press-in), goes back (`motion.press` seconds), and `onPress` is
 * called. A cancelled press goes back at once and calls nothing.
 */
function createPressFeedback(handlers: { current: PressHandlers }) {
  /**
   * The view that shows the pressed look, when the look started, and the opacity of the view
   * before it. `opacity` is undefined when the press does not change the opacity.
   */
  let pressed: { view: ViewSpec; opacity?: number; at: number } | undefined;
  /**
   * The opacity that the last release animates back to. While that animation plays, the view
   * reports a lower opacity, so a new press reads this value instead.
   */
  let released: { opacity: number; at: number } | undefined;
  /** The next step of a press that ended: the release of the look, then `onPress`. */
  let pending:
    { timer: ReturnType<typeof setTimeout>; run: () => void } | undefined;

  const after = (seconds: number, run: () => void) => {
    const timer = setTimeout(() => {
      pending = undefined;
      run();
    }, seconds * 1000);
    pending = { timer, run };
  };
  /** Runs the steps left of the last press now, so a new press never drops an `onPress`. */
  const flush = () => {
    while (pending !== undefined) {
      const { timer, run } = pending;
      clearTimeout(timer);
      pending = undefined;
      run();
    }
  };

  return {
    isPressed: () => pressed !== undefined,
    pressIn(view: ViewSpec) {
      flush();
      if (pressed !== undefined) return;
      const { pressScale, pressOpacity, onPressedChange } = handlers.current;
      const now = Date.now();
      const releasing =
        released !== undefined && now - released.at < motion.press * 1000;
      const opacity =
        pressOpacity === 1
          ? undefined
          : releasing
            ? released?.opacity
            : view.opacity;
      pressed = { view, opacity, at: now };
      animateLook(
        view,
        pressScale,
        opacity === undefined ? undefined : opacity * pressOpacity,
      );
      onPressedChange?.(true);
    },
    /** `completed`: the finger lifted without having moved, so `onPress` follows. */
    pressOut(completed: boolean) {
      if (pressed === undefined) return;
      const { view, opacity, at } = pressed;
      pressed = undefined;
      const release = () => {
        animateLook(view, 1, opacity);
        released =
          opacity === undefined ? undefined : { opacity, at: Date.now() };
        handlers.current.onPressedChange?.(false);
        if (completed) after(motion.press, () => handlers.current.onPress?.());
      };
      const remaining = motion.press - (Date.now() - at) / 1000;
      if (completed && remaining > 0) after(remaining, release);
      else release();
    },
    /** Drops the steps left: the view is unmounted. */
    dispose() {
      if (pending !== undefined) clearTimeout(pending.timer);
      pending = undefined;
      pressed = undefined;
    },
  };
}

/**
 * The recognizers of a press, and the function that disposes them.
 *
 * Android: one long press with no minimum duration. It reports `Began` on touch down, then
 * `Ended` or `Cancelled`. A tap recognizer only reports the end, so it cannot show press-in
 * feedback.
 *
 * iOS: a recognizer that has begun keeps the touch, and the scroll view around the view can no
 * longer scroll. So no recognizer begins while the finger is down:
 *
 * - A tap ends the press when the finger lifts. It fails when the finger moves, and a scroll
 *   view then takes the touch.
 * - A long press shows the pressed look after `IOS_PRESS_DELAY`. It is asked whether it may
 *   begin, shows the look, and answers no: it never begins.
 * - Nothing reports that the tap failed. While the look shows, a timer checks that the tap still
 *   follows a finger, and releases the look when it does not.
 */
function createPressRecognizers(handlers: { current: PressHandlers }): {
  recognizers: Recognizers;
  dispose: () => void;
} {
  const feedback = createPressFeedback(handlers);

  if (Platform.OS !== 'ios') {
    const press = new LongPressGestureRecognizer();
    press.minimumPressDuration = 0;
    press.onLongPress = ({ state }, view) => {
      if (state === GestureRecognizerState.Began) feedback.pressIn(view);
      else if (state === GestureRecognizerState.Ended) feedback.pressOut(true);
      else if (state === GestureRecognizerState.Cancelled)
        feedback.pressOut(false);
    };
    return {
      recognizers: [press],
      dispose: () => {
        feedback.dispose();
        press.dispose();
      },
    };
  }

  const tap = new TapGestureRecognizer();
  const hold = new LongPressGestureRecognizer();
  hold.minimumPressDuration = IOS_PRESS_DELAY;

  /** Stops the timer that checks a held press. */
  let stopCheck: (() => void) | undefined;
  const endCheck = () => {
    stopCheck?.();
    stopCheck = undefined;
  };

  hold.gestureRecognizerShouldBegin = (_, view) => {
    endCheck();
    feedback.pressIn(view);
    const check = setInterval(() => {
      if (tap.numberOfTouches > 0) return;
      endCheck();
      feedback.pressOut(false);
    }, IOS_HOLD_CHECK * 1000);
    stopCheck = () => clearInterval(check);
    return false;
  };

  tap.onTap = (_, view) => {
    endCheck();
    // A short tap ends before the look shows: `pressOut` then keeps it for the press animation.
    if (!feedback.isPressed()) feedback.pressIn(view);
    feedback.pressOut(true);
  };

  return {
    recognizers: [tap, hold],
    dispose: () => {
      endCheck();
      feedback.dispose();
      tap.dispose();
      hold.dispose();
    },
  };
}

/** Animates the view to a scale and, when given, to an opacity. */
function animateLook(view: ViewSpec, scale: number, opacity?: number) {
  view
    .animate(motion.press, AnimationCurve.EaseOut, () => {
      view.setScale(scale, scale, scale);
      if (opacity !== undefined) view.opacity = opacity;
    })
    .startAnimation();
}
