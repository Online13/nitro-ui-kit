import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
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
import { motion } from '../lib/theme/theme';
// Bench: the changes to the old kit Pressable are the `count` calls, marked `Bench:`, and the cancel
// of a press whose finger moves on Android, which NitroUI did itself before 0.8.0.
import { count } from './instrument';

/**
 * iOS: seconds a touch must stay down before the pressed look shows. A touch that starts a scroll
 * moves before this delay, so the look does not flash at the start of each scroll. The value is
 * the delay UIKit applies to touches inside a scroll view.
 */
const IOS_PRESS_DELAY = 0.15;

/** Android: points a finger can move from where it went down before the press is cancelled. */
const ANDROID_ALLOWABLE_MOVEMENT = 10;

/** iOS: seconds between two checks that the finger of a held press is still down. */
const IOS_HOLD_CHECK = 0.05;

type Recognizers = NonNullable<ViewProps['gestureRecognizers']>;

/** What a `Pressable` gives to the ones inside it. */
interface OuterPress {
  /**
   * Android: gives up the press of the current touch, for this `Pressable` and the ones around
   * it. The pressed look is released, and `onPress` is not called.
   */
  giveUp: () => void;
}

const OuterPressContext = createContext<OuterPress | undefined>(undefined);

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

/**
 * Base for anything tappable: press feedback and disabled state.
 *
 * A `Pressable` inside another one takes the press: the outer one shows no pressed look and does
 * not call `onPress`. A disabled one takes nothing, so the press goes to the outer one.
 */
export function Pressable({
  onPress,
  onPressedChange,
  disabled = false,
  pressScale = motion.pressScale,
  pressOpacity = 1,
  gestureRecognizers,
  ...props
}: PressableProps) {
  const outer = useContext(OuterPressContext);
  // The recognizer callback reads the latest props from this ref.
  const handlers = useRef<PressHandlers>({
    onPress,
    onPressedChange,
    pressScale,
    pressOpacity,
    outer,
  });
  useLayoutEffect(() => {
    handlers.current = {
      onPress,
      onPressedChange,
      pressScale,
      pressOpacity,
      outer,
    };
  });

  // What the `Pressable`s inside get. The object never changes: it calls the recognizers of the
  // last effect.
  const giveUp = useRef(() => {});
  const [self] = useState<OuterPress>(() => ({
    giveUp: () => giveUp.current(),
  }));

  // The recognizers are created in the same effect that disposes them, so a cleanup that does not
  // unmount (Fast Refresh, StrictMode) is followed by new recognizers, not disposed ones.
  // A layout effect re-renders before paint, so the view gets the recognizers before it shows.
  const [recognizers, setRecognizers] = useState<Recognizers>([]);
  useLayoutEffect(() => {
    const press = PressRecognizerFactory.create(handlers);
    setRecognizers(press.recognizers);
    giveUp.current = () => press.giveUp();
    return () => press.dispose();
  }, []);

  useLayoutEffect(() => {
    for (const recognizer of recognizers) recognizer.isEnabled = !disabled;
  }, [recognizers, disabled]);

  return (
    <OuterPressContext value={self}>
      <View
        {...props}
        gestureRecognizers={
          gestureRecognizers === undefined
            ? recognizers
            : [...recognizers, ...gestureRecognizers]
        }
      />
    </OuterPressContext>
  );
}

interface PressHandlers {
  onPress?: () => void;
  onPressedChange?: (pressed: boolean) => void;
  pressScale: number;
  pressOpacity: number;
  /** The `Pressable` around this one, when there is one. */
  outer?: OuterPress;
}

/** The ref that holds the latest props. The classes read `current` at the time of the press. */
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

/**
 * Detects the presses of one `Pressable` and reports them to its `PressFeedback`. Each platform
 * has its own class, because the gesture recognizers do not behave the same on both.
 */
abstract class PressRecognizer {
  public feedback: PressFeedback;
  public abstract dispose(): void;
  public abstract giveUp(): void;
  public abstract get recognizers(): Recognizers;

  public constructor(handlers: HandlersRef) {
    this.feedback = new PressFeedback(handlers);
  }
}

/**
 * Android: one long press with no minimum duration. It reports `Began` on touch down, then
 * `Ended` or `Cancelled`. A tap recognizer only reports the end, so it cannot show press-in
 * feedback.
 *
 * A view with recognizers also observes the touches of its children, and nothing makes one
 * recognizer win over another: on one touch, the recognizer of a `Pressable` begins, then the one
 * of a `Pressable` inside it. So the inner one tells the outer one to give up the press.
 *
 * Its `allowableMovement` only counts until it begins, here on touch down. So this class follows
 * the finger, and cancels the press when it moves away.
 */
class AndroidPressRecognizer extends PressRecognizer {
  /**
   * The press of the current touch is over before the finger lifts: a `Pressable` inside this one
   * took it, or the finger moved away.
   */
  private givenUp: boolean;
  /** Where the finger went down, in the coordinates of the view. */
  private start: { x: number; y: number };
  /**
   * The pressed look of a touch that just went down, not shown yet. It waits for the end of the
   * touch event, when every `Pressable` inside has had the touch: a look that starts and is
   * released in the same event runs two animations at once, and the view can stay pressed.
   */
  private waiting: number | undefined;
  private press: LongPressGestureRecognizer;

  public constructor(private handlers: HandlersRef) {
    super(handlers);
    this.givenUp = false;
    this.start = { x: 0, y: 0 };
    this.waiting = undefined;
    this.press = new LongPressGestureRecognizer();
    count('hybrid:LongPressGestureRecognizer'); // Bench:
    this.press.minimumPressDuration = 0;

    this.setup();
  }

  public setup() {
    this.press.onLongPress = (recognizer, view) => {
      const { state } = recognizer;
      count(`recognizer:onLongPress:${GestureRecognizerState[state]}`); // Bench:
      if (state === GestureRecognizerState.Began) {
        this.givenUp = false;
        this.start = recognizer.location(view);
        this.handlers.current.outer?.giveUp();
        this.dropWaiting();
        this.waiting = setTimeout(() => {
          this.waiting = undefined;
          this.feedback.pressIn(view);
        }, 0);
      } else if (this.givenUp) return;
      else if (state === GestureRecognizerState.Changed) {
        const { x, y } = recognizer.location(view);
        const moved = Math.hypot(x - this.start.x, y - this.start.y);
        if (moved <= ANDROID_ALLOWABLE_MOVEMENT) return;
        this.givenUp = true;
        this.cancel();
      } else if (state === GestureRecognizerState.Ended) {
        // The press ended in the event that began it: the look still shows before `onPress`.
        if (this.dropWaiting()) this.feedback.pressIn(view);
        this.feedback.pressOut(true);
      } else if (state === GestureRecognizerState.Cancelled) {
        this.cancel();
      }
    };
  }

  private cancel() {
    if (!this.dropWaiting()) this.feedback.pressOut(false);
  }

  private dropWaiting(): boolean {
    if (this.waiting === undefined) return false;
    clearTimeout(this.waiting);
    this.waiting = undefined;
    return true;
  }

  public giveUp() {
    this.givenUp = true;
    this.cancel();
    this.handlers.current.outer?.giveUp();
  }

  public get recognizers() {
    return [this.press];
  }

  public dispose() {
    this.dropWaiting();
    this.feedback.dispose();
    this.press.dispose();
  }
}

/**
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
class IOSPressRecognizer extends PressRecognizer {
  private tap: TapGestureRecognizer;
  private hold: LongPressGestureRecognizer;

  /** Stops the timer that checks a held press. */
  stopCheck: (() => void) | undefined;

  public constructor(private handlers: HandlersRef) {
    super(handlers);
    this.tap = new TapGestureRecognizer();
    this.hold = new LongPressGestureRecognizer();
    count('hybrid:TapGestureRecognizer'); // Bench:
    count('hybrid:LongPressGestureRecognizer'); // Bench:
    this.hold.minimumPressDuration = IOS_PRESS_DELAY;
    this.stopCheck = undefined;

    this.setup();
  }

  private setup() {
    this.hold.gestureRecognizerShouldBegin = (_, view) => {
      count('recognizer:gestureRecognizerShouldBegin'); // Bench:
      this.endCheck();
      this.feedback.pressIn(view);
      const check = setInterval(() => {
        if (this.tap.numberOfTouches > 0) return;
        this.endCheck();
        this.feedback.pressOut(false);
      }, IOS_HOLD_CHECK * 1000);
      this.stopCheck = () => clearInterval(check);
      return false;
    };

    this.tap.onTap = (_, view) => {
      count('recognizer:onTap'); // Bench:
      this.endCheck();
      // A short tap ends before the look shows: `pressOut` then keeps it for the press animation.
      if (!this.feedback.isPressed) this.feedback.pressIn(view);
      this.feedback.pressOut(true);
    };
  }

  private endCheck() {
    this.stopCheck?.();
    this.stopCheck = undefined;
  }

  public giveUp() {}

  public get recognizers() {
    return [this.tap, this.hold];
  }

  public dispose() {
    this.endCheck();
    this.feedback.dispose();
    this.tap.dispose();
    this.hold.dispose();
  }
}

class PressRecognizerFactory {
  public static create(handlers: HandlersRef): PressRecognizer {
    if (Platform.OS === 'ios') {
      return new IOSPressRecognizer(handlers);
    }

    return new AndroidPressRecognizer(handlers);
  }
}
