import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from 'react';
import { View, type ViewProps, type ViewRef } from 'nitro-ui-renderer';
import { PressDetector } from './specs/PressDetector.nitro';

/** Props for a {@link Pressable}: those of a `View`, and the press events. */
export type PressableProps = ViewProps & {
  /** The native view, as the `ref` of a `View`. */
  ref?: Ref<ViewRef>;
  /**
   * Called when a press starts: when the finger goes down, or a moment later inside a view that
   * scrolls, once the touch is known not to start a scroll.
   */
  onPressIn?: () => void;
  /**
   * Called when the press ends. Each `onPressIn` is followed by one `onPressOut`.
   *
   * `cancelled` is `false` when the finger lifted without having moved: `onPress` follows. It is
   * `true` when the press ended another way: `onLongPress` was called, the finger moved, a scroll
   * or another gesture took the touch, or the view was disabled or removed.
   */
  onPressOut?: (cancelled: boolean) => void;
  /**
   * Called after `onPressOut`, when the finger lifted without having moved. Not called after
   * `onLongPress`.
   */
  onPress?: () => void;
  /**
   * Called while the finger is still down, once it was held `delayLongPress` without moving. At
   * most once per touch. Without it, a press that is held still calls `onPress`.
   */
  onLongPress?: () => void;
  /** Milliseconds from `onPressIn` to `onLongPress`. Default: 500. */
  delayLongPress?: number;
  /**
   * Stops detecting presses. A press on a disabled `Pressable` goes to the `Pressable` around
   * it, when there is one. Default: false.
   */
  disabled?: boolean;
};

type PressEvents = Pick<
  PressableProps,
  'onPressIn' | 'onPressOut' | 'onPress' | 'onLongPress'
>;

/**
 * A `View` that detects presses, in native code.
 *
 * A `Pressable` inside another one takes the press: the outer one is not pressed. A finger that
 * moves more than 10 points cancels the press, and the scroll view around the view can scroll.
 * One touch calls `onPress` or `onLongPress`, never both.
 * The component has no pressed look of its own: draw it from `onPressIn` and `onPressOut`.
 */
export function Pressable({
  ref,
  onPressIn,
  onPressOut,
  onPress,
  onLongPress,
  delayLongPress = 500,
  disabled = false,
  ...props
}: PressableProps) {
  // The detector calls the latest props through this ref, so its callbacks are set once.
  const events = useRef<PressEvents>({
    onPressIn,
    onPressOut,
    onPress,
    onLongPress,
  });
  useLayoutEffect(() => {
    events.current = { onPressIn, onPressOut, onPress, onLongPress };
  });

  const [detector] = useState(() => {
    const created = new PressDetector();
    created.onPressIn = () => events.current.onPressIn?.();
    created.onPressOut = (cancelled) => events.current.onPressOut?.(cancelled);
    created.onPress = () => events.current.onPress?.();
    return created;
  });

  // Keeps the view for the detector, and gives it to the ref of the caller.
  const view = useRef<ViewRef | null>(null);
  const setView = useCallback(
    (instance: ViewRef | null) => {
      view.current = instance;
      if (typeof ref === 'function') return ref(instance);
      if (ref != null) ref.current = instance;
    },
    [ref],
  );

  useLayoutEffect(() => {
    if (view.current !== null) detector.attach(view.current);
    return () => detector.detach();
  }, [detector]);

  useLayoutEffect(() => {
    detector.disabled = disabled;
  }, [detector, disabled]);

  useLayoutEffect(() => {
    detector.delayLongPress = delayLongPress;
  }, [detector, delayLongPress]);

  // Set only when there is a handler: without one, a press that is held ends as a press.
  const hasLongPress = onLongPress !== undefined;
  useLayoutEffect(() => {
    detector.onLongPress = hasLongPress
      ? () => events.current.onLongPress?.()
      : undefined;
  }, [detector, hasLongPress]);

  return <View {...props} ref={setView} />;
}
