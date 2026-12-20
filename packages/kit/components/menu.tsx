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
  ScrollView,
  ScrollViewContent,
  useRootContext,
  View,
  type Animator,
  type EdgeInsets,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer';
import {
  Backdrop,
  Layer,
  useLayer,
  useLayerExit,
  type LayerRef,
} from 'nitro-ui-layer';
import {
  motion,
  opacity,
  radius,
  sizes,
  spacing,
  useTheme,
} from '@kit/theme/theme';
import type { DistributiveOmit, IconSource } from '@kit/theme/types';
import { Divider } from '@kit/components/divider';
import { Icon } from '@kit/components/icon';
import { Pressable } from '@kit/components/pressable';
import { Text, type TextProps } from '@kit/components/text';

export interface MenuProps {
  /** One `MenuTrigger` and one `MenuContent`. */
  children: ReactNode;
}

/** The menu opens next to this view, which is as large as what it shows. */
export interface MenuTriggerProps extends Omit<ViewProps, 'children'> {
  /** Renders the element that opens the menu. Call `open` from its press. */
  children: (open: () => void) => ReactNode;
}

/** The props of the panel. `layout.width` changes its width. The menu sets its position. */
export type MenuContentProps = ViewProps;

export interface MenuItemProps {
  /** `MenuItemText` and `MenuItemIcon`, in any order. */
  children: ReactNode;
  /** Called once the menu has left the screen, so it can open a dialog or leave the screen. */
  onPress: () => void;
  /** Text and icon in the `destructive` color. Default: false. */
  destructive?: boolean;
  /** Dimmed, and takes no press. Default: false. */
  disabled?: boolean;
  /** Merged into the row layout. */
  layout?: ViewProps['layout'];
}

export type MenuItemTextProps = DistributiveOmit<
  TextProps,
  'variant' | 'color'
>;

export interface MenuItemIconProps {
  source: IconSource;
}

/** Where the trigger is when the menu opens, in points from the top left corner of the window. */
interface Anchor {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Height the keyboard covers above the bottom safe area. */
  keyboardInset: number;
}

/** What `Menu` gives to its parts. The refs never change, so the parts do not render again. */
interface MenuState {
  layer: RefObject<LayerRef | null>;
  anchor: RefObject<Anchor | undefined>;
  /** The `onPress` of the pressed item. It waits for the menu to leave the screen. */
  chosen: RefObject<(() => void) | undefined>;
}

const MenuContext = createContext<MenuState | undefined>(undefined);

function useMenu(part: string): MenuState {
  const menu = use(MenuContext);
  if (menu === undefined) throw new Error(`${part} must be inside a Menu.`);
  return menu;
}

/** Whether the `MenuItem` around a part is destructive. */
const MenuItemContext = createContext(false);

/** Default width of the panel. */
const menuWidth = sizes.hitTarget * 5; // 220
/** Space between the trigger and the panel. */
const anchorGap = spacing.xs;
/** Smallest space between the panel and the edges of the safe area. */
const screenMargin = spacing.sm;

/**
 * A list of actions that opens next to the element that opens it: `MenuTrigger` renders that
 * element, and `MenuContent` holds the `MenuItem`s.
 *
 * The menu opens above the whole app. A press beside it closes it and does nothing else, and so
 * does the back action.
 */
export function Menu({ children }: MenuProps) {
  const layer = useRef<LayerRef>(null);
  const anchor = useRef<Anchor>(undefined);
  const chosen = useRef<() => void>(undefined);
  const [menu] = useState<MenuState>(() => ({ layer, anchor, chosen }));
  return <MenuContext value={menu}>{children}</MenuContext>;
}

/** The view around the element that opens the menu. The menu is placed next to it. */
export function MenuTrigger({ children, ...props }: MenuTriggerProps) {
  const { layer, anchor, chosen } = useMenu('MenuTrigger');
  const controller = useRootContext();
  const view = useRef<ViewRef>(null);
  const open = () => {
    // A menu that closes after a choice finishes first, so the `onPress` of the item is called.
    if (view.current === null || chosen.current !== undefined) return;
    const { x, y, width, height } = view.current.getFrameInWindow();
    const { keyboardInset } = controller;
    anchor.current = { x, y, width, height, keyboardInset };
    layer.current?.open();
  };
  return (
    <View {...props} ref={view}>
      {children(open)}
    </View>
  );
}

/**
 * The panel of the menu, in a layer above the app. It opens under the trigger, or above it when
 * there is more room there, and stays in the safe area. It scrolls when it is taller than the
 * room. Its children are mounted only while it is open.
 */
export function MenuContent(props: MenuContentProps) {
  const { layer, chosen } = useMenu('MenuContent');
  const runChosen = () => {
    const onPress = chosen.current;
    chosen.current = undefined;
    // `onDismiss` is called during a React commit. The app's code runs after it.
    if (onPress !== undefined) queueMicrotask(onPress);
  };
  return (
    <Layer ref={layer} onDismiss={runChosen}>
      <Backdrop transparent />
      <MenuPanel {...props} />
    </Layer>
  );
}

function MenuPanel({ children, layout, style, ...props }: MenuContentProps) {
  const theme = useTheme();
  const { anchor } = useMenu('MenuContent');
  // Inside the layer: the controller of the layer, which covers the whole window.
  const controller = useRootContext();
  const { close } = useLayer();
  const { isOpen, onExited } = useLayerExit();
  const panel = useRef<ViewRef>(null);
  const fade = useRef<Animator>(undefined);
  const [placement, setPlacement] = useState<Placement>();

  // The trigger moves when the window changes size, on a rotation for example.
  useLayoutEffect(() => {
    const { width, height } = controller.view.getFrame();
    const subscription = controller.addOnSizeChangedListener((size) => {
      if (size.width !== width || size.height !== height) close();
    });
    return subscription.remove;
  }, [controller, close]);

  useLayoutEffect(() => {
    const view = panel.current;
    if (view === null) return;
    if (placement === undefined) {
      // First render: the panel has its natural size, and is not on screen yet. It is placed
      // from that size, then this effect runs again and shows it.
      view.opacity = 0;
      view.setScale(motion.pressScale, motion.pressScale, motion.pressScale);
      if (anchor.current === undefined) return;
      const window = controller.view;
      setPlacement(
        placeMenu({
          anchor: anchor.current,
          panel: view.getFrame(),
          window: window.getFrame(),
          insets: window.safeAreaInsets,
          keyboardInset: Math.max(
            anchor.current.keyboardInset,
            controller.keyboardInset,
          ),
        }),
      );
      return;
    }
    // An animation still running stops where it is, and the next one starts from there.
    fade.current?.stopAnimation(true);
    const scale = isOpen ? 1 : motion.pressScale;
    fade.current = view.animate(motion.press, AnimationCurve.EaseOut, () => {
      view.opacity = isOpen ? 1 : 0;
      view.setScale(scale, scale, scale);
    });
    fade.current.startAnimation();
    const end = setTimeout(() => {
      fade.current = undefined;
      if (!isOpen) onExited();
    }, motion.press * 1000);
    return () => clearTimeout(end);
  }, [placement, isOpen, onExited, anchor, controller]);

  return (
    <View
      {...props}
      ref={panel}
      layout={{
        width: menuWidth,
        borderWidth: sizes.hairline,
        overflow: 'hidden',
        ...layout,
        position: 'absolute',
        ...placement,
      }}
      style={{
        background: theme.surface,
        borderColor: theme.border,
        cornerRadius: radius.sm,
        cornerCurve: 'continuous',
        ...style,
      }}
    >
      {/* As high as its content, until the panel reaches its `maxHeight`: then it scrolls. */}
      <ScrollView
        layout={{ flex: undefined, flexShrink: 1 }}
        contentInsetAdjustmentBehavior="never"
      >
        <ScrollViewContent layout={{ padding: spacing.xs }}>
          {children}
        </ScrollViewContent>
      </ScrollView>
    </View>
  );
}

/** Position of the panel in the layer. `bottom` when it opens above the trigger. */
interface Placement {
  left: number;
  top?: number;
  bottom?: number;
  maxWidth: number;
  maxHeight: number;
}

/**
 * Under the trigger, or above it when the panel does not fit under and has more room above.
 * Aligned with the start of the trigger, or with its end when the panel would leave the screen.
 */
function placeMenu({
  anchor,
  panel,
  window,
  insets,
  keyboardInset,
}: {
  anchor: Anchor;
  panel: { width: number; height: number };
  window: { width: number; height: number };
  insets: EdgeInsets;
  keyboardInset: number;
}): Placement {
  const left = insets.left + screenMargin;
  const right = window.width - insets.right - screenMargin;
  const top = insets.top + screenMargin;
  const bottom = window.height - insets.bottom - keyboardInset - screenMargin;

  const maxWidth = right - left;
  const width = Math.min(panel.width, maxWidth);
  const start = anchor.x;
  const end = anchor.x + anchor.width - width;
  const x = start + width <= right ? start : end;

  // The trigger can be partly out of the safe area, in a scrolled screen.
  const under = Math.max(top, anchor.y + anchor.height + anchorGap);
  const above = Math.min(bottom, anchor.y - anchorGap);
  const roomUnder = bottom - under;
  const roomAbove = above - top;
  const opensUnder = panel.height <= roomUnder || roomUnder >= roomAbove;

  return {
    left: Math.max(left, Math.min(x, right - width)),
    ...(opensUnder ? { top: under } : { bottom: window.height - above }),
    maxWidth,
    maxHeight: opensUnder ? roomUnder : roomAbove,
  };
}

/**
 * One action. Pressed, its background is `muted`. The press closes the menu, then `onPress` is
 * called once the menu has left the screen.
 */
export function MenuItem({
  children,
  onPress,
  destructive = false,
  disabled = false,
  layout,
}: MenuItemProps) {
  const theme = useTheme();
  const { chosen } = useMenu('MenuItem');
  const { isOpen, close } = useLayer();
  const [pressed, setPressed] = useState(false);
  const choose = () => {
    // The menu is already closing, after a press beside it or on another item.
    if (!isOpen) return;
    chosen.current = onPress;
    close();
  };
  return (
    <MenuItemContext value={destructive}>
      <Pressable
        onPress={choose}
        onPressedChange={setPressed}
        pressScale={1}
        disabled={disabled}
        layout={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          minHeight: sizes.hitTarget,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          ...layout,
        }}
        style={{
          background: pressed ? theme.muted : undefined,
          // The corners of the panel, less its padding, so the two curves are parallel.
          cornerRadius: radius.sm - spacing.xs,
          cornerCurve: 'continuous',
          opacity: disabled ? opacity.disabled : 1,
        }}
      >
        {children}
      </Pressable>
    </MenuItemContext>
  );
}

/** Label of a MenuItem: `body` text that fills the row. */
export function MenuItemText({ layout, ...props }: MenuItemTextProps) {
  const destructive = use(MenuItemContext);
  return (
    <Text
      {...props}
      color={destructive ? 'destructive' : 'primary'}
      layout={{ flex: 1, ...layout }}
    />
  );
}

/** Icon of a MenuItem, before or after its text, in the color of the text. */
export function MenuItemIcon({ source }: MenuItemIconProps) {
  const theme = useTheme();
  const destructive = use(MenuItemContext);
  return (
    <Icon
      source={source}
      size={sizes.icon - spacing.xs}
      color={destructive ? theme.destructive : theme.text}
    />
  );
}

/** Line between two groups of items. */
export function MenuSeparator() {
  return <Divider layout={{ marginVertical: spacing.xs }} />;
}
