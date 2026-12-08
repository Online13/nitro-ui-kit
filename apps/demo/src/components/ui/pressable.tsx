import { useEffect, useLayoutEffect, useRef, useState } from 'react';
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
  /** Called when a press ends inside the view. */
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
  // The recognizer is created once, so its callback reads the latest props from this ref.
  const handlers = useRef({ onPress, onPressedChange, pressScale });
  useLayoutEffect(() => {
    handlers.current = { onPress, onPressedChange, pressScale };
  });

  const [recognizer] = useState(() => {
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
  });

  useLayoutEffect(() => {
    recognizer.isEnabled = !disabled;
  }, [recognizer, disabled]);

  useEffect(() => () => recognizer.dispose(), [recognizer]);

  return (
    <View
      {...props}
      gestureRecognizers={
        gestureRecognizers === undefined
          ? [recognizer]
          : [recognizer, ...gestureRecognizers]
      }
    />
  );
}

function animateScale(view: ViewSpec, scale: number) {
  view
    .animate(motion.press, AnimationCurve.EaseOut, () => {
      view.setScale(scale, scale, scale);
    })
    .startAnimation();
}
