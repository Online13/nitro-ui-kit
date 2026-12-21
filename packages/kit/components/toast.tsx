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
  useSafeAreaInsets,
  View,
  type Animator,
  type ViewRef,
  type ViewSpec,
} from 'nitro-ui-renderer';
import { Layer, type LayerRef } from 'nitro-ui-layer';
import { motion, radius, spacing, useTheme } from '@kit/theme/theme';
import {
  createMessageStore,
  useMessages,
  type Message,
} from '@kit/hooks/use-messages';
import { Text } from '@kit/components/text';

export interface ToastOptions {
  /** Milliseconds on the screen. `Infinity`: until it is closed. Default: 3000. */
  duration?: number;
  /** Whether a swipe towards the top of the screen closes it. Default: true. */
  swipeToClose?: boolean;
}

/** The props of the component that draws the toasts. */
export interface ToastComponentProps<T> {
  /** What was given to `show()`. */
  data: T;
  /** Closes this toast. */
  close: () => void;
}

export interface CreateToastOptions<T> extends ToastOptions {
  /** Draws every toast, from its data. */
  component: ComponentType<ToastComponentProps<T>>;
}

export interface Toast<T> {
  /** Shows a toast, and returns its `id`. The options win over those of `createToast()`. */
  show: (data: T, options?: ToastOptions) => number;
  /** Closes a toast before the end of its duration. */
  close: (id: number) => void;
  /** Draws the toasts, above the app. Write it once, at the root of the app. */
  Host: () => ReactNode;
}

/** The data of the default `toast`. */
export interface ToastData {
  message: string;
}

/** What the store holds for one toast: its data, and its options with the defaults applied. */
type ToastEntry<T> = Required<ToastOptions> & { data: T };

/** How many toasts are on the screen at most. One more closes the oldest. */
const maxToasts = 3;
/** How far a toast slides when it comes in and when it leaves. */
const slideDistance = spacing.xl;
/** Seconds of the speed of the finger added to a swipe, to find where it was going. */
const swipeProjection = 0.2;

/**
 * Creates a toast: short messages above the app, that leave by themselves and ask for nothing.
 *
 * `component` draws each toast from the data given to `show()`, so one component can draw several
 * types of toasts. The list, the duration, the animations and the swipe are handled here.
 *
 * Call it outside a component. `show()` then works everywhere, also outside React. The toasts are
 * drawn by `Host`, written once at the root of the app.
 */
export function createToast<T>({
  component: Component,
  ...defaults
}: CreateToastOptions<T>): Toast<T> {
  const store = createMessageStore<ToastEntry<T>>();

  function Host() {
    const messages = useMessages(store);
    const layer = useRef<LayerRef>(null);
    const isEmpty = messages.length === 0;
    useLayoutEffect(() => {
      if (isEmpty) layer.current?.close();
      else layer.current?.open();
    }, [isEmpty]);
    return (
      // No backdrop: the app stays usable beside the toasts.
      <Layer ref={layer} backBehavior="ignore">
        <ToastStack>
          {[...messages].reverse().map((message, index) => (
            <ToastItem
              key={message.id}
              message={message}
              index={index}
              onClose={store.close}
              onExited={store.remove}
            >
              <Component
                data={message.data.data}
                close={() => store.close(message.id)}
              />
            </ToastItem>
          ))}
        </ToastStack>
      </Layer>
    );
  }

  return {
    show: (data, options) => {
      const id = store.show({
        data,
        duration: options?.duration ?? defaults.duration ?? 3000,
        swipeToClose: options?.swipeToClose ?? defaults.swipeToClose ?? true,
      });
      const open = store.getMessages().filter((message) => message.isOpen);
      for (const oldest of open.slice(0, -maxToasts)) store.close(oldest.id);
      return id;
    },
    close: store.close,
    Host,
  };
}

/** The default toast: a message on the `primary` color. `<toast.Host />` draws it. */
export const toast = createToast<ToastData>({ component: DefaultToast });

function DefaultToast({ data }: ToastComponentProps<ToastData>) {
  const theme = useTheme();
  return (
    <View
      layout={{
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
      }}
      style={{
        background: theme.primary,
        cornerRadius: radius.md,
        cornerCurve: 'continuous',
      }}
    >
      <Text variant="secondary" color="onPrimary">
        {data.message}
      </Text>
    </View>
  );
}

/** The column of the toasts, at the top of the screen. It draws nothing, so it takes no touch. */
function ToastStack({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      layout={{
        alignItems: 'center',
        gap: spacing.sm,
        paddingTop: insets.top + spacing.sm,
        paddingLeft: insets.left + spacing.screen,
        paddingRight: insets.right + spacing.screen,
      }}
    >
      {children}
    </View>
  );
}

interface ToastItemProps {
  message: Message<Required<ToastOptions>>;
  /** Its place in the column, from the top. */
  index: number;
  onClose: (id: number) => void;
  /** Called once the exit animation is over. */
  onExited: (id: number) => void;
  children: ReactNode;
}

/**
 * One toast: its duration, its animations and its swipe. The outer view moves to its new place
 * when a toast comes or leaves above it. The inner one comes in, follows the finger and leaves.
 */
function ToastItem({
  message: { id, isOpen, data },
  index,
  onClose,
  onExited,
  children,
}: ToastItemProps) {
  const { duration, swipeToClose } = data;
  const slot = useRef<ViewRef>(null);
  const panel = useRef<ViewRef>(null);
  const [slotMotion] = useState(createMotion);
  const [panelMotion] = useState(createMotion);
  useLayoutEffect(
    () => () => {
      slotMotion.stop();
      panelMotion.stop();
    },
    [slotMotion, panelMotion],
  );

  // The layout has already moved the slot when this runs. It is put back where it was with a
  // translation, which is animated to zero.
  const shownAt = useRef<number>(undefined);
  useLayoutEffect(() => {
    const view = slot.current;
    if (view === null) return;
    const { y } = view.getFrame();
    const previous = shownAt.current;
    shownAt.current = y;
    if (previous === undefined || previous === y) return;
    slotMotion.stop();
    view.setTranslation(0, previous + view.translation.y - y, 0);
    slotMotion.run(view, () => view.setTranslation(0, 0, 0));
  }, [index, slotMotion]);

  // The opacity and the translation are set here, not in `style`: a style prop applies at once,
  // with no animation.
  const isFirst = useRef(true);
  useLayoutEffect(() => {
    const view = panel.current;
    if (view === null) return;
    if (isFirst.current) {
      view.opacity = 0;
      view.setTranslation(0, -slideDistance, 0);
    }
    isFirst.current = false;
    panelMotion.stop();
    // A toast that is swiped away leaves from where the finger left it.
    const y = isOpen ? 0 : view.translation.y - slideDistance;
    panelMotion.run(
      view,
      () => {
        view.opacity = isOpen ? 1 : 0;
        view.setTranslation(0, y, 0);
      },
      isOpen ? undefined : () => onExited(id),
    );
  }, [isOpen, id, onExited, panelMotion]);

  // A toast does not leave under the finger: its duration starts again after a swipe that did not
  // close it.
  const [isDragged, setIsDragged] = useState(false);
  useEffect(() => {
    if (!isOpen || isDragged || !Number.isFinite(duration)) return;
    const end = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(end);
  }, [isOpen, isDragged, duration, id, onClose]);

  // The recognizer is created in the same effect that disposes it, as in `Pressable`.
  const [recognizers, setRecognizers] = useState<PanGestureRecognizer[]>([]);
  useLayoutEffect(() => {
    // A toast that leaves no longer follows the finger.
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
    <View ref={slot} layout={{ maxWidth: '100%' }}>
      <View ref={panel} gestureRecognizers={recognizers}>
        {children}
      </View>
    </View>
  );
}

interface SwipeHandlers {
  onStart: () => void;
  /** The finger lifted, and the toast was on its way out. */
  onClose: () => void;
  /** The finger lifted, or the swipe was cancelled, and the toast stays. */
  onCancel: (view: ViewSpec) => void;
}

/** The pan of a swipe. The view follows the finger up, and does not go lower than its place. */
function createSwipeRecognizer({
  onStart,
  onClose,
  onCancel,
}: SwipeHandlers): PanGestureRecognizer {
  const pan = new PanGestureRecognizer();
  pan.maximumNumberOfTouches = 1;
  pan.gestureRecognizerShouldBegin = isUpwards;
  let isActive = false;
  pan.onPan = (recognizer, view) => {
    const { state } = recognizer;
    if (state === GestureRecognizerState.Began) {
      isActive = true;
      onStart();
    }
    if (!isActive) return;
    const y = Math.min(recognizer.translation(view).y, 0);
    if (
      state === GestureRecognizerState.Began ||
      state === GestureRecognizerState.Changed
    ) {
      view.setTranslation(0, y, 0);
      return;
    }
    isActive = false;
    const end = y + swipeProjection * recognizer.velocity(view).y;
    const isOut = end < -view.getFrame().height / 2;
    if (state === GestureRecognizerState.Ended && isOut) onClose();
    else onCancel(view);
  };
  return pan;
}

/** Whether the finger moved more up than sideways or down. */
function isUpwards(recognizer: PanGestureRecognizer, view: ViewSpec) {
  const moved = recognizer.translation(view);
  const { x, y } =
    moved.x !== 0 || moved.y !== 0 ? moved : recognizer.velocity(view);
  return -y > Math.abs(x);
}

/** Runs one animation at a time on a view, in `motion.press` seconds. */
interface Motion {
  run: (view: ViewSpec, changes: () => void, onEnd?: () => void) => void;
  /** Stops the animation that is running: the view stays where it is, and `onEnd` is not called. */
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
    run: (view, changes, onEnd) => {
      stop();
      const animator = view.animate(
        motion.press,
        AnimationCurve.EaseOut,
        changes,
      );
      animator.startAnimation();
      const end = setTimeout(() => {
        running = undefined;
        onEnd?.();
      }, motion.press * 1000);
      running = { animator, end };
    },
  };
}
