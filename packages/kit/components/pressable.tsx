import { useLayoutEffect, useRef, useState, type Ref } from 'react';
import {
  AnimationCurve,
  type ViewProps,
  type ViewRef,
  type ViewSpec,
} from 'nitro-ui-renderer';
import { Pressable as NativePressable } from 'nitro-ui-pressable';
import { motion } from '@kit/theme/theme';

export interface PressableProps extends ViewProps {
  /** The native view, to measure it for example. */
  ref?: Ref<ViewRef>;
  /**
   * Called after the finger lifts without having moved, once the press animation has ended: the
   * view reaches its pressed look, goes back, and then `onPress` runs. A finger that moves more
   * than about 10 points cancels the press: `onPress` is not called, and the scroll view around
   * the view scrolls, even after the finger was held. Not called after `onLongPress`.
   */
  onPress?: () => void;
  /**
   * Called while the finger is still down, once it was held `delayLongPress` without moving. It
   * does not wait for the press animation. The pressed look stays until the finger lifts. Without
   * it, a press that is held still calls `onPress`.
   */
  onLongPress?: () => void;
  /** Milliseconds from press-in to `onLongPress`. Default: 500. */
  delayLongPress?: number;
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

/**
 * Base for anything tappable: press feedback and disabled state.
 *
 * The presses are detected in native code, by `nitro-ui-pressable`. This component adds the
 * pressed look, and calls `onPress` after it. The other kit components use this one, not the
 * package.
 *
 * A `Pressable` inside another one takes the press: the outer one shows no pressed look and does
 * not call `onPress` or `onLongPress`. A disabled one takes nothing, so the press goes to the
 * outer one.
 */
export function Pressable({
  ref,
  onPress,
  onLongPress,
  delayLongPress,
  onPressedChange,
  disabled = false,
  pressScale = motion.pressScale,
  pressOpacity = 1,
  ...props
}: PressableProps) {
  // The press events read the latest props from this ref.
  const handlers = useRef<PressHandlers>({
    onPress,
    onPressedChange,
    pressScale,
    pressOpacity,
  });
  useLayoutEffect(() => {
    handlers.current = { onPress, onPressedChange, pressScale, pressOpacity };
  });

  const view = useRef<ViewRef>(null);
  // The view goes to the press feedback and to the `ref` of the app. The callback never changes,
  // so React does not set the ref again on each render: it reads the latest `ref` here.
  const outerRef = useRef(ref);
  useLayoutEffect(() => {
    outerRef.current = ref;
  });
  const [setView] = useState(() => (node: ViewRef | null) => {
    view.current = node;
    const target = outerRef.current;
    if (typeof target === 'function') target(node);
    else if (target != null) target.current = node;
  });
  // The feedback and the two events never change, so the native view keeps its callbacks.
  const [press] = useState(() => {
    const feedback = new PressFeedback(handlers);
    return {
      feedback,
      onPressIn: () => {
        if (view.current !== null) feedback.pressIn(view.current);
      },
      onPressOut: (cancelled: boolean) => feedback.pressOut(!cancelled),
    };
  });
  // The view is unmounted: the steps left of a press are dropped, so no `onPress` runs afterwards.
  useLayoutEffect(() => () => press.feedback.dispose(), [press]);

  return (
    <NativePressable
      {...props}
      ref={setView}
      disabled={disabled}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      onLongPress={onLongPress}
      delayLongPress={delayLongPress}
    />
  );
}

interface PressHandlers {
  onPress?: () => void;
  onPressedChange?: (pressed: boolean) => void;
  pressScale: number;
  pressOpacity: number;
}

/** The ref that holds the latest props. `PressFeedback` reads `current` at the time of the press. */
type HandlersRef = { current: PressHandlers };

/**
 * The pressed look of one `Pressable`, and the call of `onPress` after it.
 *
 * A press that ends plays the whole animation before `onPress`: the view reaches its pressed look
 * (`motion.press` seconds from press-in), goes back (`motion.press` seconds), and `onPress` is
 * called. A cancelled press goes back at once and calls nothing.
 */
class PressFeedback {
  /** The next step of a press that ended: the release of the look, then `onPress`. */
  private pending: { timer: number; run: () => void } | undefined;
  /**
   * The view that shows the pressed look, when the look started, and the opacity of the view
   * before it. `opacity` is undefined when the press does not change the opacity.
   */
  private pressed: { view: ViewSpec; opacity?: number; at: number } | undefined;
  /**
   * The opacity that the last release animates back to. While that animation plays, the view
   * reports a lower opacity, so a new press reads this value instead.
   */
  private released: { opacity: number; at: number } | undefined;

  public constructor(private handlers: HandlersRef) {
    this.pending = undefined;
    this.pressed = undefined;
    this.released = undefined;
  }

  public get isPressed() {
    return this.pressed !== undefined;
  }

  private after(seconds: number, run: () => void) {
    const timer = setTimeout(() => {
      this.pending = undefined;
      run();
    }, seconds * 1000);
    this.pending = { timer, run };
  }

  private flush() {
    while (this.pending !== undefined) {
      const { timer, run } = this.pending;
      clearTimeout(timer);
      this.pending = undefined;
      run();
    }
  }

  /** Animates the view to a scale and, when given, to an opacity. */
  private animateLook(view: ViewSpec, scale: number, opacity?: number) {
    view
      .animate(motion.press, AnimationCurve.EaseOut, () => {
        view.setScale(scale, scale, scale);
        if (opacity !== undefined) view.opacity = opacity;
      })
      .startAnimation();
  }

  public pressIn(view: ViewSpec) {
    this.flush();
    if (this.pressed !== undefined) return;
    const { pressScale, pressOpacity, onPressedChange } = this.handlers.current;
    const now = Date.now();
    const releasing =
      this.released !== undefined &&
      now - this.released.at < motion.press * 1000;
    const opacity =
      pressOpacity === 1
        ? undefined
        : releasing
          ? this.released?.opacity
          : view.opacity;
    this.pressed = { view, opacity, at: now };
    this.animateLook(
      view,
      pressScale,
      opacity === undefined ? undefined : opacity * pressOpacity,
    );
    onPressedChange?.(true);
  }

  /** `completed`: the finger lifted without having moved, so `onPress` follows. */
  public pressOut(completed: boolean) {
    if (this.pressed === undefined) return;
    const { view, opacity, at } = this.pressed;
    this.pressed = undefined;
    const release = () => {
      this.animateLook(view, 1, opacity);
      this.released =
        opacity === undefined ? undefined : { opacity, at: Date.now() };
      this.handlers.current.onPressedChange?.(false);
      if (completed)
        this.after(motion.press, () => this.handlers.current.onPress?.());
    };
    const remaining = motion.press - (Date.now() - at) / 1000;
    if (completed && remaining > 0) this.after(remaining, release);
    else release();
  }

  /** Drops the steps left: the view is unmounted. */
  public dispose() {
    if (this.pending !== undefined) clearTimeout(this.pending.timer);
    this.pending = undefined;
    this.pressed = undefined;
  }
}
