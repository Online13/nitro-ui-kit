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
   * Called when the finger lifts without having moved. A finger that moves more than about 10
   * points cancels the press: `onPress` is not called, and on iOS the scroll view around the
   * view scrolls, even after the finger was held.
   */
  onPress?: () => void;
  /** Called with `true` on press-in, and `false` when the press ends or is cancelled. */
  onPressedChange?: (pressed: boolean) => void;
  /** Stops handling presses. No disabled look: the component built on Pressable applies it. Default: false. */
  disabled?: boolean;
  /** Scale of the view while pressed. `1` turns the scale off. Default: `motion.pressScale`. */
  pressScale?: number;
}

/** Base for anything tappable: press feedback and disabled state. */
export function Pressable({
  onPress,
  onPressedChange,
  disabled = false,
  pressScale = motion.pressScale,
  gestureRecognizers,
  ...props
}: PressableProps) {
  // The recognizer callback reads the latest props from this ref.
  const handlers = useRef({ onPress, onPressedChange, pressScale });
  useLayoutEffect(() => {
    handlers.current = { onPress, onPressedChange, pressScale };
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
 * - A tap calls `onPress` when the finger lifts. It fails when the finger moves, and a scroll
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
  if (Platform.OS !== 'ios') {
    const press = new LongPressGestureRecognizer();
    press.minimumPressDuration = 0;
    press.onLongPress = ({ state }, view) => {
      const current = handlers.current;
      if (state === GestureRecognizerState.Began) {
        animateScale(view, current.pressScale);
        current.onPressedChange?.(true);
      } else if (
        state === GestureRecognizerState.Ended ||
        state === GestureRecognizerState.Cancelled
      ) {
        animateScale(view, 1);
        current.onPressedChange?.(false);
        if (state === GestureRecognizerState.Ended) current.onPress?.();
      }
    };
    return { recognizers: [press], dispose: () => press.dispose() };
  }

  const tap = new TapGestureRecognizer();
  const hold = new LongPressGestureRecognizer();
  hold.minimumPressDuration = IOS_PRESS_DELAY;

  /** The view that shows the pressed look. */
  let pressed: ViewSpec | undefined;
  /** Stops the timer that releases the look. */
  let stopTimer: (() => void) | undefined;

  const pressIn = (view: ViewSpec) => {
    if (pressed !== undefined) return;
    pressed = view;
    animateScale(view, handlers.current.pressScale);
    handlers.current.onPressedChange?.(true);
  };
  const pressOut = () => {
    stopTimer?.();
    stopTimer = undefined;
    if (pressed === undefined) return;
    const view = pressed;
    pressed = undefined;
    animateScale(view, 1);
    handlers.current.onPressedChange?.(false);
  };

  hold.gestureRecognizerShouldBegin = (_, view) => {
    stopTimer?.();
    pressIn(view);
    const check = setInterval(() => {
      if (tap.numberOfTouches === 0) pressOut();
    }, IOS_HOLD_CHECK * 1000);
    stopTimer = () => clearInterval(check);
    return false;
  };

  tap.onTap = (_, view) => {
    const held = stopTimer !== undefined && pressed !== undefined;
    if (held) {
      pressOut();
    } else {
      // A short tap ends before the look shows: show it for the time of the press animation.
      stopTimer?.();
      pressIn(view);
      const release = setTimeout(pressOut, motion.press * 1000);
      stopTimer = () => clearTimeout(release);
    }
    handlers.current.onPress?.();
  };

  return {
    recognizers: [tap, hold],
    dispose: () => {
      stopTimer?.();
      stopTimer = undefined;
      tap.dispose();
      hold.dispose();
    },
  };
}

function animateScale(view: ViewSpec, scale: number) {
  view
    .animate(motion.press, AnimationCurve.EaseOut, () => {
      view.setScale(scale, scale, scale);
    })
    .startAnimation();
}
