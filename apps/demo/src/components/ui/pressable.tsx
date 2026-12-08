import { useLayoutEffect, useRef, useState } from 'react';
import {
  AnimationCurve,
  GestureRecognizerState,
  LongPressGestureRecognizer,
  View,
  type ViewProps,
  type ViewSpec,
} from 'nitro-ui-renderer';
import { motion } from '../../theme/theme';

export interface PressableProps extends ViewProps {
  /**
   * Called when the finger lifts. On iOS a press that has begun ends wherever the finger lifts;
   * on Android, moving more than 10 points cancels it, and `onPress` is not called.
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

  // The recognizer is created in the same effect that disposes it, so a cleanup that does not
  // unmount (Fast Refresh, StrictMode) is followed by a new recognizer, not a disposed one.
  // A layout effect re-renders before paint, so the view gets the recognizer before it shows.
  const [recognizer, setRecognizer] =
    useState<LongPressGestureRecognizer | null>(null);
  useLayoutEffect(() => {
    const press = createPressRecognizer(handlers);
    setRecognizer(press);
    return () => press.dispose();
  }, []);

  useLayoutEffect(() => {
    if (recognizer !== null) recognizer.isEnabled = !disabled;
  }, [recognizer, disabled]);

  const recognizers = recognizer === null ? [] : [recognizer];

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

function createPressRecognizer(handlers: { current: PressHandlers }) {
  // A long press with no minimum duration reports `Began` on touch down, then `Ended` or
  // `Cancelled`. A tap recognizer only reports the end, so it cannot show press-in feedback.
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
  return press;
}

function animateScale(view: ViewSpec, scale: number) {
  view
    .animate(motion.press, AnimationCurve.EaseOut, () => {
      view.setScale(scale, scale, scale);
    })
    .startAnimation();
}
