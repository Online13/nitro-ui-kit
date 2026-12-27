import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  ScrollView,
  ScrollViewContent,
  useRootContext,
  View,
  type ColorValue,
  type ViewProps,
} from 'nitro-ui-renderer';
import { Backdrop, useLayer } from 'nitro-ui-layer';
import { opacity, radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import {
  BottomSheet,
  BottomSheetBackdrop,
  BottomSheetContent,
  BottomSheetHandle,
} from '@kit/components/bottom-sheet';
import { Menu, MenuLayer, MenuPanel, useMenu } from '@kit/components/menu';
import { Pressable } from '@kit/components/pressable';
import { Text, type TextProps } from '@kit/components/text';

export type SelectProps<T extends string> = {
  /** One `SelectTrigger`, and one `SelectMenu` or `SelectSheet`. */
  children: ReactNode;
} & (
  | {
      /** One choice. Default: false. */
      multiple?: false;
      /** Value of the chosen item. `null`: nothing is chosen. */
      value: T | null;
      /** Called with the value of a pressed item that is not the chosen one. */
      onChange: (value: T) => void;
    }
  | {
      /** Several choices. */
      multiple: true;
      /** Values of the chosen items. */
      value: readonly T[];
      /** Called on a press on an item, with the new list of chosen values. */
      onChange: (value: T[]) => void;
    }
);

/** The field: the look of `Input`, with no text to edit. A pressable row, its children are free. */
export interface SelectTriggerProps extends ViewProps {
  /** The look of the field, as in `Input`. Default: 'filled'. */
  variant?: 'filled' | 'outline';
  /** Switches the field to its error look. The message goes in a `FieldError`. Default: false. */
  invalid?: boolean;
  /** Dimmed, and takes no press. Default: false. */
  disabled?: boolean;
}

export interface SelectValueProps {
  /** Shown when `children` is empty. */
  placeholder?: string;
  /** The text of the chosen value, written by the app. */
  children?: string;
}

/** The props of the panel. `layout.width` replaces the width of the field. */
export type SelectMenuProps = ViewProps;

/** The props of the panel of the sheet. */
export type SelectSheetProps = ViewProps;

export interface SelectItemProps extends ViewProps {
  /** The value this item chooses. */
  value: string;
  /** Dimmed, and takes no press. Default: false. */
  disabled?: boolean;
}

export type SelectItemTextProps = DistributiveOmit<TextProps, 'variant'>;

/** What `Select` gives to its parts. Its layer and the place of its field are those of a `Menu`. */
interface SelectState {
  multiple: boolean;
  /** Values of the chosen items: one at most without `multiple`. */
  chosen: readonly string[];
  /** Reports a press on an item to the app. */
  choose: (value: string) => void;
  /** How many `SelectMenu` and `SelectSheet` are mounted, for the warning. */
  containers: RefObject<number>;
}

const SelectContext = createContext<SelectState | undefined>(undefined);

function useSelect(part: string): SelectState {
  const select = use(SelectContext);
  if (select === undefined) throw new Error(`${part} must be inside a Select.`);
  return select;
}

interface SelectItemState {
  selected: boolean;
  disabled: boolean;
}

const SelectItemContext = createContext<SelectItemState | undefined>(undefined);

/** The state of the `SelectItem` around the component that calls it. */
export function useSelectItem(): SelectItemState {
  const item = use(SelectItemContext);
  if (item === undefined) {
    throw new Error('useSelectItem must be called inside a SelectItem.');
  }
  return item;
}

/** Height of the field, that of `Input`. */
const fieldHeight = sizes.hitTarget + spacing.xs; // 48
/** Size of the box of the chevron and of the check: the icon of a `MenuItem`. */
const markBox = sizes.icon - spacing.xs; // 20
/** Width of the strokes of the chevron and of the check. */
const markStroke = spacing.xxs; // 2

/**
 * A field that shows the chosen value, and opens a list of choices: `SelectTrigger` is the field,
 * and `SelectMenu` or `SelectSheet` holds the `SelectItem`s, in a menu next to the field or in a
 * bottom sheet.
 *
 * The app holds `value`. The `Select` opens and closes the list itself.
 */
export function Select<T extends string>({
  children,
  ...props
}: SelectProps<T>) {
  const { value, multiple = false } = props;
  // The latest props, and the latest list: two quick presses can come before the next render, and
  // the second one starts from the list of the first.
  const latest = useRef({ props, list: toList(value) });
  // Each press forces a render, so the list goes back to `value` when the app keeps it unchanged.
  const [, countPress] = useReducer((count: number) => count + 1, 0);
  useLayoutEffect(() => {
    latest.current = { props, list: toList(value) };
  });

  const [choose] = useState(() => (pressed: string) => {
    const { props, list } = latest.current;
    // Each item is written by the app, with one of its values.
    const item = pressed as T;
    if (props.multiple) {
      const next = list.includes(item)
        ? list.filter((other) => other !== item)
        : [...list, item];
      latest.current.list = next;
      props.onChange(next);
    } else if (item !== props.value) {
      props.onChange(item);
    }
    countPress();
  });

  const containers = useRef(0);
  const select = useMemo(
    () => ({ multiple, chosen: toList(value), choose, containers }),
    [multiple, value, choose],
  );
  return (
    <SelectContext value={select}>
      <Menu>{children}</Menu>
    </SelectContext>
  );
}

function toList<T extends string>(value: T | null | readonly T[]): T[] {
  if (value === null) return [];
  return typeof value === 'string' ? [value] : [...value];
}

/**
 * The field, a row that opens the list. The list is placed next to it, wherever it is at that
 * time.
 */
export function SelectTrigger({
  variant = 'filled',
  invalid = false,
  disabled = false,
  layout,
  style,
  children,
  ...props
}: SelectTriggerProps) {
  useSelect('SelectTrigger');
  const theme = useTheme();
  const controller = useRootContext();
  const { layer, trigger, anchor } = useMenu('SelectTrigger');
  const open = () => {
    if (trigger.current === null) return;
    const { x, y, width, height } = trigger.current.getFrameInWindow();
    const { keyboardInset } = controller;
    anchor.current = { x, y, width, height, keyboardInset };
    layer.current?.open();
  };
  const outline = variant === 'outline';
  return (
    <Pressable
      {...props}
      onPress={open}
      disabled={disabled}
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        height: fieldHeight,
        paddingHorizontal: spacing.md,
        borderWidth: sizes.hairline,
        ...layout,
      }}
      style={{
        background: outline ? theme.surface : theme.muted,
        borderColor: invalid
          ? theme.destructive
          : outline
            ? theme.border
            : theme.muted,
        cornerRadius: radius.control(fieldHeight),
        cornerCurve: 'continuous',
        ...style,
        opacity: disabled ? opacity.disabled : (style?.opacity ?? 1),
      }}
    >
      {/* `Pressable` keeps its view for itself: this one covers it, border included, and is measured. */}
      <View
        ref={trigger}
        isUserInteractionEnabled={false}
        layout={{
          position: 'absolute',
          top: -sizes.hairline,
          right: -sizes.hairline,
          bottom: -sizes.hairline,
          left: -sizes.hairline,
        }}
      />
      {children}
    </Pressable>
  );
}

/** The text of the chosen value, or the placeholder in the secondary color. It fills the row. */
export function SelectValue({ placeholder, children }: SelectValueProps) {
  return (
    <Text
      color={children ? 'primary' : 'secondary'}
      numberOfLines={1}
      iosRenderer="core-text"
      layout={{ flex: 1 }}
    >
      {children || placeholder || ''}
    </Text>
  );
}

/** The chevron of the field: it says that a press opens a list. */
export function SelectChevron() {
  const theme = useTheme();
  return (
    <View layout={markBoxLayout}>
      <Corner width={spacing.sm} height={spacing.sm} color={theme.onMuted} />
    </View>
  );
}

/**
 * The items in the panel of a `Menu`, as wide as the field. It opens under the field, or above it
 * when there is more room there, and scrolls when it is taller than the room. The items are
 * mounted only while it is open.
 */
export function SelectMenu(props: SelectMenuProps) {
  useContainer('SelectMenu');
  return (
    <MenuLayer>
      <Backdrop transparent />
      <FieldWidePanel {...props} />
    </MenuLayer>
  );
}

/** Inside the layer, so it is mounted, and reads the width of the field, each time the menu opens. */
function FieldWidePanel({ layout, ...props }: SelectMenuProps) {
  const { anchor } = useMenu('SelectMenu');
  const [width] = useState(() => anchor.current?.width);
  return <MenuPanel {...props} layout={{ width, ...layout }} />;
}

/**
 * The items in a `BottomSheet`, under its handle. As high as the items, up to the top safe area:
 * then they scroll. The items are mounted only while it is open.
 */
export function SelectSheet({ children, ...props }: SelectSheetProps) {
  useContainer('SelectSheet');
  const { layer } = useMenu('SelectSheet');
  return (
    <BottomSheet ref={layer}>
      <BottomSheetBackdrop />
      <BottomSheetContent {...props}>
        <BottomSheetHandle />
        <ScrollView
          layout={{ flex: 0, flexShrink: 1 }}
          contentInsetAdjustmentBehavior="never"
        >
          <ScrollViewContent
            layout={{
              // With the padding of an item, its text is `spacing.screen` from the edge.
              paddingHorizontal: spacing.screen - spacing.md,
              paddingBottom: spacing.sm,
            }}
          >
            {children}
          </ScrollViewContent>
        </ScrollView>
      </BottomSheetContent>
    </BottomSheet>
  );
}

/** Warns when a `Select` has more than one list: they share one `LayerRef`, so only one opens. */
function useContainer(part: string) {
  const { containers } = useSelect(part);
  useEffect(() => {
    containers.current += 1;
    if (__DEV__ && containers.current > 1) {
      console.warn(
        'Select: write one SelectMenu or one SelectSheet in a Select. With several, only one opens.',
      );
    }
    return () => {
      containers.current -= 1;
    };
  }, [containers]);
}

/**
 * One choice: a row that takes any children. Pressed, its background is `muted`. The press reports
 * the choice, then closes the list, except with `multiple`.
 */
export function SelectItem({
  value,
  disabled = false,
  layout,
  style,
  children,
  ...props
}: SelectItemProps) {
  const theme = useTheme();
  const { multiple, chosen, choose } = useSelect('SelectItem');
  const { isOpen, close } = useLayer();
  const [pressed, setPressed] = useState(false);
  const selected = chosen.includes(value);
  const item = useMemo(() => ({ selected, disabled }), [selected, disabled]);
  const press = () => {
    // The list is already closing, after a press beside it or on another item.
    if (!isOpen) return;
    choose(value);
    if (!multiple) close();
  };
  return (
    <SelectItemContext value={item}>
      <Pressable
        {...props}
        onPress={press}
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
          // The corners of a `MenuItem`, parallel to those of the panel.
          cornerRadius: radius.sm - spacing.xs,
          cornerCurve: 'continuous',
          ...style,
          background: pressed ? theme.muted : style?.background,
          opacity: disabled ? opacity.disabled : (style?.opacity ?? 1),
        }}
      >
        {children}
      </Pressable>
    </SelectItemContext>
  );
}

/** Label of a SelectItem: `body` text that fills the row. */
export function SelectItemText({ layout, ...props }: SelectItemTextProps) {
  return <Text {...props} layout={{ flex: 1, ...layout }} />;
}

/** The check of a chosen SelectItem. On the others, it draws nothing and keeps its place. */
export function SelectItemCheck() {
  const theme = useTheme();
  const { selected } = useSelectItem();
  return (
    <View layout={markBoxLayout}>
      {selected && (
        // Twice as high as wide, as the mark of `Checkbox`.
        <Corner
          width={spacing.md / 2}
          height={spacing.md}
          color={theme.primary}
        />
      )}
    </View>
  );
}

const markBoxLayout: ViewProps['layout'] = {
  width: markBox,
  height: markBox,
  alignItems: 'center',
  justifyContent: 'center',
};

/**
 * The bottom and right strokes of a box, rotated 45 degrees clockwise around its center: a chevron
 * down when the box is a square, a check when it is higher than wide. Drawn with views: the kit
 * ships no image, and an SF Symbol would leave Android without a mark.
 */
function Corner({
  width,
  height,
  color,
}: {
  width: number;
  height: number;
  color: ColorValue;
}) {
  return (
    <View
      layout={{
        width,
        height,
        // The rotated corner sits low in its box: half this margin moves it up to the center.
        marginBottom: spacing.xs,
      }}
      style={{ rotate: 45 }}
    >
      <View
        layout={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: markStroke,
        }}
        style={{ background: color }}
      />
      <View
        layout={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          width: markStroke,
        }}
        style={{ background: color }}
      />
    </View>
  );
}
