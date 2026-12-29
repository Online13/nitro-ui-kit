import {
  Activity,
  Children,
  createContext,
  Fragment,
  isValidElement,
  use,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { Platform } from 'nitro-ui-core';
import {
  AnimationCurve,
  GestureRecognizerState,
  PanGestureRecognizer,
  useKeyboardInset,
  useRootContext,
  useSafeAreaInsets,
  View,
  type Animator,
  type ViewProps,
  type ViewRef,
  type ViewSpec,
} from 'nitro-ui-renderer';
import {
  Backdrop,
  Layer,
  useLayer,
  useLayerBack,
  useLayerExit,
  type BackdropProps,
  type LayerRef,
} from 'nitro-ui-layer';
import { motion, radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';

/** `open()` and `close()`, and the `push()` and `pop()` of a `BottomSheetStack`. */
export interface BottomSheetRef extends LayerRef {
  /** Goes to the page `name` of the `BottomSheetStack`. Does nothing while the sheet is closed. */
  push: (name: string) => void;
  /** Goes back one page. Does nothing on the first page, and while the sheet is closed. */
  pop: () => void;
}

export interface BottomSheetProps {
  /** A `Ref<LayerRef>` works too, for code that only opens and closes the sheet. */
  ref?: Ref<BottomSheetRef> | Ref<LayerRef>;
  /**
   * A `BottomSheetBackdrop`, then a `BottomSheetContent`, and any view beside them. Mounted while
   * the sheet is open: the state inside is lost when it closes.
   */
  children: ReactNode;
  /**
   * 'close': a drag down, a press on the backdrop and the back action close the sheet. 'block':
   * none of them does. Default: 'close'.
   */
  backBehavior?: 'close' | 'block';
  /** Called once the sheet is open. */
  onShow?: () => void;
  /** Called once the sheet is closed, after its exit animation. */
  onDismiss?: () => void;
}

/** Those of the `Backdrop` of `nitro-ui-layer`, without its fade: the sheet sets the opacity. */
export type BottomSheetBackdropProps = DistributiveOmit<
  BackdropProps,
  'fadeDuration'
>;

/** The props of the view around the children. */
export type BottomSheetFloatingProps = ViewProps;

/**
 * `layout` and `style` are merged over the look of the panel. The padding and the gaps of `layout`
 * are those of the content. The sheet sets the height.
 */
export interface BottomSheetContentProps extends ViewProps {
  /**
   * The heights the sheet rests at, from lowest to highest: points (`320`), a percentage of the
   * screen (`'50%'`), or `'content'` for the height of the children. Default: `['content']`.
   */
  snapPoints?: readonly (number | string)[];
  /** The snap point the sheet is at. The sheet goes to it when it changes. Default: 0. */
  index?: number;
  /** Called when the sheet settles on another snap point. */
  onIndexChange?: (index: number) => void;
  /** Floats above the bottom edge, with its four corners rounded. Default: false. */
  detached?: boolean;
  /**
   * When the keyboard opens: 'interactive', the sheet rises with it; 'extend', it also goes to its
   * highest snap point; 'none', it does not move. Default: 'interactive'.
   */
  keyboardBehavior?: 'interactive' | 'extend' | 'none';
}

/** Its children, a title for example, are under the bar, in the area that takes the drag. */
export type BottomSheetHandleProps = ViewProps;

export interface BottomSheetStackProps {
  /** The page shown when the sheet opens. */
  initialPage: string;
  /** `BottomSheetPage`s. */
  children: ReactNode;
}

/** `layout` is merged over the one of the page, which fills the height the sheet gives it. */
export interface BottomSheetPageProps extends ViewProps {
  /** The name `push` takes. */
  name: string;
  /**
   * As those of `BottomSheetContent`, for this page. Without `snapPoints`, the page uses the three
   * props of `BottomSheetContent`, so the height of its content by default.
   */
  snapPoints?: readonly (number | string)[];
  /** The snap point the page opens at, and goes to when it changes. Default: 0. */
  index?: number;
  /** Called when the sheet settles on another snap point of this page. Not on a change of page. */
  onIndexChange?: (index: number) => void;
}

/** What `useBottomSheetStack` gives. */
export interface BottomSheetStackValue {
  /** The name of the current page. */
  page: string;
  /** Goes to the page `name`. */
  push: (name: string) => void;
  /** Goes back one page. Does nothing on the first one. */
  pop: () => void;
  /** Whether there is a page to go back to. */
  canGoBack: boolean;
}

const contentOnly: readonly (number | string)[] = ['content'];
/** The default color of `Backdrop`: black at 40%. */
const defaultDimColor = 0x00000066;
/** Seconds of the speed of the finger added to a drag, to find where it was going. */
const dragProjection = 0.2;
/** How much of a drag past the last snap point the sheet follows. */
const overdragFactor = 2.5;
/**
 * How far the panel goes on under the bottom edge of the screen, so a drag past the last snap
 * point shows no gap under it. The bottom corners are there too: the four corners stay the same,
 * which is the shape that every version of Android can clip.
 */
const hiddenHeight = sizes.hitTarget * 3; // 132
/** Space around a detached panel. */
const detachedMargin = spacing.sm;
/** Size of the bar of the handle. */
const barWidth = sizes.hitTarget - spacing.sm; // 36
const barHeight = spacing.xs; // 4
/** Height of the handle, without its children. */
const handleHeight = spacing.xl; // 24
/** Milliseconds of a drag that give the speed of the finger. */
const speedWindow = 100;
/** Milliseconds between two calls of `loadShownImages` during an animation. */
const imageCheckInterval = 50;

/** What `BottomSheet` gives to its parts. */
interface Sheet {
  canClose: boolean;
  /** The view that dims the app. */
  dim: RefObject<ViewRef | null>;
  /** What a drag of the handle does. Set by `BottomSheetContent`. */
  drag: RefObject<SheetDrag | undefined>;
  floating: FloatingViews;
  /** The pages of the `BottomSheetStack`. Set by it. */
  pages: StackPages;
  /** What `BottomSheetContent` does before a change of page. Set by it. */
  panel: RefObject<SheetPanel | undefined>;
  /** The heights of the pages. Set by `BottomSheetStack`. */
  pageViews: RefObject<PageViews | undefined>;
  /** The stack of the open sheet, for the `ref`. */
  navigation: RefObject<StackNavigation | undefined>;
}

interface SheetPanel {
  /**
   * Stops the sheet where it is, before a change of page: the next page starts from there.
   * Returns the snap point the page is left at.
   */
  leave: () => number;
}

interface PageViews {
  /** The height of the page of this key, from its last layout. */
  heightOf: (key: number) => number | undefined;
}

/** One page in the stack. */
interface PageEntry {
  key: number;
  /** The name of the page. `undefined` for the first one, the `initialPage` of the stack. */
  name?: string;
  /** The snap point the page was left at, for `pop`. */
  index?: number;
}

interface StackState {
  /** The pages, the current one last. The first one is the `initialPage`. */
  entries: readonly PageEntry[];
  /** The page that fades out: the previous one after a `push`, the popped one after a `pop`. */
  leaving?: { entry: PageEntry; height?: number };
  /** How many times the page changed. Each change starts a fade. */
  change: number;
}

interface StackNavigation {
  push: (name: string) => void;
  /** Returns whether it went back. */
  pop: () => boolean;
}

interface Stack {
  state: StackState;
  value: BottomSheetStackValue;
  /** Removes the page that faded out, once the fade of the change `change` is over. */
  endFade: (change: number) => void;
}

const StackContext = createContext<Stack | undefined>(undefined);

function useStack(part: string): Stack {
  const stack = use(StackContext);
  if (stack === undefined) {
    throw new Error(`${part} must be inside a BottomSheet.`);
  }
  return stack;
}

/** The steps of a drag. `moved` is the distance of the finger, positive towards the bottom. */
interface SheetDrag {
  start: () => void;
  move: (moved: number) => void;
  /** `speed` in points per second, positive towards the bottom. */
  end: (speed: number) => void;
  cancel: () => void;
}

const SheetContext = createContext<Sheet | undefined>(undefined);

function useSheet(part: string): Sheet {
  const sheet = use(SheetContext);
  if (sheet === undefined) {
    throw new Error(`${part} must be inside a BottomSheet.`);
  }
  return sheet;
}

/**
 * A panel that slides up from the bottom of the screen, above the whole app. It is closed until
 * `ref.open()`, and can be written anywhere in the React tree. It has no look of its own:
 * `BottomSheetBackdrop` covers the app, and `BottomSheetContent` is the panel. Any other view is
 * placed on the backdrop and does not move.
 */
export function BottomSheet({
  ref,
  backBehavior = 'close',
  children,
  ...props
}: BottomSheetProps) {
  const layer = useRef<LayerRef>(null);
  const dim = useRef<ViewRef>(null);
  const drag = useRef<SheetDrag>(undefined);
  const panel = useRef<SheetPanel>(undefined);
  const pageViews = useRef<PageViews>(undefined);
  const navigation = useRef<StackNavigation>(undefined);
  const [floating] = useState(createFloatingViews);
  const [pages] = useState(createStackPages);
  const canClose = backBehavior === 'close';
  const sheet = useMemo(
    () => ({
      canClose,
      dim,
      drag,
      floating,
      pages,
      panel,
      pageViews,
      navigation,
    }),
    [canClose, floating, pages],
  );
  useImperativeHandle(
    ref as Ref<BottomSheetRef> | undefined,
    (): BottomSheetRef => ({
      open: () => layer.current?.open(),
      close: () => layer.current?.close(),
      push: (name) => navigation.current?.push(name),
      pop: () => {
        navigation.current?.pop();
      },
    }),
    [],
  );
  return (
    <SheetContext value={sheet}>
      <Layer {...props} ref={layer} backBehavior={backBehavior}>
        <SheetStack>{children}</SheetStack>
      </Layer>
    </SheetContext>
  );
}

const firstPage: StackState = { entries: [{ key: 0 }], change: 0 };

/**
 * The stack of pages of the open sheet. It is inside the layer: its state is lost when the sheet
 * closes. Without a `BottomSheetStack`, it stays on its first page.
 */
function SheetStack({ children }: { children: ReactNode }) {
  const sheet = useSheet('BottomSheet');
  const { isOpen } = useLayer();
  const { initialPage } = useSyncExternalStore(
    sheet.pages.subscribe,
    sheet.pages.get,
  );
  const [state, setState] = useState(firstPage);
  // `push` and `pop` read the state of the last call, which may not be rendered yet.
  const latest = useRef({ state, isOpen });
  useLayoutEffect(() => {
    latest.current.isOpen = isOpen;
  });

  const [actions] = useState(() => {
    let nextKey = 1;
    const update = (next: StackState) => {
      latest.current.state = next;
      setState(next);
    };
    /** The page that fades out, with the height it has now. */
    const leave = (entry: PageEntry) => ({
      entry,
      height: sheet.pageViews.current?.heightOf(entry.key),
    });
    return {
      push: (name: string) => {
        const { state: current, isOpen: open } = latest.current;
        if (!open) return;
        if (!sheet.pages.get().pages.has(name)) {
          throw new Error(
            `BottomSheetStack: there is no BottomSheetPage named '${name}'.`,
          );
        }
        const top = current.entries.at(-1)!;
        const index = sheet.panel.current?.leave();
        update({
          entries: [
            ...current.entries.slice(0, -1),
            { ...top, index },
            { key: nextKey++, name },
          ],
          leaving: leave(top),
          change: current.change + 1,
        });
      },
      pop: () => {
        const { state: current, isOpen: open } = latest.current;
        if (!open || current.entries.length < 2) return false;
        const top = current.entries.at(-1)!;
        sheet.panel.current?.leave();
        update({
          entries: current.entries.slice(0, -1),
          leaving: leave(top),
          change: current.change + 1,
        });
        return true;
      },
      endFade: (change: number) => {
        const current = latest.current.state;
        if (current.change !== change || current.leaving === undefined) return;
        update({ ...current, leaving: undefined });
      },
    };
  });

  useLayoutEffect(() => {
    sheet.navigation.current = actions;
    return () => {
      sheet.navigation.current = undefined;
    };
  }, [sheet.navigation, actions]);

  // The back action goes back one page. On the first page, the sheet does what `backBehavior` says.
  useLayerBack(actions.pop);

  const top = state.entries.at(-1)!;
  const page = top.name ?? initialPage ?? '';
  const canGoBack = state.entries.length > 1;
  const stack = useMemo(
    () => ({
      state,
      endFade: actions.endFade,
      value: {
        page,
        canGoBack,
        push: actions.push,
        pop: () => {
          actions.pop();
        },
      },
    }),
    [state, page, canGoBack, actions],
  );
  return <StackContext value={stack}>{children}</StackContext>;
}

/**
 * Covers the app behind the sheet, and dims less as the sheet goes down. A press on it closes the
 * sheet, except with `backBehavior` 'block'. Write it first, as a direct child of `BottomSheet`.
 * Without it, the app stays usable behind the sheet.
 */
export function BottomSheetBackdrop({
  color = defaultDimColor,
  transparent = false,
  children,
}: BottomSheetBackdropProps) {
  const { dim } = useSheet('BottomSheetBackdrop');
  if (transparent) return <Backdrop transparent />;
  return (
    <Backdrop>
      <View
        ref={dim}
        layout={{ flex: 1 }}
        style={{ background: children === undefined ? color : undefined }}
      >
        {children}
      </View>
    </Backdrop>
  );
}

/**
 * Whether the sheet around the component is open, and a way to close it. It is the `useLayer` of
 * `nitro-ui-layer`.
 */
export const useBottomSheet = useLayer;

/**
 * Just above the panel, and moves with it. Its children are at the end side by default.
 *
 * `BottomSheetContent` draws it in the view that holds the panel, so the two can't come apart,
 * also when the content changes its height. Its children get the React context of the
 * `BottomSheet`, not the one of a provider written inside it.
 */
export function BottomSheetFloating({
  layout,
  ...props
}: BottomSheetFloatingProps) {
  const { floating } = useSheet('BottomSheetFloating');
  const id = useId();
  useLayoutEffect(() => {
    floating.set(
      id,
      <View
        {...props}
        layout={{
          alignItems: 'flex-end',
          paddingHorizontal: spacing.screen,
          paddingBottom: spacing.md,
          ...layout,
        }}
      />,
    );
  });
  useLayoutEffect(() => () => floating.remove(id), [floating, id]);
  return null;
}

/** How the panel is laid out. */
interface SheetSize {
  /** The snap point it rests at, or goes to. */
  index: number;
  /**
   * Smallest height while it moves, so its content stays in view until the panel has gone down.
   * 0 at rest.
   */
  room: number;
  isDragging: boolean;
  /** False in the first render, which reads the height of the content. */
  isMeasured: boolean;
  /** The key of the page the sheet is laid out for. */
  page: number;
}

/** What changes while the sheet moves, with no render. */
interface SheetMovement {
  phase: 'rest' | 'moving' | 'dragging' | 'closing';
  /**
   * The move that starts once the panel has its new layout: from this visible height, or from
   * under the screen.
   */
  next?: { from: number | 'closed' };
  drag?: {
    from: number;
    visible: number;
    lowest: number;
    highest: number;
    room: number;
  };
  /** The last snap point the sheet rested at. */
  settledIndex: number;
  /** The last height of the children, for a sheet that has `'content'` among other heights. */
  contentHeight: number;
  /** Where the sheet goes back when the keyboard closes. */
  indexBeforeKeyboard?: number;
  /** The visible height when the page was left: the next page starts its move from there. */
  leftFrom?: number;
}

/**
 * The panel. Its children are in a column, with no padding: a `BottomSheetHandle` first, then any
 * component. Long content goes in a `ScrollView`.
 *
 * At rest, the layout alone gives the height of the panel, which ends at the bottom edge: content
 * that grows makes it taller at once, and the end of a scroll view is above the bottom edge at
 * each snap point. To move, the panel first takes the larger of the two heights, with a
 * translation that leaves it where it was. Then only the translation changes, which costs no
 * layout. The panel takes its new height when it stops.
 */
export function BottomSheetContent({
  children,
  snapPoints: contentSnapPoints = contentOnly,
  index: contentIndex = 0,
  onIndexChange: contentOnIndexChange,
  detached = false,
  keyboardBehavior = 'interactive',
  layout = {},
  style,
  ...props
}: BottomSheetContentProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const windowHeight = useWindowHeight();
  const keyboardInset = useKeyboardInset();
  const { close } = useLayer();
  const { isOpen, onExited } = useLayerExit();
  const sheet = useSheet('BottomSheetContent');
  const { canClose, dim, drag, floating } = sheet;
  const stack = useStack('BottomSheetContent');
  const pages = useSyncExternalStore(sheet.pages.subscribe, sheet.pages.get);
  const top = stack.state.entries.at(-1)!;
  // The props of the page shown, when it has `snapPoints`.
  const fromContent = { snapPoints: contentSnapPoints, index: contentIndex };
  const pageSnap = readPageSnap(pages, top, fromContent);
  const { snapPoints, index } = pageSnap;

  /** Holds the floating views and the panel: the only view that moves. */
  const group = useRef<ViewRef>(null);
  const panel = useRef<ViewRef>(null);
  const content = useRef<ViewRef>(null);
  /** Under the content, for the safe area and for what is under the screen. */
  const footer = useRef<ViewRef>(null);

  const lastIndex = snapPoints.length - 1;
  const toIndex = (value: number) => Math.max(0, Math.min(value, lastIndex));
  const [size, setSize] = useState<SheetSize>(() => ({
    index: toIndex(index),
    room: 0,
    isDragging: false,
    isMeasured: false,
    page: top.key,
  }));
  const [movement] = useState<SheetMovement>(() => ({
    phase: 'moving',
    settledIndex: size.index,
    contentHeight: 0,
  }));
  const [animation] = useState(createAnimation);

  const isExtended = keyboardBehavior === 'extend' && keyboardInset > 0;
  if (top.key !== size.page) {
    // Another page: the panel keeps the height it has, and moves after the commit, as for a snap
    // point. `leave()` stopped it and read where it was.
    const from = movement.leftFrom;
    movement.leftFrom = undefined;
    const start = toIndex(top.index ?? index);
    const next = isExtended ? lastIndex : start;
    movement.indexBeforeKeyboard = isExtended ? start : undefined;
    // A change of page does not call `onIndexChange`.
    movement.settledIndex = next;
    movement.drag = undefined;
    if (from !== undefined) {
      movement.phase = 'moving';
      movement.next = { from };
    }
    setSize({
      index: next,
      room: Math.max(from ?? 0, 0),
      isDragging: false,
      isMeasured: size.isMeasured,
      page: top.key,
    });
  }

  const hidden = detached ? 0 : hiddenHeight;
  const raise = keyboardBehavior === 'none' ? 0 : keyboardInset;
  const bottom = raise + (detached ? insets.bottom + detachedMargin : 0);
  /** The room between the top safe area and the bottom of the panel. */
  const available = Math.max(windowHeight - insets.top - bottom, 0);

  const snapPoint = snapPoints[toIndex(size.index)] ?? 'content';
  let height: number | undefined;
  if (size.isDragging) {
    height = size.room;
  } else if (size.isMeasured && snapPoint !== 'content') {
    height = Math.max(toPoints(snapPoint, windowHeight), size.room);
  }

  /** The heights of the last layout, and how far down the sheet is out of the screen. */
  const readFrame = () => {
    const panelFrame = panel.current?.getFrame();
    const contentFrame = content.current?.getFrame();
    const footerFrame = footer.current?.getFrame();
    const groupFrame = group.current?.getFrame();
    if (!panelFrame || !contentFrame || !footerFrame || !groupFrame) return;
    const visible = panelFrame.height - hidden;
    const closed = windowHeight - groupFrame.y;
    // The border of the panel is above the content, and under the footer too.
    const natural = footerFrame.y + footerFrame.height + contentFrame.y;
    const toHeight = (point: number | string = 'content') =>
      Math.min(
        point === 'content'
          ? movement.contentHeight
          : toPoints(point, windowHeight),
        // The floating views are above the panel, in the group.
        available - panelFrame.y,
      );
    return {
      visible,
      closed,
      natural: natural - hidden,
      toHeight,
      /** The opacity of the backdrop: 1 from the lowest snap point up, 0 once closed. */
      toOpacity: (shown: number) => {
        const under = closed - visible;
        const total = toHeight(snapPoints[0]) + under;
        return total > 0
          ? Math.max(0, Math.min((shown + under) / total, 1))
          : 1;
      },
    };
  };

  /** Puts the top of the panel `shown` points above its bottom edge, with no animation. */
  const place = (shown: number) => {
    const frame = readFrame();
    if (frame === undefined) return;
    group.current?.setTranslation(0, frame.visible - shown, 0);
    if (dim.current) dim.current.opacity = frame.toOpacity(shown);
    loadShownImages(footer.current);
  };

  // The timer of an animation calls this one, after the render that started it.
  const settled = useRef(contentOnIndexChange);
  useLayoutEffect(() => {
    const { name } = pageSnap;
    settled.current =
      name === undefined
        ? contentOnIndexChange
        : (next) => sheet.pages.onIndexChange(name)?.(next);
  });

  const settle = (next: number) => {
    movement.phase = 'rest';
    // The next commit gives the panel its height at rest, and removes the translation.
    setSize({ ...size, index: next, room: 0, isDragging: false });
    if (next === movement.settledIndex) return;
    movement.settledIndex = next;
    settled.current?.(next);
  };

  /** Goes to a snap point, from where the sheet is. The move starts after the next commit. */
  const moveTo = (next: number) => {
    animation.stop();
    const frame = readFrame();
    if (frame === undefined || group.current === null) return;
    const from = frame.visible - group.current.translation.y;
    movement.phase = 'moving';
    movement.next = { from };
    movement.drag = undefined;
    setSize({
      index: toIndex(next),
      room: Math.max(from, 0),
      isDragging: false,
      isMeasured: true,
      page: size.page,
    });
  };

  const startMove = (from: number | 'closed') => {
    const frame = readFrame();
    const view = group.current;
    if (frame === undefined || view === null) return;
    const isContent = snapPoint === 'content';
    if (isContent) movement.contentHeight = frame.natural;
    const shown = isContent
      ? Math.min(frame.natural, frame.visible)
      : Math.min(frame.toHeight(snapPoint), frame.visible);
    const start = from === 'closed' ? frame.closed : frame.visible - from;
    view.setTranslation(0, start, 0);
    animation.run(
      view,
      () => {
        view.setTranslation(0, frame.visible - shown, 0);
        if (dim.current) dim.current.opacity = frame.toOpacity(shown);
      },
      () => settle(size.index),
      () => loadShownImages(footer.current),
    );
  };

  // After each commit: the layout of the panel may have changed, and its translation with it.
  useLayoutEffect(() => {
    const { next, phase } = movement;
    if (next !== undefined) {
      movement.next = undefined;
      startMove(next.from);
    } else if (phase === 'dragging' && movement.drag !== undefined) {
      place(movement.drag.visible);
    } else if (phase === 'rest') {
      group.current?.setTranslation(0, 0, 0);
      if (dim.current) dim.current.opacity = 1;
      loadShownImages(footer.current);
    }
  });

  useLayoutEffect(() => {
    const view = group.current;
    if (view === null) return;
    if (!isOpen) {
      // Also ends a drag: the sheet leaves from where the finger had it.
      movement.phase = 'closing';
      movement.next = undefined;
      movement.drag = undefined;
      animation.stop();
      const closed = windowHeight - view.getFrame().y;
      animation.run(
        view,
        () => {
          view.setTranslation(0, closed, 0);
          if (dim.current) dim.current.opacity = 0;
        },
        onExited,
      );
      return;
    }
    if (size.isMeasured) {
      // Opened again during its exit.
      moveTo(size.index);
      return;
    }
    // First render: the panel has the height of its content, and is not on the screen yet. The
    // `BottomSheetStack` gave its pages after that render: the first one may have its snap points.
    const first = readPageSnap(sheet.pages.get(), top, fromContent);
    const firstIndex = Math.max(
      0,
      Math.min(first.index, first.snapPoints.length - 1),
    );
    movement.settledIndex = firstIndex;
    movement.contentHeight = readFrame()?.natural ?? 0;
    movement.next = { from: 'closed' };
    view.setTranslation(0, windowHeight, 0);
    if (dim.current) dim.current.opacity = 0;
    setSize({ ...size, index: firstIndex, isMeasured: true });
    // Only when the sheet opens or closes: the other values are those of that render.
  }, [isOpen, onExited]);

  // A change of `index` on the same page. A change of page sets the index itself.
  const shownIndex = useRef({ page: top.key, index });
  useLayoutEffect(() => {
    const before = shownIndex.current;
    shownIndex.current = { page: top.key, index };
    if (before.page !== top.key || before.index === index) return;
    if (!isOpen || !size.isMeasured || toIndex(index) === size.index) return;
    movement.indexBeforeKeyboard = undefined;
    moveTo(index);
  }, [index, top.key]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const before = movement.indexBeforeKeyboard;
    movement.indexBeforeKeyboard = undefined;
    if (isExtended && size.index !== lastIndex) {
      movement.indexBeforeKeyboard = size.index;
      moveTo(lastIndex);
    } else if (!isExtended && before !== undefined) {
      moveTo(before);
    }
  }, [isExtended]);

  useLayoutEffect(() => {
    /** The snap point nearest to a height, or 'closed'. */
    const nearest = (shown: number, withClosed: boolean) => {
      const frame = readFrame();
      const distances = snapPoints.map((point) =>
        Math.abs((frame?.toHeight(point) ?? 0) - shown),
      );
      const shortest = Math.min(...distances);
      return withClosed && Math.abs(shown) < shortest
        ? 'closed'
        : distances.indexOf(shortest);
    };
    drag.current = {
      start: () => {
        if (!isOpen) return;
        animation.stop();
        const frame = readFrame();
        if (frame === undefined || group.current === null) return;
        if (height === undefined) movement.contentHeight = frame.natural;
        const from = frame.visible - group.current.translation.y;
        const heights = snapPoints.map((point) => frame.toHeight(point));
        movement.phase = 'dragging';
        movement.next = undefined;
        movement.indexBeforeKeyboard = undefined;
        movement.drag = {
          from,
          visible: from,
          // A drag that starts during an animation can start outside the snap points.
          lowest: canClose ? -Infinity : Math.min(...heights, from),
          highest: Math.max(...heights, from),
          room: frame.visible,
        };
        setSize({ ...size, room: frame.visible, isDragging: true });
      },
      move: (moved) => {
        const current = movement.drag;
        if (current === undefined) return;
        const { from, lowest, highest } = current;
        const wanted = from - moved;
        current.visible =
          wanted > highest
            ? highest + overdrag(wanted - highest)
            : wanted < lowest
              ? lowest - overdrag(lowest - wanted)
              : wanted;
        place(current.visible);
        // The content gets the height the finger gives it.
        const room = Math.min(current.visible, highest);
        if (room <= current.room) return;
        current.room = room;
        setSize({ ...size, room, isDragging: true });
      },
      end: (speed) => {
        const current = movement.drag;
        if (current === undefined) return;
        movement.drag = undefined;
        const target = nearest(
          current.visible - dragProjection * speed,
          canClose,
        );
        if (target === 'closed') close();
        else moveTo(target);
      },
      cancel: () => {
        const current = movement.drag;
        if (current === undefined) return;
        const target = nearest(current.visible, false);
        if (target !== 'closed') moveTo(target);
      },
    };
  });

  useLayoutEffect(() => {
    sheet.panel.current = {
      leave: () => {
        animation.stop();
        const frame = readFrame();
        if (frame !== undefined && group.current !== null) {
          movement.leftFrom = frame.visible - group.current.translation.y;
        }
        return movement.indexBeforeKeyboard ?? size.index;
      },
    };
  });
  useLayoutEffect(
    () => () => {
      sheet.panel.current = undefined;
    },
    [sheet.panel],
  );

  useLayoutEffect(() => animation.stop, [animation]);

  const [floatingViews, setFloatingViews] = useState(floating.get);
  useLayoutEffect(() => {
    setFloatingViews(floating.get());
    return floating.subscribe(() => setFloatingViews(floating.get()));
  }, [floating]);

  const {
    padding,
    paddingHorizontal,
    paddingVertical,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    gap,
    rowGap,
    columnGap,
    ...panelLayout
  } = layout;

  return (
    // Draws nothing, so a press beside the panel goes to the backdrop or to the app.
    <View
      ref={group}
      layout={{
        position: 'absolute',
        left: detached ? insets.left + detachedMargin : 0,
        right: detached ? insets.right + detachedMargin : 0,
        bottom: bottom - hidden,
        maxHeight: available + hidden,
      }}
    >
      {[...floatingViews].map(([id, view]) => (
        <Fragment key={id}>{view}</Fragment>
      ))}
      <View
        {...props}
        ref={panel}
        layout={{
          paddingLeft: detached ? 0 : insets.left,
          paddingRight: detached ? 0 : insets.right,
          ...panelLayout,
          overflow: 'hidden',
          height:
            height === undefined
              ? undefined
              : Math.min(height, available) + hidden,
          minHeight:
            height === undefined
              ? Math.min(size.room, available) + hidden
              : undefined,
          flexShrink: 1,
        }}
        style={{
          background: theme.surface,
          cornerRadius: radius.lg,
          cornerCurve: 'continuous',
          ...style,
        }}
      >
        {/* As tall as its children, or as the panel when the snap point sets the height. */}
        <View
          ref={content}
          layout={{
            padding,
            paddingHorizontal,
            paddingVertical,
            paddingTop,
            paddingRight,
            paddingBottom,
            paddingLeft,
            gap,
            rowGap,
            columnGap,
            flex: height === undefined ? undefined : 1,
            flexShrink: 1,
            minHeight: 0,
          }}
        >
          {children}
        </View>
        <View
          ref={footer}
          layout={{ height: detached ? 0 : insets.bottom + hidden }}
        />
      </View>
    </View>
  );
}

/**
 * The bar, and the area around it that takes the drag. A drag down closes the sheet or takes it to
 * a lower snap point, a drag up to a higher one. Write it first in `BottomSheetContent`.
 */
export function BottomSheetHandle({
  children,
  ...props
}: BottomSheetHandleProps) {
  const theme = useTheme();
  const { drag } = useSheet('BottomSheetHandle');

  // The recognizer is created in the same effect that disposes it, as in `Pressable`.
  const [recognizers, setRecognizers] = useState<PanGestureRecognizer[]>([]);
  useLayoutEffect(() => {
    const pan = createDragRecognizer(drag);
    setRecognizers([pan]);
    return () => pan.dispose();
  }, [drag]);

  return (
    <View {...props} gestureRecognizers={recognizers}>
      <View
        layout={{
          height: handleHeight,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          layout={{ width: barWidth, height: barHeight }}
          style={{
            background: theme.border,
            cornerRadius: radius.full(barHeight),
          }}
        />
      </View>
      {children}
    </View>
  );
}

/** The layout of the current page: it fills the height the sheet gives it. */
const pageLayout = { flexGrow: 1, flexShrink: 1, minHeight: 0 } as const;

/**
 * Pages in the same sheet, as a stack. `push` goes to another page, `pop` back: the content fades
 * from one page to the other, and the height of the sheet moves to the one of the new page. Write
 * it in `BottomSheetContent`, after the `BottomSheetHandle`: what is outside the stack stays in
 * place.
 *
 * The pages under the current one stay mounted, hidden, and keep their state. A page that is
 * popped is unmounted. When the sheet closes, it opens again on `initialPage`.
 */
export function BottomSheetStack({
  initialPage,
  children,
}: BottomSheetStackProps) {
  const sheet = useSheet('BottomSheetStack');
  const { state, endFade } = useStack('BottomSheetStack');

  const elements = new Map<string, ReactElement<BottomSheetPageProps>>();
  Children.forEach(children, (child) => {
    if (
      isValidElement<BottomSheetPageProps>(child) &&
      child.type === BottomSheetPage
    ) {
      elements.set(child.props.name, child);
    }
  });
  const pageProps = [...elements.values()].map((element) => element.props);
  // `BottomSheetContent` reads the snap points of the pages.
  useLayoutEffect(() => {
    sheet.pages.set(initialPage, pageProps);
  });
  useLayoutEffect(() => () => sheet.pages.set(undefined, []), [sheet.pages]);

  const views = useRef(new Map<number, ViewRef>());
  useLayoutEffect(() => {
    sheet.pageViews.current = {
      heightOf: (key) => views.current.get(key)?.getFrame().height,
    };
    return () => {
      sheet.pageViews.current = undefined;
    };
  }, [sheet.pageViews]);

  const top = state.entries.at(-1)!;
  const { leaving, change } = state;
  const [fade] = useState(createAnimation);
  useLayoutEffect(() => {
    if (leaving === undefined) return;
    // A fade that is running ends at once: the next one starts from the page it was going to.
    fade.stop();
    const entering = views.current.get(top.key);
    const left = views.current.get(leaving.entry.key);
    if (entering === undefined) return;
    entering.opacity = 0;
    if (left !== undefined) left.opacity = 1;
    fade.run(
      entering,
      () => {
        entering.opacity = 1;
        if (left !== undefined) left.opacity = 0;
      },
      () => endFade(change),
    );
  }, [change]);
  useLayoutEffect(() => fade.stop, [fade]);

  const isPopped =
    leaving !== undefined &&
    !state.entries.some((entry) => entry.key === leaving.entry.key);
  const mounted = isPopped ? [...state.entries, leaving.entry] : state.entries;

  return (
    // As tall as the current page. The page that fades out is above it, with the height it had.
    <View layout={pageLayout}>
      {mounted.map((entry) => {
        const name = entry.name ?? initialPage;
        const page = elements.get(name);
        if (page === undefined) {
          throw new Error(
            `BottomSheetStack: there is no BottomSheetPage named '${name}'.`,
          );
        }
        const isLeaving = entry.key === leaving?.entry.key;
        const isShown = isLeaving || entry.key === top.key;
        return (
          <Activity key={entry.key} mode={isShown ? 'visible' : 'hidden'}>
            <View
              ref={(view) => {
                if (view === null) views.current.delete(entry.key);
                else views.current.set(entry.key, view);
              }}
              layout={
                isLeaving
                  ? {
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: leaving.height,
                    }
                  : pageLayout
              }
            >
              {page}
            </View>
          </Activity>
        );
      })}
    </View>
  );
}

/**
 * One page of a `BottomSheetStack`. Its children are in a column, with no padding. Long content
 * goes in a `ScrollView`: a page taller than the screen stops at the maximum height of the sheet.
 */
export function BottomSheetPage({
  name: _name,
  snapPoints: _snapPoints,
  index: _index,
  onIndexChange: _onIndexChange,
  layout,
  ...props
}: BottomSheetPageProps) {
  return <View {...props} layout={{ ...pageLayout, ...layout }} />;
}

/**
 * The stack of the sheet around the component: the current page, and a way to go to another one.
 * For any component inside the `BottomSheet`, in a page or not: the children of
 * `BottomSheetFloating` too.
 */
export function useBottomSheetStack(): BottomSheetStackValue {
  return useStack('useBottomSheetStack').value;
}

/**
 * The pan of the handle. It begins only when the finger moves more up or down than sideways.
 *
 * The speed is computed here, from the last `speedWindow` milliseconds. The one of the recognizer
 * is measured in the view that takes the touch on Android, and this view follows the finger. A
 * finger that stops before it lifts has no speed left.
 */
function createDragRecognizer(
  drag: RefObject<SheetDrag | undefined>,
): PanGestureRecognizer {
  const pan = new PanGestureRecognizer();
  pan.maximumNumberOfTouches = 1;
  pan.gestureRecognizerShouldBegin = isVertical;

  let start: number | undefined;
  let samples: { y: number; time: number }[] = [];

  const readSpeed = (recognizer: PanGestureRecognizer, view: ViewSpec) => {
    const now = Date.now();
    const recent = samples.filter(({ time }) => now - time <= speedWindow);
    const [first] = recent;
    const last = recent.at(-1);
    if (first === undefined || last === undefined) return 0;
    // A very short swipe: the view has not moved yet, so the recognizer is right.
    if (first === last) return recognizer.velocity(view).y;
    return ((last.y - first.y) / Math.max(now - first.time, 1)) * 1000;
  };

  pan.onPan = (recognizer, view) => {
    const { state } = recognizer;
    const { y } = recognizer.translation(view);
    if (state === GestureRecognizerState.Began) {
      start = y;
      samples = [{ y, time: Date.now() }];
      drag.current?.start();
    } else if (start === undefined) {
      return;
    } else if (state === GestureRecognizerState.Changed) {
      const time = Date.now();
      samples = samples.filter((sample) => time - sample.time <= speedWindow);
      samples.push({ y, time });
      drag.current?.move(y - start);
    } else {
      start = undefined;
      if (state === GestureRecognizerState.Ended) {
        drag.current?.end(readSpeed(recognizer, view));
      } else {
        drag.current?.cancel();
      }
    }
  };
  return pan;
}

/** Whether the finger moved more up or down than sideways. */
function isVertical(recognizer: PanGestureRecognizer, view: ViewSpec) {
  const moved = recognizer.translation(view);
  const { x, y } =
    moved.x !== 0 || moved.y !== 0 ? moved : recognizer.velocity(view);
  return Math.abs(y) > Math.abs(x);
}

/** How far the sheet goes when the finger is `distance` points past its last snap point. */
function overdrag(distance: number) {
  return Math.sqrt(1 + distance) * overdragFactor;
}

/** The height of a snap point that is not `'content'`. */
function toPoints(snapPoint: number | string, windowHeight: number) {
  if (typeof snapPoint === 'number') return snapPoint;
  const percentage = Number(snapPoint.slice(0, -1));
  if (!snapPoint.endsWith('%') || Number.isNaN(percentage)) {
    throw new Error(
      `BottomSheetContent: the snap point '${snapPoint}' is not a number, a percentage or 'content'.`,
    );
  }
  return (percentage / 100) * windowHeight;
}

/** The snap points and the index of a page, without what is not compared. */
interface PageSnapPoints {
  snapPoints?: readonly (number | string)[];
  index?: number;
}

interface StackPagesSnapshot {
  initialPage?: string;
  pages: ReadonlyMap<string, PageSnapPoints>;
}

/** The pages of the `BottomSheetStack`, for the parts outside it. */
interface StackPages {
  get: () => StackPagesSnapshot;
  /** Tells the subscribers when the names, the snap points or an index changed. */
  set: (
    initialPage: string | undefined,
    pages: readonly BottomSheetPageProps[],
  ) => void;
  /** The `onIndexChange` of the last render of a page. */
  onIndexChange: (name: string) => ((index: number) => void) | undefined;
  subscribe: (onChange: () => void) => () => void;
}

function createStackPages(): StackPages {
  let snapshot: StackPagesSnapshot = { pages: new Map() };
  let callbacks = new Map<string, (index: number) => void>();
  const listeners = new Set<() => void>();
  return {
    get: () => snapshot,
    set: (initialPage, pages) => {
      callbacks = new Map();
      const next = new Map<string, PageSnapPoints>();
      for (const { name, snapPoints, index, onIndexChange } of pages) {
        next.set(name, { snapPoints, index });
        if (onIndexChange !== undefined) callbacks.set(name, onIndexChange);
      }
      if (
        initialPage === snapshot.initialPage &&
        isSamePages(next, snapshot.pages)
      ) {
        return;
      }
      snapshot = { initialPage, pages: next };
      for (const listener of listeners) listener();
    },
    onIndexChange: (name) => callbacks.get(name),
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
}

function isSamePages(
  pages: ReadonlyMap<string, PageSnapPoints>,
  others: ReadonlyMap<string, PageSnapPoints>,
) {
  if (pages.size !== others.size) return false;
  for (const [name, page] of pages) {
    const other = others.get(name);
    if (other === undefined || other.index !== page.index) return false;
    const [points = [], otherPoints = []] = [page.snapPoints, other.snapPoints];
    if ((page.snapPoints === undefined) !== (other.snapPoints === undefined)) {
      return false;
    }
    if (
      points.length !== otherPoints.length ||
      points.some((point, at) => point !== otherPoints[at])
    ) {
      return false;
    }
  }
  return true;
}

/**
 * The snap points of the page shown, and the snap point it opens at. Those of the page, with its
 * `name`, when it has `snapPoints`. Otherwise those of `BottomSheetContent`.
 */
function readPageSnap(
  pages: StackPagesSnapshot,
  entry: PageEntry,
  content: { snapPoints: readonly (number | string)[]; index: number },
): {
  name?: string;
  snapPoints: readonly (number | string)[];
  index: number;
} {
  const name = entry.name ?? pages.initialPage;
  const page = name === undefined ? undefined : pages.pages.get(name);
  if (page?.snapPoints === undefined) return content;
  return { name, snapPoints: page.snapPoints, index: page.index ?? 0 };
}

/** The height of the layer, which covers the whole window. It changes when the device rotates. */
function useWindowHeight() {
  const controller = useRootContext();
  const store = useMemo(
    () => ({
      get: () => controller.view.getFrame().height,
      subscribe: (onChange: () => void) =>
        controller.addOnSizeChangedListener(onChange).remove,
    }),
    [controller],
  );
  return useSyncExternalStore(store.subscribe, store.get);
}

/** The views of the `BottomSheetFloating`s, by id, in the order they were mounted. */
interface FloatingViews {
  get: () => ReadonlyMap<string, ReactNode>;
  set: (id: string, view: ReactNode) => void;
  remove: (id: string) => void;
  subscribe: (onChange: () => void) => () => void;
}

function createFloatingViews(): FloatingViews {
  let views: ReadonlyMap<string, ReactNode> = new Map();
  const listeners = new Set<() => void>();
  const update = (change: (next: Map<string, ReactNode>) => void) => {
    const next = new Map(views);
    change(next);
    views = next;
    for (const listener of listeners) listener();
  };
  return {
    get: () => views,
    set: (id, view) => update((next) => next.set(id, view)),
    remove: (id) => update((next) => next.delete(id)),
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
}

/**
 * Makes Android load the images that the move of the sheet has brought on the screen.
 *
 * NitroUI loads a bundled or remote image once its view is on the screen. On Android, it looks
 * for that when the window has a layout or a scroll, not when a translation changes: an image
 * that came with the sheet would stay empty. To hide `view` and show it again, before the next
 * frame, asks for a layout of the window. `view` has no content, so nothing in it loses the focus.
 */
function loadShownImages(view: ViewRef | null) {
  if (Platform.OS !== 'android') return;
  view?.setHidden(true);
  view?.setHidden(false);
}

/** Runs one animation at a time, in `motion.sheet` seconds. */
interface SheetAnimation {
  /** `onMove` is called every `imageCheckInterval` while the view moves. */
  run: (
    view: ViewSpec,
    changes: () => void,
    onEnd: () => void,
    onMove?: () => void,
  ) => void;
  /** Stops the animation that is running: the views stay where they are, with no `onEnd`. */
  stop: () => void;
}

function createAnimation(): SheetAnimation {
  let running: { animator: Animator; end: number; moves?: number } | undefined;
  const stop = () => {
    if (running === undefined) return;
    clearTimeout(running.end);
    clearInterval(running.moves);
    running.animator.stopAnimation(true);
    running = undefined;
  };
  return {
    stop,
    run: (view, changes, onEnd, onMove) => {
      stop();
      // An ease-out starts fast, as the finger that let go. A spring starts from rest, and on
      // Android it ends later than its duration.
      const animator = view.animate(
        motion.sheet,
        AnimationCurve.EaseOut,
        changes,
      );
      animator.startAnimation();
      const end = setTimeout(() => {
        stop();
        onEnd();
      }, motion.sheet * 1000);
      const moves = onMove && setInterval(onMove, imageCheckInterval);
      running = { animator, end, moves };
    },
  };
}
