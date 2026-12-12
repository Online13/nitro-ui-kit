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
 * iOS: seconds a touch must stay down before the press begins. A recognizer that begins on touch
 * down takes the touch from the scroll view around it, so a drag that starts on a Pressable
 * would not scroll. With this delay, a drag scrolls and a held touch presses. The value is the
 * delay UIKit applies to touches inside a scroll view.
 */
const IOS_PRESS_DELAY = 0.15;

type Recognizers = NonNullable<ViewProps['gestureRecognizers']>;

export interface PressableProps extends ViewProps {
  /**
   * Called when the finger lifts. On iOS a press begins after a short delay: a finger that moves
   * before it scrolls the list around the view, and `onPress` is not called; a press that has
   * begun ends wherever the finger lifts. On Android, moving more than 10 points cancels the
   * press, and `onPress` is not called.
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
 * iOS: the same long press, after `IOS_PRESS_DELAY`, and a tap for the touches that lift before
 * the delay. UIKit lets only one of the two recognize a touch, so `onPress` is called once.
 */
function createPressRecognizers(handlers: { current: PressHandlers }): {
  recognizers: Recognizers;
  dispose: () => void;
} {
  const press = new LongPressGestureRecognizer();
  press.minimumPressDuration = Platform.select({
    ios: IOS_PRESS_DELAY,
    android: 0,
  });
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
  if (Platform.OS !== 'ios') {
    return { recognizers: [press], dispose: () => press.dispose() };
  }

  // A short tap ends before the long press begins: it shows the pressed look for the time of the
  // press animation, then releases it.
  const tap = new TapGestureRecognizer();
  let release: ReturnType<typeof setTimeout> | undefined;
  tap.onTap = (_, view) => {
    const current = handlers.current;
    if (release === undefined) {
      animateScale(view, current.pressScale);
      current.onPressedChange?.(true);
    } else {
      clearTimeout(release);
    }
    release = setTimeout(() => {
      release = undefined;
      animateScale(view, 1);
      handlers.current.onPressedChange?.(false);
    }, motion.press * 1000);
    current.onPress?.();
  };
  return {
    recognizers: [press, tap],
    dispose: () => {
      if (release !== undefined) clearTimeout(release);
      press.dispose();
      tap.dispose();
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
