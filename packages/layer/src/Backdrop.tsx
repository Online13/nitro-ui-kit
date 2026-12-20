import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import {
  AnimationCurve,
  TapGestureRecognizer,
  View,
  type Animator,
  type ColorValue,
  type ViewRef,
} from 'nitro-ui-renderer';
import { useLayerContext, useLayerExit } from './LayerContext';

/** Black at 40%. */
const defaultColor = 0x00000066;
/** In seconds. */
const defaultFadeDuration = 0.2;

/** Props for a {@link Backdrop}. */
export type BackdropProps =
  | {
      /**
       * Color of the backdrop, its opacity included. It fades in and out. Default: `0x00000066`,
       * black at 40%.
       */
      color?: ColorValue;
      /** Duration of the fade in and of the fade out, in seconds. `0`: no fade. Default: 0.2. */
      fadeDuration?: number;
      transparent?: false;
      children?: never;
    }
  | {
      /** Draws this instead of the color. It can use `useLayer()` and `useLayerExit()`. */
      children?: ReactElement;
      color?: never;
      fadeDuration?: never;
      transparent?: false;
    }
  | {
      /** Draws nothing. The backdrop still takes the press. Default: false. */
      transparent: true;
      color?: never;
      fadeDuration?: never;
      children?: never;
    };

/**
 * Covers the screen behind the content of a `Layer`, and blocks the touches there. A press on it
 * closes the layer, except with `backBehavior` `'block'`.
 *
 * Write it as a direct child of the `Layer`, before the content. Without it, the touches beside
 * the content go to what is behind the layer. It is not shown with `backBehavior` `'ignore'`,
 * which leaves the app usable behind the layer.
 */
export function Backdrop(props: BackdropProps) {
  const isIgnored = useLayerContext().backBehavior === 'ignore';
  useEffect(() => {
    if (__DEV__ && isIgnored) {
      console.warn(
        'nitro-ui-layer: a <Backdrop> is not shown in a <Layer> with backBehavior="ignore". Remove the <Backdrop>, or use backBehavior "close" or "block".',
      );
    }
  }, [isIgnored]);
  return isIgnored ? null : <ShownBackdrop {...props} />;
}

function ShownBackdrop({
  color = defaultColor,
  fadeDuration = defaultFadeDuration,
  transparent = false,
  children,
}: BackdropProps) {
  const { backBehavior, close, addBackdrop } = useLayerContext();
  useLayoutEffect(addBackdrop, [addBackdrop]);

  // The recognizer calls the latest function through this ref, so its callback is set once.
  const press = useRef<() => void>(undefined);
  useLayoutEffect(() => {
    press.current = backBehavior === 'block' ? undefined : close;
  });
  const [gestureRecognizers] = useState(() => {
    const tap = new TapGestureRecognizer();
    tap.onTap = () => press.current?.();
    return [tap];
  });

  return (
    <View
      gestureRecognizers={gestureRecognizers}
      layout={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
    >
      {!transparent &&
        (children ?? <Dim color={color} fadeDuration={fadeDuration} />)}
    </View>
  );
}

/** What a backdrop with no children draws. */
function Dim({
  color,
  fadeDuration,
}: {
  color: ColorValue;
  fadeDuration: number;
}) {
  const { isOpen, onExited } = useLayerExit();
  const view = useRef<ViewRef>(null);
  /** The fade that is running, and nothing once it is over. */
  const fade = useRef<Animator | null>(null);
  const isFirst = useRef(true);
  // Read when a fade starts: a new duration does not start one.
  const duration = useRef(fadeDuration);
  useLayoutEffect(() => {
    duration.current = fadeDuration;
  });

  // The opacity is set here, not in `style`: a style prop applies at once, with no animation.
  useLayoutEffect(() => {
    const dim = view.current;
    if (dim === null) return;
    if (isFirst.current) dim.opacity = 0;
    isFirst.current = false;
    // A fade still running stops where it is, and the next one starts from there.
    fade.current?.stopAnimation(true);
    fade.current = null;
    const seconds = duration.current;
    if (seconds <= 0) {
      dim.opacity = isOpen ? 1 : 0;
      if (!isOpen) onExited();
      return;
    }
    fade.current = dim.animate(seconds, AnimationCurve.EaseOut, () => {
      dim.opacity = isOpen ? 1 : 0;
    });
    fade.current.startAnimation();
    const end = setTimeout(() => {
      fade.current = null;
      if (!isOpen) onExited();
    }, seconds * 1000);
    return () => clearTimeout(end);
  }, [isOpen, onExited]);

  return <View ref={view} layout={{ flex: 1 }} style={{ background: color }} />;
}
