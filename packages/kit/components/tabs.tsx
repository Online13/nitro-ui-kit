import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useLayoutEffect,
  useRef,
  type ReactElement,
} from 'react';
import {
  AnimationCurve,
  View,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer';
import { motion, opacity, sizes, spacing, useTheme } from '@kit/theme/theme';
import { Pressable } from '@kit/components/pressable';
import { Text } from '@kit/components/text';

export interface TabsProps<T extends string> extends ViewProps {
  /** Value of the selected tab. */
  value: T;
  /** Called with the value of a pressed tab that is not selected. */
  onChange: (value: T) => void;
}

/** The bar. Its children are `TabsTrigger`s. */
export type TabsListProps = ViewProps;

export interface TabsTriggerProps {
  /** The value this tab selects. The `TabsContent` with the same value is its panel. */
  value: string;
  /** The label, on one line. */
  children: string;
  /** Dimmed, and takes no press. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the tab. */
  layout?: ViewProps['layout'];
}

export interface TabsContentProps extends ViewProps {
  /** The value of the tab this panel belongs to. */
  value: string;
}

/** What `Tabs` gives to its parts. */
interface TabsState {
  value: string;
  onChange: (value: string) => void;
}

const TabsContext = createContext<TabsState | undefined>(undefined);

function useTabs(part: string): TabsState {
  const tabs = useContext(TabsContext);
  if (tabs === undefined) throw new Error(`${part} must be inside Tabs.`);
  return tabs;
}

/** Height of a tab. */
const tabHeight = sizes.hitTarget; // 44
/** Thickness of the line under the selected tab. */
const lineHeight = spacing.xxs; // 2

/**
 * Moves between panels of content on one screen: a bar of tabs (`TabsList` and `TabsTrigger`s)
 * and the panel of the selected tab (`TabsContent`), built from parts.
 *
 * Controlled: it holds `value`, the selected tab, and a press on another tab calls `onChange`. The
 * bar and the panels are separate parts, so the panels can be placed, or replaced, without
 * changing the bar.
 */
export function Tabs<T extends string>({
  value,
  onChange,
  ...props
}: TabsProps<T>) {
  return (
    <TabsContext
      // A pressed tab gives the value of its `TabsTrigger`, one of the values of `T`.
      value={{ value, onChange: onChange as (value: string) => void }}
    >
      <View {...props} />
    </TabsContext>
  );
}

/**
 * The bar: the `TabsTrigger`s in a row, each as wide as the others, over a `border` hairline. A
 * `primary` line under the selected tab slides to the next selected one in `motion.press` seconds.
 *
 * The `TabsTrigger`s are its direct children: it counts them to size and place the line. The bar
 * does not scroll: every tab shares its width.
 */
export function TabsList({ children, layout, ...props }: TabsListProps) {
  const theme = useTheme();
  const { value } = useTabs('TabsList');
  const triggers = Children.toArray(children).filter(
    (child): child is ReactElement<TabsTriggerProps> => isValidElement(child),
  );
  const count = triggers.length;
  const index = triggers.findIndex((trigger) => trigger.props.value === value);

  const line = useRef<ViewRef>(null);
  /** The index the line shows. Undefined until the first layout effect. */
  const shown = useRef<number | undefined>(undefined);

  // The layout has placed the line under the selected tab when this effect runs. To slide it, it
  // is moved back to the tab it was under with a translation, then the translation is animated
  // to zero. Only the translation is animated, as `animate` does on both platforms.
  useLayoutEffect(() => {
    const previous = shown.current;
    shown.current = index;
    const view = line.current;
    if (view === null || previous === undefined || previous === index) return;
    if (previous < 0 || index < 0) return;
    view.setTranslation((previous - index) * view.getFrame().width, 0, 0);
    view
      .animate(motion.press, AnimationCurve.EaseOut, () => {
        view.setTranslation(0, 0, 0);
      })
      .startAnimation();
  }, [index]);

  return (
    <View {...props} layout={{ flexDirection: 'row', ...layout }}>
      {children}
      {/* The hairline under the bar, then the line over it. */}
      <View
        layout={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: sizes.hairline,
        }}
        style={{ background: theme.border }}
      />
      {index >= 0 && (
        <View
          ref={line}
          layout={{
            position: 'absolute',
            bottom: 0,
            height: lineHeight,
            width: `${100 / count}%`,
            left: `${(index * 100) / count}%`,
          }}
          style={{ background: theme.primary }}
        />
      )}
    </View>
  );
}

/**
 * One tab: its label, centered in an equal share of the bar. The selected tab has its label in
 * `primary`, the others in `secondary`. Pressed, it fades to `motion.pressOpacity`. Pressing the
 * selected tab does nothing.
 */
export function TabsTrigger({
  value,
  children,
  disabled = false,
  layout,
}: TabsTriggerProps) {
  const tabs = useTabs('TabsTrigger');
  const selected = tabs.value === value;
  return (
    <Pressable
      // The selected tab has no onPress: pressing it again does nothing.
      onPress={selected ? undefined : () => tabs.onChange(value)}
      disabled={disabled || selected}
      pressScale={1}
      pressOpacity={motion.pressOpacity}
      layout={{
        // flex: 1 gives every tab the same width, whatever its label.
        flex: 1,
        height: tabHeight,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.sm,
        ...layout,
      }}
      style={{ opacity: disabled ? opacity.disabled : 1 }}
    >
      <Text
        variant="strong"
        color={selected ? 'primary' : 'secondary'}
        numberOfLines={1}
      >
        {children}
      </Text>
    </Pressable>
  );
}

/** The panel of one tab. Only the panel of the selected tab is mounted. */
export function TabsContent({ value, ...props }: TabsContentProps) {
  const tabs = useTabs('TabsContent');
  if (tabs.value !== value) return null;
  return <View {...props} />;
}
