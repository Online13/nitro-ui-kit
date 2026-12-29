import {
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import { ViewControllerContext } from 'nitro-ui-renderer';
import { LayerContext } from './LayerContext';
import { LayerExits } from './LayerExits';
import { NativeLayerHost } from './NativeLayerHost';
import { LayerHost, type LayerBackBehavior } from './specs/LayerHost.nitro';
import { useViewControllerSize } from './useViewControllerSize';

/** Opens and closes a {@link Layer}. */
export interface LayerRef {
  /** Opens the layer above the layers already open. An open layer stays where it is. */
  open: () => void;
  /** Closes the layer: its children leave the screen after their exit animations. */
  close: () => void;
}

/** Props for a {@link Layer}. */
export interface LayerProps {
  ref?: Ref<LayerRef>;
  /**
   * What the layer shows. Mounted while the layer is open, and during its exit. With a `Backdrop`,
   * the layer blocks the touches on what is behind it. Without one, the touches beside the
   * children go there.
   */
  children?: ReactNode;
  /**
   * On the back action (the back button on Android, the VoiceOver escape gesture on iOS): the
   * layer closes, nothing happens, or the back action goes to the layer below or to the screen.
   * Default: `'close'`.
   */
  backBehavior?: LayerBackBehavior;
  /** Called once the layer is open. */
  onShow?: () => void;
  /** Called once the layer is closed, after the exit animations. */
  onDismiss?: () => void;
}

type LayerState = {
  status: 'closed' | 'open' | 'closing';
  closeCount: number;
};

/**
 * Shows its children above the whole app, status bar area included, wherever it is written in the
 * React tree. The children keep the React context of that place.
 *
 * It is closed until `ref.open()`. It handles the back action, and the layers stack in the order
 * they open. What is inside is up to the children: backdrop, content, position, gestures,
 * animations.
 */
export function Layer({
  ref,
  children,
  backBehavior = 'close',
  onShow,
  onDismiss,
}: LayerProps) {
  const [{ status, closeCount }, setState] = useState<LayerState>({
    status: 'closed',
    closeCount: 0,
  });
  const [layer] = useState<LayerRef>(() => ({
    open: () =>
      setState((state) =>
        state.status === 'open' ? state : { ...state, status: 'open' },
      ),
    close: () =>
      setState((state) =>
        state.status === 'open'
          ? { status: 'closing', closeCount: state.closeCount + 1 }
          : state,
      ),
  }));
  useImperativeHandle(ref, () => layer, [layer]);

  const events = useRef({ onShow, onDismiss });
  useLayoutEffect(() => {
    events.current = { onShow, onDismiss };
  });

  // Each `onShow` is followed by one `onDismiss`, also when the layer opens again during its exit.
  const isShown = useRef(false);
  const onShown = useCallback(() => {
    isShown.current = true;
    events.current.onShow?.();
  }, []);
  useLayoutEffect(() => {
    if (status !== 'closed' || !isShown.current) return;
    isShown.current = false;
    events.current.onDismiss?.();
  }, [status]);

  const onExited = useCallback(
    () =>
      setState((state) =>
        state.status === 'closing' ? { ...state, status: 'closed' } : state,
      ),
    [],
  );

  if (status === 'closed') return null;
  return (
    <ShownLayer
      isOpen={status === 'open'}
      closeCount={closeCount}
      close={layer.close}
      backBehavior={backBehavior}
      onShown={onShown}
      onExited={onExited}
    >
      {children}
    </ShownLayer>
  );
}

interface ShownLayerProps {
  isOpen: boolean;
  closeCount: number;
  close: () => void;
  backBehavior: LayerBackBehavior;
  /** The children are on screen. */
  onShown: () => void;
  /** The exits are finished: the layer can be removed. */
  onExited: () => void;
  children?: ReactNode;
}

/** A layer on screen: open, or playing its exit. Its native host lives as long as it is mounted. */
function ShownLayer({
  isOpen,
  closeCount,
  close,
  backBehavior,
  onShown,
  onExited,
  children,
}: ShownLayerProps) {
  const [host] = useState(() => new LayerHost());
  const [exits] = useState(() => new LayerExits());
  const size = useViewControllerSize(host.viewController);

  // The children are mounted once the host is on screen: their first render has the size and the
  // safe areas of the screen, and their enter animations run in a view that is in a window.
  const [isAttached, setIsAttached] = useState(false);
  const [backHandlers] = useState(() => new Set<() => boolean>());
  const behavior = useRef(backBehavior);
  useLayoutEffect(() => {
    behavior.current = backBehavior;
  });
  useLayoutEffect(() => {
    // The last handler added is asked first. The native host calls this one with `'block'` too.
    host.onBack = () => {
      const handlers = [...backHandlers].reverse();
      if (handlers.some((handler) => handler())) return;
      if (behavior.current === 'close') close();
    };
    host.show();
    setIsAttached(true);
    return () => {
      host.hide();
      host.onBack = undefined;
    };
  }, [host, close]);
  useLayoutEffect(() => {
    if (isAttached) onShown();
  }, [isAttached, onShown]);

  const [backdropCount, setBackdropCount] = useState(0);
  const addBackdrop = useCallback(() => {
    setBackdropCount((count) => count + 1);
    return () => setBackdropCount((count) => count - 1);
  }, []);

  // Runs after the effects of the children: one that finished its exit there is counted.
  useLayoutEffect(() => {
    if (isOpen) return;
    const check = () => {
      if (exits.isFinished(closeCount)) onExited();
    };
    exits.onChange = check;
    check();
    return () => {
      exits.onChange = undefined;
    };
  }, [isOpen, closeCount, exits, onExited]);

  const addBackHandler = useCallback(
    (handler: () => boolean) => {
      backHandlers.add(handler);
      return () => {
        backHandlers.delete(handler);
      };
    },
    [backHandlers],
  );

  const context = useMemo(
    () => ({
      isOpen,
      close,
      closeCount,
      exits,
      backBehavior,
      addBackdrop,
      addBackHandler,
    }),
    [
      isOpen,
      close,
      closeCount,
      exits,
      backBehavior,
      addBackdrop,
      addBackHandler,
    ],
  );

  return (
    <LayerContext value={context}>
      <ViewControllerContext value={host.viewController}>
        <NativeLayerHost
          host={host}
          // A layer that is closing no longer takes the back action. With `'block'`, the native host
          // calls `onBack` too: a handler of `useLayerBack` can take the action, and the layer does
          // nothing else.
          backBehavior={
            !isOpen
              ? 'ignore'
              : backBehavior === 'block'
                ? 'close'
                : backBehavior
          }
          passThrough={backdropCount === 0}
          layout={{ position: 'absolute', top: 0, left: 0, ...size }}
        >
          {isAttached && children}
        </NativeLayerHost>
      </ViewControllerContext>
    </LayerContext>
  );
}
