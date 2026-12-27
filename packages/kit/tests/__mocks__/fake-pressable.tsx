import { useLayoutEffect, useRef, useState } from 'react';
import { TapGestureRecognizer, View } from 'nitro-ui-renderer';
import type { PressableProps } from 'nitro-ui-pressable';

type Gesture = 'press' | 'cancel' | 'long';
let gesture: Gesture = 'press';

/** Sets how the next tap ends. The taps after it are presses again. */
export function nextGesture(next: Gesture) {
  gesture = next;
}

/**
 *
 * Replaces `nitro-ui-pressable` in the tests:
 * a simulated tap is a press, or the gesture set with `nextGesture`.
 * `delayLongPress` is ignored: the native code counts the time.
 *
 **/
export function Pressable({
  onPressIn,
  onPressOut,
  onLongPress,
  delayLongPress,
  disabled = false,
  ...props
}: PressableProps) {
  const events = useRef({ onPressIn, onPressOut, onLongPress });
  useLayoutEffect(() => {
    events.current = { onPressIn, onPressOut, onLongPress };
  });
  const [tap] = useState(() => {
    const recognizer = new TapGestureRecognizer();
    recognizer.onTap = () => {
      const current = gesture;
      gesture = 'press';
      events.current.onPressIn?.();
      if (current === 'long') events.current.onLongPress?.();
      // As the native code does, a long press ends as a cancelled one.
      events.current.onPressOut?.(current !== 'press');
    };
    return recognizer;
  });
  tap.isEnabled = !disabled;
  return <View {...props} gestureRecognizers={[tap]} />;
}
