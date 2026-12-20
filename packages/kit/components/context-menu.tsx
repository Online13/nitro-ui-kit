import {
  createContext,
  use,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  AnimationCurve,
  View,
  type Animator,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer';
import { Backdrop, useLayerExit } from 'nitro-ui-layer';
import { motion, radius, sizes, useTheme } from '@kit/theme/theme';
import {
  Menu,
  menuGap,
  MenuLayer,
  MenuPanel,
  MenuTrigger,
  placeMenu,
  useMenu,
  type MenuContentProps,
  type MenuFrame,
  type MenuRoom,
  type MenuTriggerProps,
} from '@kit/components/menu';

export interface ContextMenuProps {
  /** One `ContextMenuTrigger` and one `ContextMenuContent`. */
  children: ReactNode;
}

/**
 * The menu opens next to this view, which is as large as what it shows. `style.background` and
 * `style.cornerRadius` are also those of the preview.
 */
export interface ContextMenuTriggerProps extends Omit<
  MenuTriggerProps,
  'children'
> {
  /** Renders the element that opens the menu. Call `open` from its long press. */
  children: (open: () => void) => ReactNode;
  /**
   * `true`: a copy of the element is lifted above the backdrop. It is a second instance, without
   * the state the element holds inside. A node is shown in its place instead. `false`: nothing is
   * lifted. Default: true.
   */
  preview?: boolean | ReactNode;
  /** Called when the menu opens. The place for a haptic feedback. */
  onOpen?: () => void;
}

/** The props of the panel, those of `MenuContent`. */
export type ContextMenuContentProps = MenuContentProps;

/** The latest props of the trigger. The content reads them when the menu opens. */
type TriggerSource = Pick<
  ContextMenuTriggerProps,
  'children' | 'layout' | 'style' | 'preview' | 'onOpen'
>;

const ContextMenuContext = createContext<
  RefObject<TriggerSource | undefined> | undefined
>(undefined);

function useTriggerSource(part: string) {
  const source = use(ContextMenuContext);
  if (source === undefined) {
    throw new Error(`${part} must be inside a ContextMenu.`);
  }
  return source;
}

/**
 * Added to a measured size. A measure is rounded to the pixels of the screen: a text in a box that
 * is a part of a pixel too small would wrap, or lose its last line.
 */
const roundingRoom = sizes.hairline / 2;

/**
 * A `Menu` that opens with a long press on an element, above the dimmed screen: `ContextMenuTrigger`
 * renders that element, and `ContextMenuContent` holds the items, those of `Menu`.
 *
 * The element is lifted above the screen while the menu is open. A press beside the menu closes it
 * and does nothing else, and so does the back action.
 */
export function ContextMenu({ children }: ContextMenuProps) {
  const source = useRef<TriggerSource>(undefined);
  return (
    <ContextMenuContext value={source}>
      <Menu>{children}</Menu>
    </ContextMenuContext>
  );
}

/** The view around the element that opens the menu. The menu is placed next to it. */
export function ContextMenuTrigger({
  preview = true,
  onOpen,
  children,
  ...props
}: ContextMenuTriggerProps) {
  const source = useTriggerSource('ContextMenuTrigger');
  const { layout, style } = props;
  useLayoutEffect(() => {
    source.current = { children, layout, style, preview, onOpen };
  });
  return <MenuTrigger {...props}>{children}</MenuTrigger>;
}

/**
 * The panel of the menu, and the preview of the element, in a layer above the app. The panel is the
 * one of `MenuContent`. When there is no room for it beside the element, the preview moves to make
 * some. Its children are mounted only while it is open.
 */
export function ContextMenuContent(props: ContextMenuContentProps) {
  const source = useTriggerSource('ContextMenuContent');
  const reportOpen = () => {
    const onOpen = source.current?.onOpen;
    // This runs during a React commit. The app's code runs after it.
    if (onOpen !== undefined) queueMicrotask(onOpen);
  };
  return (
    <MenuLayer onOpen={reportOpen}>
      <Backdrop />
      <PreviewAndPanel {...props} />
    </MenuLayer>
  );
}

function PreviewAndPanel(props: ContextMenuContentProps) {
  // The preview shows the element as it was when the menu opened.
  const source = useTriggerSource('ContextMenuContent');
  const [element] = useState(() => source.current);
  const preview = useRef<ViewRef>(null);
  const [frame, setFrame] = useState<MenuFrame>();

  const isCopy = element?.preview === true;
  const place: typeof placeMenu = (trigger, panel, room) => {
    if (preview.current === null) return placeMenu(trigger, panel, room);
    const { width, height } = isCopy ? trigger : preview.current.getFrame();
    const size = {
      width: width + roundingRoom,
      height: height + roundingRoom,
    };
    const placed = placePreview(trigger, size, isCopy, panel, room);
    setFrame(placed);
    return placeMenu(placed, panel, room);
  };

  return (
    <>
      {/* Before the panel: the panel is placed from the size of the preview. */}
      {element !== undefined &&
        (isCopy ? (
          <ElementCopy ref={preview} element={element} frame={frame} />
        ) : (
          element.preview !== false &&
          element.preview !== null && (
            <CustomPreview ref={preview} frame={frame}>
              {element.preview}
            </CustomPreview>
          )
        ))}
      <MenuPanel {...props} place={place} />
    </>
  );
}

/**
 * Where the preview goes. It stays on its element when the panel has room under or above it. If
 * not, it moves up until the panel fits under it. When the two are taller than the room, the end of
 * the preview is cut, down to half of the room, and the panel scrolls in what is left.
 */
function placePreview(
  trigger: MenuFrame,
  size: { width: number; height: number },
  isCopy: boolean,
  panel: { height: number },
  { top, right, bottom, left }: MenuRoom,
): MenuFrame {
  const panelRoom = menuGap + panel.height;
  const room = bottom - top;
  const height = Math.min(size.height, Math.max(room - panelRoom, room / 2));

  // A copy covers its element. Another preview has the same middle.
  const x = isCopy ? trigger.x : trigger.x + (trigger.width - size.width) / 2;
  const y = isCopy ? trigger.y : trigger.y + (trigger.height - height) / 2;
  const inRoom = Math.max(top, Math.min(y, bottom - height));
  const fits =
    inRoom + height + panelRoom <= bottom || inRoom - panelRoom >= top;

  return {
    // A row as wide as the window is wider than the room, and stays where it is.
    x:
      size.width <= right - left
        ? Math.max(left, Math.min(x, right - size.width))
        : x,
    // Rounded down: the panel must not miss a part of a point and scroll for it.
    y: fits ? inRoom : Math.max(top, Math.floor(bottom - panelRoom - height)),
    width: size.width,
    height,
  };
}

/** Places a view on its frame. Until it has one, the view has its natural size. */
function frameLayout(frame: MenuFrame | undefined): ViewProps['layout'] {
  return {
    position: 'absolute',
    flexDirection: 'column',
    maxWidth: '100%',
    overflow: 'hidden',
    left: frame?.x,
    top: frame?.y,
    width: frame?.width,
    height: frame?.height,
  };
}

/** The layout of a trigger, less what places it in its parent: the copy has its own place. */
const unplaced: ViewProps['layout'] = {
  position: 'relative',
  top: undefined,
  right: undefined,
  bottom: undefined,
  left: undefined,
  margin: undefined,
  marginHorizontal: undefined,
  marginVertical: undefined,
  marginTop: undefined,
  marginRight: undefined,
  marginBottom: undefined,
  marginLeft: undefined,
  alignSelf: undefined,
  flex: undefined,
  flexGrow: undefined,
  // The end of a preview that is too tall is cut. Its content does not shrink.
  flexShrink: 0,
  minWidth: undefined,
  maxWidth: undefined,
  minHeight: undefined,
  maxHeight: undefined,
};

/**
 * The copy of the element. It starts on the element, with the size of a pressed one, and goes back
 * there when the menu closes. The element is transparent meanwhile, so it does not show through,
 * and keeps its place in the list.
 */
function ElementCopy({
  ref,
  element,
  frame,
}: {
  ref: RefObject<ViewRef | null>;
  element: TriggerSource;
  frame: MenuFrame | undefined;
}) {
  const theme = useTheme();
  const { trigger, anchor } = useMenu('ContextMenuContent');

  useLayoutEffect(() => {
    const view = trigger.current;
    if (view === null) return;
    const opacity = view.opacity;
    view.opacity = 0;
    return () => {
      view.opacity = opacity;
    };
  }, [trigger]);

  usePreviewMotion(ref, frame, (view, isOpen, placed) => {
    // The list can have scrolled since the menu opened.
    const { x, y } = trigger.current?.getFrameInWindow() ?? placed;
    return {
      from: () => {
        view.opacity = 1;
        view.setTranslation(x - placed.x, y - placed.y, 0);
        view.setScale(motion.pressScale, motion.pressScale, motion.pressScale);
      },
      to: () => {
        view.setScale(1, 1, 1);
        if (isOpen) view.setTranslation(0, 0, 0);
        else view.setTranslation(x - placed.x, y - placed.y, 0);
      },
    };
  });

  const { children, layout, style } = element;
  return (
    <View
      ref={ref}
      // A press on the preview goes to the backdrop.
      isUserInteractionEnabled={false}
      layout={frameLayout(frame)}
      style={{
        // Most rows draw no background: the list draws it.
        background: style?.background ?? theme.background,
        cornerRadius: style?.cornerRadius ?? radius.md,
        cornerCurve: style?.cornerCurve ?? 'continuous',
        maskedCorners: style?.maskedCorners,
      }}
    >
      <View
        layout={{
          ...layout,
          ...unplaced,
          width: (anchor.current?.width ?? 0) + roundingRoom,
          height: (anchor.current?.height ?? 0) + roundingRoom,
        }}
        style={style}
      >
        {children(doNothing)}
      </View>
    </View>
  );
}

/** The `open` of the copy. */
function doNothing() {}

/** A preview given by the app. It fades and scales in and out, as the panel. */
function CustomPreview({
  ref,
  frame,
  children,
}: {
  ref: RefObject<ViewRef | null>;
  frame: MenuFrame | undefined;
  children: ReactNode;
}) {
  usePreviewMotion(ref, frame, (view, isOpen) => {
    const show = (shown: boolean) => {
      const scale = shown ? 1 : motion.pressScale;
      view.opacity = shown ? 1 : 0;
      view.setScale(scale, scale, scale);
    };
    return { from: () => show(false), to: () => show(isOpen) };
  });
  return (
    <View
      ref={ref}
      isUserInteractionEnabled={false}
      layout={frameLayout(frame)}
    >
      <View layout={{ flexShrink: 0 }}>{children}</View>
    </View>
  );
}

/**
 * Plays the entrance of a preview once it has its frame, and its exit when the menu closes. `steps`
 * gives the look it starts from, and the one it goes to.
 */
function usePreviewMotion(
  ref: RefObject<ViewRef | null>,
  frame: MenuFrame | undefined,
  steps: (
    view: ViewRef,
    isOpen: boolean,
    frame: MenuFrame,
  ) => { from: () => void; to: () => void },
) {
  const { isOpen, onExited } = useLayerExit();
  const animation = useRef<Animator>(undefined);
  const isShown = useRef(false);
  // Read when an animation starts: a new function does not start one.
  const latestSteps = useRef(steps);
  useLayoutEffect(() => {
    latestSteps.current = steps;
  });

  useLayoutEffect(() => {
    const view = ref.current;
    if (view === null) return;
    if (frame === undefined) {
      // First render: the preview is measured, and is not on screen yet.
      view.opacity = 0;
      return;
    }
    // An animation still running stops where it is, and the next one starts from there.
    animation.current?.stopAnimation(true);
    const { from, to } = latestSteps.current(view, isOpen, frame);
    if (!isShown.current) from();
    isShown.current = true;
    animation.current = view.animate(motion.press, AnimationCurve.EaseOut, to);
    animation.current.startAnimation();
    const end = setTimeout(() => {
      animation.current = undefined;
      if (!isOpen) onExited();
    }, motion.press * 1000);
    return () => clearTimeout(end);
  }, [ref, frame, isOpen, onExited]);
}
