import {
  Children,
  createContext,
  Fragment,
  isValidElement,
  useContext,
} from 'react';
import { View, type ViewProps } from 'nitro-ui-renderer';
import { motion, opacity, sizes, spacing, useTheme } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import { Pressable } from '@kit/components/pressable';
import { Text, type TextProps } from '@kit/components/text';

export type AccordionProps<T extends string> = ViewProps &
  (
    | {
        /** One section open at most. Default: false. */
        multiple?: false;
        /** Value of the open section. `null`: all closed. */
        value: T | null;
        /** Called on a press on a header, with the section to open, or `null` to close the open one. */
        onChange: (value: T | null) => void;
      }
    | {
        /** Several sections can be open. */
        multiple: true;
        /** Values of the open sections. */
        value: readonly T[];
        /** Called on a press on a header, with the new list of open sections. */
        onChange: (value: T[]) => void;
      }
  );

export interface AccordionItemProps extends ViewProps {
  /** The value of this section. */
  value: string;
  /** The header is dimmed, and takes no press. Default: false. */
  disabled?: boolean;
}

/** The header: a pressable row. Its children are free. */
export type AccordionTriggerProps = ViewProps;

export type AccordionTitleProps = DistributiveOmit<TextProps, 'variant'>;

export type AccordionContentProps = ViewProps;

/** What `Accordion` gives to its sections. */
interface AccordionState {
  isOpen: (value: string) => boolean;
  /** Opens a closed section, and closes an open one. */
  toggle: (value: string) => void;
}

/** What `AccordionItem` gives to its parts. */
interface AccordionItemState {
  expanded: boolean;
  disabled: boolean;
  toggle: () => void;
}

const AccordionContext = createContext<AccordionState | undefined>(undefined);
const AccordionItemContext = createContext<AccordionItemState | undefined>(
  undefined,
);

function useItem(part: string): AccordionItemState {
  const item = useContext(AccordionItemContext);
  if (item === undefined) {
    throw new Error(`${part} must be inside AccordionItem.`);
  }
  return item;
}

/** The state of the `AccordionItem` around the component that calls it. */
export function useAccordionItem(): { expanded: boolean; disabled: boolean } {
  const { expanded, disabled } = useItem('useAccordionItem');
  return { expanded, disabled };
}

/** Side of the square whose two strokes draw the chevron. */
const chevronSide = spacing.sm; // 8
/** Width of the chevron strokes. */
const chevronStroke = spacing.xxs; // 2

/** The state that the parts read, from the props of one of the two forms of `Accordion`. */
function accordionState<T extends string>(
  props: AccordionProps<T>,
): AccordionState {
  // The value of an `AccordionItem` is one of the values of `T`.
  if (props.multiple) {
    const { value: open, onChange } = props;
    const isOpen = (value: string) => open.includes(value as T);
    return {
      isOpen,
      toggle: (value) =>
        onChange(
          isOpen(value)
            ? open.filter((other) => other !== value)
            : [...open, value as T],
        ),
    };
  }
  const { value: open, onChange } = props;
  return {
    isOpen: (value) => open === value,
    toggle: (value) => onChange(open === value ? null : (value as T)),
  };
}

/**
 * A list of sections (`AccordionItem`), each with a header that opens and closes its content,
 * built from parts. A separator is drawn between two sections, and no frame around them.
 *
 * Controlled: it holds `value`, the open section, and a press on a header calls `onChange`. With
 * `multiple`, `value` is the list of the open sections. Without it, opening a section closes the
 * other one.
 *
 * The sections are its direct children: it puts a separator between two children.
 */
export function Accordion<T extends string>(props: AccordionProps<T>) {
  const theme = useTheme();
  const { multiple, value, onChange, children, ...viewProps } = props;
  // Children.toArray leaves out the children that draw nothing, such as `null` and `false`.
  const sections = Children.toArray(children);
  return (
    <AccordionContext value={accordionState(props)}>
      <View {...viewProps}>
        {sections.map((section, index) => (
          // Children.toArray gives each element a key.
          <Fragment key={isValidElement(section) ? section.key : index}>
            {index > 0 && (
              <View
                layout={{ height: sizes.hairline }}
                style={{ background: theme.border }}
              />
            )}
            {section}
          </Fragment>
        ))}
      </View>
    </AccordionContext>
  );
}

/** One section: its header (`AccordionTrigger`), its content (`AccordionContent`), and any other child. */
export function AccordionItem({
  value,
  disabled = false,
  ...props
}: AccordionItemProps) {
  const accordion = useContext(AccordionContext);
  if (accordion === undefined) {
    throw new Error('AccordionItem must be inside Accordion.');
  }
  return (
    <AccordionItemContext
      value={{
        expanded: accordion.isOpen(value),
        disabled,
        toggle: () => accordion.toggle(value),
      }}
    >
      <View {...props} />
    </AccordionItemContext>
  );
}

/**
 * The header of a section: a row that opens the section, or closes it when it is open. Pressed, it
 * fades to `motion.pressOpacity`. It takes any children, in any order.
 */
export function AccordionTrigger({
  layout,
  style,
  ...props
}: AccordionTriggerProps) {
  const { disabled, toggle } = useItem('AccordionTrigger');
  return (
    <Pressable
      {...props}
      onPress={toggle}
      disabled={disabled}
      pressScale={1}
      pressOpacity={motion.pressOpacity}
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        minHeight: sizes.hitTarget,
        // Room around a title of several lines. One line fits in the minimum height.
        paddingVertical: spacing.sm,
        ...layout,
      }}
      style={{
        ...style,
        opacity: disabled ? opacity.disabled : (style?.opacity ?? 1),
      }}
    />
  );
}

/** The title of a section. It fills the free width of the row, and a long one wraps. */
export function AccordionTitle({ layout, ...props }: AccordionTitleProps) {
  return <Text {...props} variant="strong" layout={{ flex: 1, ...layout }} />;
}

/**
 * The mark of the state of a section: it points down when the section is closed, and up when it is
 * open. For another icon, write a component that reads `useAccordionItem`.
 *
 * It is drawn with views: the bottom and right strokes of a square, rotated 45 degrees clockwise
 * around its center. The kit ships no image, and an SF Symbol would leave Android without a mark.
 */
export function AccordionChevron() {
  const theme = useTheme();
  const { expanded } = useAccordionItem();
  return (
    <View
      layout={{
        width: sizes.icon,
        height: sizes.icon,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      // The box is turned over around its center, so the chevron stays in the middle of the row.
      style={{ rotate: expanded ? 180 : 0 }}
    >
      <View
        layout={{
          width: chevronSide,
          height: chevronSide,
          // The rotated strokes sit low in the box: half this margin moves them up to the center.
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
            height: chevronStroke,
          }}
          style={{ background: theme.onMuted }}
        />
        <View
          layout={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: chevronStroke,
          }}
          style={{ background: theme.onMuted }}
        />
      </View>
    </View>
  );
}

/** The content of a section, mounted only when the section is open. */
export function AccordionContent({ layout, ...props }: AccordionContentProps) {
  const { expanded } = useItem('AccordionContent');
  if (!expanded) return null;
  return <View {...props} layout={{ paddingBottom: spacing.lg, ...layout }} />;
}
