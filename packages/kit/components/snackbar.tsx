import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import {
  AnimationCurve,
  GestureRecognizerState,
  PanGestureRecognizer,
  useKeyboardInset,
  useSafeAreaInsets,
  View,
  type Animator,
  type ViewRef,
  type ViewSpec,
} from 'nitro-ui-renderer';
import { Layer, type LayerRef } from 'nitro-ui-layer';
import { motion, radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import {
  createMessageStore,
  useMessages,
  type Message,
} from '@kit/hooks/use-messages';
import { Button, ButtonText } from '@kit/components/button';
import { Text } from '@kit/components/text';

export interface SnackbarOptions {
  /** Milliseconds on the screen. `Infinity`: until it is closed. Default: 4000. */
  duration?: number;
  /** Whether a swipe down closes it. Default: true. */
  swipeToClose?: boolean;
  /**
   * Points added above the bottom safe area, for a bottom tab bar for example. The keyboard covers
   * such a bar, so the snackbar is above the higher of the two. Default: 0.
   */
  offset?: number;
}

/** The props of the component that draws the snackbars. */
export interface SnackbarComponentProps<T> {
  /** What was given to `show()`. */
  data: T;
  /** Closes this snackbar. */
  close: () => void;
}

export interface CreateSnackbarOptions<T> extends SnackbarOptions {
  /** Draws every snackbar, from its data. */
  component: ComponentType<SnackbarComponentProps<T>>;
}

export interface Snackbar<T> {
  /**
   * Shows a snackbar in place of the one on the screen, and returns its `id`. The options win over
   * those of `createSnackbar()`.
   */
  show: (data: T, options?: SnackbarOptions) => number;
  /** Closes a snackbar before the end of its duration. */
  close: (id: number) => void;
  /** Draws the snackbar, above the app. Write it once, at the root of the app. */
  Host: () => ReactNode;
}

/** The data of the default `snackbar`. */
export interface DefaultSnackbarData {
  message: string;
  /** A press on it calls `onPress`, then closes the snackbar. */
  action?: { label: string; onPress: () => void };
}

/** What the store holds for one snackbar: its data, and its options with the defaults applied. */
type SnackbarEntry<T> = Required<SnackbarOptions> & { data: T };

/** Widest snackbar. A phone in portrait is narrower: the snackbar then fills the width. */
const maxSnackbarWidth = sizes.hitTarget * 12; // 528
/** How far a snackbar slides when it comes in and when it leaves. */
const slideDistance = spacing.xl;
/** Seconds of the speed of the finger added to a swipe, to find where it was going. */
const swipeProjection = 0.2;
/**
 * Seconds a closed snackbar stays mounted. Its exit takes `motion.press`, but a `Pressable` calls
 * `onPress` at the end of its press animation, twice as long: a press on the action just before the
 * end of the duration still counts.
 */
const exitDuration = motion.press * 2;

/**
 * Creates a snackbar: a short message at the bottom of the screen, with an action on what just
 * happened. There is one at a time: a new one replaces the one on the screen.
 *
 * `component` draws each snackbar from the data given to `show()`, so one component can draw
 * several types of snackbars. The actions are functions in that data, which the component calls.
 * The duration, the place, the animations and the swipe are handled here.
 *
 * Call it outside a component. `show()` then works everywhere, also outside React. The snackbar is
 * drawn by `Host`, written once at the root of the app, so it stays when the user leaves the screen
 * that showed it.
 */
export function createSnackbar<T>({
  component: Component,
  ...defaults
}: CreateSnackbarOptions<T>): Snackbar<T> {
  const store = createMessageStore<SnackbarEntry<T>>();

  function Host() {
    const messages = useMessages(store);
    // More than one only while a replaced snackbar leaves.
    return messages.map((message) => (
      <SnackbarLayer
        key={message.id}
        message={message}
        onClose={store.close}
        onExited={store.remove}
      >
        <Component
          data={message.data.data}
          close={() => store.close(message.id)}
        />
      </SnackbarLayer>
    ));
  }

  return {
    show: (data, options) => {
      for (const { id } of store.getMessages()) store.close(id);
      return store.show({
        data,
        duration: options?.duration ?? defaults.duration ?? 4000,
        swipeToClose: options?.swipeToClose ?? defaults.swipeToClose ?? true,
        offset: options?.offset ?? defaults.offset ?? 0,
      });
    },
    close: store.close,
    Host,
  };
}

/**
 * The default snackbar: a message and an optional action, on the `primary` color.
 * `<snackbar.Host />` draws it.
 */
export const snackbar = createSnackbar<DefaultSnackbarData>({
  component: DefaultSnackbar,
});

function DefaultSnackbar({
  data: { message, action },
  close,
}: SnackbarComponentProps<DefaultSnackbarData>) {
  const theme = useTheme();
  // The action runs once, also when it is pressed again while the snackbar leaves.
  const isDone = useRef(false);
  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingLeft: spacing.lg,
        // The button has a padding of its own.
        paddingRight: action === undefined ? spacing.lg : spacing.xs,
        paddingVertical: spacing.xs,
      }}
      style={{
        background: theme.primary,
        cornerRadius: radius.md,
        cornerCurve: 'continuous',
      }}
    >
      <Text
        variant="secondary"
        color="onPrimary"
        layout={{ flex: 1, marginVertical: spacing.md }}
      >
        {message}
      </Text>
      {action !== undefined && (
        <Button
          variant="ghost"
          color="accent"
          onPress={() => {
            if (isDone.current) return;
            isDone.current = true;
            action.onPress();
            close();
          }}
          layout={{ flexShrink: 0 }}
        >
          <ButtonText>{action.label}</ButtonText>
        </Button>
      )}
    </View>
  );
}

interface SnackbarLayerProps {
  message: Message<Required<SnackbarOptions>>;
  onClose: (id: number) => void;
  /** Called once the snackbar has left the screen. */
  onExited: (id: number) => void;
  children: ReactNode;
}

/**
 * The layer of one snackbar. Each one has its own, so it is above what is open when it comes: a
 * dialog that opened after the snackbar it replaces, for example.
 */
function SnackbarLayer(props: SnackbarLayerProps) {
  const layer = useRef<LayerRef>(null);
  // The keyboard of the app, which can be open before the layer.
  const keyboardInset = useKeyboardInset();
  useLayoutEffect(() => layer.current?.open(), []);
  return (
    // No backdrop: the app stays usable beside the snackbar.
    <Layer ref={layer} backBehavior="ignore">
      <SnackbarPanel {...props} appKeyboardInset={keyboardInset} />
    </Layer>
  );
}

/** One snackbar in its layer: its place, its duration, its animations and its swipe. */
function SnackbarPanel({
  message: { id, isOpen, data },
  appKeyboardInset,
  onClose,
  onExited,
  children,
}: SnackbarLayerProps & { appKeyboardInset: number }) {
  const { duration, swipeToClose, offset } = data;
  const insets = useSafeAreaInsets();
  const keyboardInset = Math.max(useKeyboardInset(), appKeyboardInset);
  const panel = useRef<ViewRef>(null);
  const [panelMotion] = useState(createMotion);
  useLayoutEffect(() => () => panelMotion.stop(), [panelMotion]);

  // The opacity and the translation are set here, not in `style`: a style prop applies at once,
  // with no animation.
  const isFirst = useRef(true);
  useLayoutEffect(() => {
    const view = panel.current;
    if (view === null) return;
    if (isFirst.current) {
      view.opacity = 0;
      view.setTranslation(0, slideDistance, 0);
    }
    isFirst.current = false;
    panelMotion.stop();
    // A snackbar that is swiped away leaves from where the finger left it.
    const y = isOpen ? 0 : view.translation.y + slideDistance;
    panelMotion.run(view, () => {
      view.opacity = isOpen ? 1 : 0;
      view.setTranslation(0, y, 0);
    });
    if (isOpen) return;
    const end = setTimeout(() => onExited(id), exitDuration * 1000);
    return () => clearTimeout(end);
  }, [isOpen, id, onExited, panelMotion]);

  // A snackbar does not leave under the finger: its duration starts again after a swipe that did
  // not close it.
  const [isDragged, setIsDragged] = useState(false);
  useEffect(() => {
    if (!isOpen || isDragged || !Number.isFinite(duration)) return;
    const end = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(end);
  }, [isOpen, isDragged, duration, id, onClose]);

  // The recognizer is created in the same effect that disposes it, as in `Pressable`.
  const [recognizers, setRecognizers] = useState<PanGestureRecognizer[]>([]);
  useLayoutEffect(() => {
    // A snackbar that leaves no longer follows the finger.
    if (!swipeToClose || !isOpen) return;
    const pan = createSwipeRecognizer({
      onStart: () => {
        panelMotion.stop();
        setIsDragged(true);
      },
      onClose: () => onClose(id),
      onCancel: (view) => {
        setIsDragged(false);
        panelMotion.run(view, () => {
          view.opacity = 1;
          view.setTranslation(0, 0, 0);
        });
      },
    });
    setRecognizers([pan]);
    return () => {
      setRecognizers([]);
      pan.dispose();
    };
  }, [swipeToClose, isOpen, id, onClose, panelMotion]);

  return (
    // Draws nothing, so the touches beside the snackbar go to the app.
    <View
      layout={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'flex-end',
        // The keyboard covers what the offset is for.
        paddingBottom:
          insets.bottom + Math.max(offset, keyboardInset) + spacing.sm,
        paddingLeft: insets.left + spacing.screen,
        paddingRight: insets.right + spacing.screen,
      }}
    >
      <View
        ref={panel}
        gestureRecognizers={recognizers}
        layout={{ width: '100%', maxWidth: maxSnackbarWidth }}
      >
        {children}
      </View>
    </View>
  );
}

interface SwipeHandlers {
  onStart: () => void;
  /** The finger lifted, and the snackbar was on its way out. */
  onClose: () => void;
  /** The finger lifted, or the swipe was cancelled, and the snackbar stays. */
  onCancel: (view: ViewSpec) => void;
}

/** The pan of a swipe. The view follows the finger down, and does not go higher than its place. */
function createSwipeRecognizer({
  onStart,
  onClose,
  onCancel,
}: SwipeHandlers): PanGestureRecognizer {
  const pan = new PanGestureRecognizer();
  pan.maximumNumberOfTouches = 1;
  pan.gestureRecognizerShouldBegin = isDownwards;
  let isActive = false;
  pan.onPan = (recognizer, view) => {
    const { state } = recognizer;
    if (state === GestureRecognizerState.Began) {
      isActive = true;
      onStart();
    }
    if (!isActive) return;
    const y = Math.max(recognizer.translation(view).y, 0);
    if (
      state === GestureRecognizerState.Began ||
      state === GestureRecognizerState.Changed
    ) {
      view.setTranslation(0, y, 0);
      return;
    }
    isActive = false;
    const end = y + swipeProjection * recognizer.velocity(view).y;
    const isOut = end > view.getFrame().height / 2;
    if (state === GestureRecognizerState.Ended && isOut) onClose();
    else onCancel(view);
  };
  return pan;
}

/** Whether the finger moved more down than sideways or up. */
function isDownwards(recognizer: PanGestureRecognizer, view: ViewSpec) {
  const moved = recognizer.translation(view);
  const { x, y } =
    moved.x !== 0 || moved.y !== 0 ? moved : recognizer.velocity(view);
  return y > Math.abs(x);
}

/** Runs one animation at a time on a view, in `motion.press` seconds. */
interface Motion {
  run: (view: ViewSpec, changes: () => void) => void;
  /** Stops the animation that is running: the view stays where it is. */
  stop: () => void;
}

function createMotion(): Motion {
  let running: { animator: Animator; end: number } | undefined;
  const stop = () => {
    if (running === undefined) return;
    clearTimeout(running.end);
    running.animator.stopAnimation(true);
    running = undefined;
  };
  return {
    stop,
    run: (view, changes) => {
      stop();
      const animator = view.animate(
        motion.press,
        AnimationCurve.EaseOut,
        changes,
      );
      animator.startAnimation();
      const end = setTimeout(() => {
        running = undefined;
      }, motion.press * 1000);
      running = { animator, end };
    },
  };
}
