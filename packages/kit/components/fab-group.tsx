import {
  Children,
  createContext,
  isValidElement,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  AnimationCurve,
  Application,
  useRootContext,
  View,
  type Animator,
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
import { motion, radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import type { DistributiveOmit, IconSource } from '@kit/theme/types';
import { Fab, fabSize, type FabProps } from '@kit/components/fab';
import { Icon } from '@kit/components/icon';
import { Pressable } from '@kit/components/pressable';
import { Text, type TextProps } from '@kit/components/text';

export interface FabGroupProps {
  /** One `FabGroupTrigger` and one `FabGroupContent`. */
  children: ReactNode;
}

/** The props of `Fab`, without `onPress`: a press on the button opens the group. */
export type FabGroupTriggerProps = Omit<FabProps, 'onPress' | 'ref'>;

export interface FabGroupContentProps {
  /** The `FabGroupItem`s. The first one is next to the button. */
  children: ReactNode;
}

export interface FabGroupItemProps extends ViewProps {
  /** `FabGroupItemText` and `FabGroupItemIcon`: the text is on the side of the first one. */
  children: ReactNode;
  /** Called once the group has left the screen, so it can open a dialog or leave the screen. */
  onPress: () => void;
}

export type FabGroupItemTextProps = DistributiveOmit<
  TextProps,
  'variant' | 'color'
>;

export interface FabGroupItemIconProps {
  source: IconSource;
}

/** What `useFabGroup()` returns. */
export interface FabGroupState {
  /** Whether the actions are open. */
  isOpen: boolean;
  /** Closes the actions. */
  close: () => void;
}

/** A box in the window, in points from its top left corner. */
interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What `FabGroup` gives to its parts. The refs never change, so the parts do not render again. */
interface GroupParts {
  layer: RefObject<LayerRef | null>;
  /** The button of the app, under the layer. */
  trigger: RefObject<ViewRef | null>;
  /** Where the button is when the group opens. */
  anchor: RefObject<Frame | undefined>;
  /** The latest props of the button. The copy in the layer reads them when the group opens. */
  source: RefObject<FabGroupTriggerProps | undefined>;
  /** The `onPress` of the pressed action. It waits for the group to leave the screen. */
  chosen: RefObject<(() => void) | undefined>;
  setOpen: (isOpen: boolean) => void;
}

const GroupContext = createContext<GroupParts | undefined>(undefined);
const StateContext = createContext<FabGroupState | undefined>(undefined);

function useGroup(part: string): GroupParts {
  const group = use(GroupContext);
  if (group === undefined)
    throw new Error(`${part} must be inside a FabGroup.`);
  return group;
}

/**
 * Whether the actions are open, and a way to close them. For the parts inside a `FabGroup`: the
 * icon of the button, for example `isOpen ? icons.close : icons.plus`.
 */
export function useFabGroup(): FabGroupState {
  const state = use(StateContext);
  if (state === undefined) {
    throw new Error('useFabGroup must be inside a FabGroup.');
  }
  return state;
}

/** The place of the actions, and of the action they are in. */
interface StackState {
  /** The button is on the left half of the window: the actions are aligned on the left. */
  onLeft: boolean;
}

const StackContext = createContext<StackState | undefined>(undefined);
/** The place of an action from the button: 0 for the first one. */
const IndexContext = createContext(0);
/** The background of a view: a color, or a gradient. */
type Background = NonNullable<NonNullable<ViewProps['style']>['background']>;

/** The background of the action around a part. */
const ItemContext = createContext<Background | undefined>(undefined);

function useStack(part: string): StackState {
  const stack = use(StackContext);
  if (stack === undefined) {
    throw new Error(`${part} must be inside a FabGroupContent.`);
  }
  return stack;
}

function useItem(part: string): Background {
  const background = use(ItemContext);
  if (background === undefined) {
    throw new Error(`${part} must be inside a FabGroupItem.`);
  }
  return background;
}

/** Space between the button and the first action, and between two actions. */
const stackGap = spacing.md;
/** The round buttons of the actions are centered on a round trigger. */
const stackInset = (fabSize - sizes.hitTarget) / 2; // 6
/** Seconds between the entrance of an action and the next one. */
const stagger = motion.press / 5; // 0.03

/**
 * A `Fab` that opens a few actions above it, for a screen with several main actions:
 * `FabGroupTrigger` is the button, and `FabGroupContent` holds the `FabGroupItem`s.
 *
 * The actions open above the whole app, over the dimmed screen, with the button. A press beside
 * them, the back action, or a press on the button closes them. For 2 to 5 actions: with more, a
 * `Menu` or a `BottomSheet` is easier to read.
 */
export function FabGroup({ children }: FabGroupProps) {
  const layer = useRef<LayerRef>(null);
  const trigger = useRef<ViewRef>(null);
  const anchor = useRef<Frame>(undefined);
  const source = useRef<FabGroupTriggerProps>(undefined);
  const chosen = useRef<() => void>(undefined);
  const [isOpen, setOpen] = useState(false);
  const [parts] = useState<GroupParts>(() => ({
    layer,
    trigger,
    anchor,
    source,
    chosen,
    setOpen,
  }));
  const state = useMemo<FabGroupState>(
    () => ({ isOpen, close: () => layer.current?.close() }),
    [isOpen],
  );
  return (
    <GroupContext value={parts}>
      <StateContext value={state}>{children}</StateContext>
    </GroupContext>
  );
}

/**
 * The button that opens the actions: a `Fab`, with its look and its props. Its children can change
 * with `useFabGroup().isOpen`.
 */
export function FabGroupTrigger(props: FabGroupTriggerProps) {
  const { layer, trigger, anchor, source, chosen } =
    useGroup('FabGroupTrigger');
  useLayoutEffect(() => {
    source.current = props;
  });
  const open = () => {
    // A group that closes after a choice finishes first, so the `onPress` of the action is called.
    if (trigger.current === null || chosen.current !== undefined) return;
    const { x, y, width, height } = trigger.current.getFrameInWindow();
    anchor.current = { x, y, width, height };
    layer.current?.open();
  };
  return <Fab {...props} ref={trigger} onPress={open} />;
}

/**
 * The actions, in a layer above the app with a `Backdrop`. They are stacked above the button, the
 * first one next to it. The layer also draws a copy of the button at its place, above the backdrop.
 * The children are mounted only while the group is open.
 */
export function FabGroupContent({ children }: FabGroupContentProps) {
  const { layer, chosen } = useGroup('FabGroupContent');
  const runChosen = () => {
    const onPress = chosen.current;
    chosen.current = undefined;
    // `onDismiss` is called during a React commit. The app's code runs after it.
    if (onPress !== undefined) queueMicrotask(onPress);
  };
  return (
    <Layer ref={layer} onDismiss={runChosen}>
      <Backdrop />
      <FabGroupStack>{children}</FabGroupStack>
    </Layer>
  );
}

/** The actions and the copy of the button, placed from the button. */
function FabGroupStack({ children }: FabGroupContentProps) {
  const { anchor, source, setOpen } = useGroup('FabGroupContent');
  // Inside the layer: the controller of the layer, which covers the whole window.
  const controller = useRootContext();
  const { isOpen, close } = useLayer();
  // The button and the window as they were when the group opened.
  const [placed] = useState(() => ({
    frame: anchor.current,
    button: source.current,
    window: controller.view.getFrame(),
  }));

  // Set after the first render of the layer: the copy of the button starts with the children of the
  // button, then changes with them, so an icon that changes fades.
  useLayoutEffect(() => setOpen(isOpen), [isOpen, setOpen]);
  useLayoutEffect(() => () => setOpen(false), [setOpen]);

  // The button moves when the window changes size, on a rotation for example.
  useLayoutEffect(() => {
    const { width, height } = placed.window;
    const subscription = controller.addOnSizeChangedListener((size) => {
      if (size.width !== width || size.height !== height) close();
    });
    return subscription.remove;
  }, [controller, close, placed]);

  const { frame, button, window } = placed;
  if (frame === undefined || button === undefined) return null;
  const onLeft = frame.x + frame.width / 2 < window.width / 2;
  const items = Children.toArray(children);

  return (
    <>
      <View
        layout={{
          position: 'absolute',
          bottom: window.height - frame.y + stackGap,
          ...(onLeft
            ? { left: frame.x + stackInset }
            : { right: window.width - frame.x - frame.width + stackInset }),
          flexDirection: 'column-reverse',
          alignItems: onLeft ? 'flex-start' : 'flex-end',
          gap: stackGap,
        }}
      >
        <StackContext value={{ onLeft }}>
          {items.map((item, index) => (
            <IndexContext
              key={isValidElement(item) && item.key !== null ? item.key : index}
              value={index}
            >
              {item}
            </IndexContext>
          ))}
        </StackContext>
      </View>
      <Fab
        {...button}
        insetBottom={0}
        disabled={false}
        onPress={close}
        layout={{
          ...button.layout,
          position: 'absolute',
          left: frame.x,
          top: frame.y,
          right: undefined,
          bottom: undefined,
          width: frame.width,
          height: frame.height,
          margin: undefined,
          marginHorizontal: undefined,
          marginVertical: undefined,
          marginTop: undefined,
          marginRight: undefined,
          marginBottom: undefined,
          marginLeft: undefined,
        }}
      />
    </>
  );
}

/**
 * One action. It fades in and moves up a little, after the actions under it. The press closes the
 * group, then `onPress` is called once the group has left the screen. `style.background` is the
 * background of its button and of its text: `surface` by default.
 */
export function FabGroupItem({
  children,
  onPress,
  layout,
  style,
  ...props
}: FabGroupItemProps) {
  const theme = useTheme();
  const { chosen } = useGroup('FabGroupItem');
  const { onLeft } = useStack('FabGroupItem');
  const index = use(IndexContext);
  const { isOpen, close } = useLayer();
  const { onExited } = useLayerExit();
  const view = useRef<ViewRef>(null);
  const animation = useRef<Animator>(undefined);
  const isShown = useRef(false);

  useLayoutEffect(() => {
    const row = view.current;
    if (row === null) return;
    if (!isShown.current) {
      row.opacity = 0;
      row.setTranslation(0, spacing.sm, 0);
      isShown.current = true;
    }
    // An animation still running stops where it is, and the next one starts from there.
    animation.current?.stopAnimation(true);
    const delay = isOpen ? index * stagger : 0;
    const start = setTimeout(() => {
      animation.current = row.animate(
        motion.press,
        AnimationCurve.EaseOut,
        () => {
          row.opacity = isOpen ? 1 : 0;
          row.setTranslation(0, isOpen ? 0 : spacing.sm, 0);
        },
      );
      animation.current.startAnimation();
    }, delay * 1000);
    const end = setTimeout(
      () => {
        animation.current = undefined;
        if (!isOpen) onExited();
      },
      (delay + motion.press) * 1000,
    );
    return () => {
      clearTimeout(start);
      clearTimeout(end);
    };
  }, [isOpen, index, onExited]);

  const choose = () => {
    // The group is already closing, after a press beside it or on another action.
    if (!isOpen) return;
    chosen.current = onPress;
    close();
  };

  return (
    <ItemContext value={style?.background ?? theme.surface}>
      <View ref={view}>
        <Pressable
          {...props}
          onPress={choose}
          layout={{
            flexDirection: onLeft ? 'row-reverse' : 'row',
            alignItems: 'center',
            gap: spacing.md,
            ...layout,
          }}
          style={{ ...style, background: undefined }}
        >
          {children}
        </Pressable>
      </View>
    </ItemContext>
  );
}

/** The shadow of the parts that float: Android before API 31 draws none, and throws on one. */
function useShadow() {
  const theme = useTheme();
  return Application.supportsShadows ? [theme.shadow] : undefined;
}

/** Text of an action: `secondary` size, in the `text` color, in a chip of the action background. */
export function FabGroupItemText(props: FabGroupItemTextProps) {
  const background = useItem('FabGroupItemText');
  const shadow = useShadow();
  return (
    <View
      layout={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xs }}
      style={{
        background,
        cornerRadius: radius.xs,
        cornerCurve: 'continuous',
        boxShadow: shadow,
      }}
    >
      <Text numberOfLines={1} {...props} variant="secondary" color="primary" />
    </View>
  );
}

/** Icon of an action, `sizes.icon`, in a round button of `sizes.hitTarget`. */
export function FabGroupItemIcon({ source }: FabGroupItemIconProps) {
  const background = useItem('FabGroupItemIcon');
  const shadow = useShadow();
  return (
    <View
      layout={{
        width: sizes.hitTarget,
        height: sizes.hitTarget,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      style={{
        background,
        cornerRadius: radius.full(sizes.hitTarget),
        boxShadow: shadow,
      }}
    >
      <Icon source={source} />
    </View>
  );
}
