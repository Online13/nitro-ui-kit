import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';
import {
  AnimationCurve,
  ScrollView,
  ScrollViewContent,
  useKeyboardInset,
  useSafeAreaInsets,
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
  type BackdropProps,
  type LayerRef,
} from 'nitro-ui-layer';
import { motion, radius, sizes, spacing, useTheme } from '@kit/theme/theme';
import type { DistributiveOmit } from '@kit/theme/types';
import { Text, type TextProps } from '@kit/components/text';
import { Title, type TitleProps } from '@kit/components/title';

/** `open()` and `close()`. */
export type DialogRef = LayerRef;

export interface DialogProps {
  ref?: Ref<DialogRef>;
  /**
   * A `DialogBackdrop`, then a `DialogContent` or a view of your own. Mounted while the dialog is
   * open: the state inside is lost when it closes.
   */
  children: ReactNode;
  /**
   * 'close': the back action and a press beside the dialog close it. 'block': they do nothing, for
   * a dialog that needs an answer. Default: 'close'.
   */
  backBehavior?: 'close' | 'block';
  /** Called once the dialog is open. */
  onShow?: () => void;
  /** Called once the dialog is closed, after its exit animation. */
  onDismiss?: () => void;
}

export type DialogBackdropProps = BackdropProps;

/**
 * The panel. `layout` and `style` are merged over its look. The padding and the gaps of `layout`
 * are those of the content, which scrolls.
 */
export type DialogContentProps = ViewProps;

export type DialogTitleProps = DistributiveOmit<TitleProps, 'size'>;

export type DialogDescriptionProps = DistributiveOmit<TextProps, 'variant'>;

/** Row of `Button`s. */
export type DialogActionsProps = ViewProps;

/** Widest panel. A phone in portrait is narrower: the panel then fills the width. */
const maxPanelWidth = sizes.hitTarget * 9; // 396

/**
 * Asks for an answer, or a short input, above the whole app. It is closed until `ref.open()`, and
 * can be written anywhere in the React tree. It has no look of its own: `DialogBackdrop` covers the
 * app, and `DialogContent` is the panel.
 */
export function Dialog({ backBehavior = 'close', ...props }: DialogProps) {
  return <Layer {...props} backBehavior={backBehavior} />;
}

/**
 * Covers the app behind the panel. A press on it closes the dialog, except with `backBehavior`
 * 'block'. Write it first, as a direct child of `Dialog`. Without it, the app stays usable beside
 * the panel. It is the `Backdrop` of `nitro-ui-layer`.
 */
export const DialogBackdrop = Backdrop;

/**
 * Whether the dialog around the component is open, and a way to close it. It is the `useLayer` of
 * `nitro-ui-layer`.
 */
export const useDialog = useLayer;

/**
 * The panel, in the middle of the space the safe areas and the keyboard leave. Its children are in
 * a column: `DialogTitle`, `DialogDescription` and `DialogActions`, with any component between
 * them. They scroll when they are taller than that space. It fades and scales in and out.
 */
export function DialogContent({
  children,
  layout = {},
  style,
  ...props
}: DialogContentProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardInset = useKeyboardInset();
  const { isOpen, onExited } = useLayerExit();
  const panel = useRef<ViewRef>(null);
  /** The animation that is running, and nothing once it is over. */
  const animation = useRef<Animator | null>(null);
  const isFirst = useRef(true);

  // The opacity and the scale are set here, not in `style`: a style prop applies at once, with no
  // animation.
  useLayoutEffect(() => {
    const view = panel.current;
    if (view === null) return;
    const show = (shown: boolean) => {
      const scale = shown ? 1 : motion.pressScale;
      view.opacity = shown ? 1 : 0;
      view.setScale(scale, scale, scale);
    };
    if (isFirst.current) show(false);
    isFirst.current = false;
    // An animation still running stops where it is, and the next one starts from there.
    animation.current?.stopAnimation(true);
    animation.current = view.animate(motion.press, AnimationCurve.EaseOut, () =>
      show(isOpen),
    );
    animation.current.startAnimation();
    const end = setTimeout(() => {
      animation.current = null;
      if (!isOpen) onExited();
    }, motion.press * 1000);
    return () => clearTimeout(end);
  }, [isOpen, onExited]);

  const {
    padding = spacing.xl,
    paddingHorizontal,
    paddingVertical,
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    gap = spacing.md,
    rowGap,
    columnGap,
    ...panelLayout
  } = layout;
  const contentLayout = {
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
  };

  return (
    // Draws nothing, so a press beside the panel goes to the backdrop.
    <View
      layout={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + keyboardInset + spacing.lg,
        paddingLeft: insets.left + spacing.xl,
        paddingRight: insets.right + spacing.xl,
      }}
    >
      <View
        {...props}
        ref={panel}
        layout={{
          width: '100%',
          maxWidth: maxPanelWidth,
          flexShrink: 1,
          overflow: 'hidden',
          ...panelLayout,
        }}
        style={{
          background: theme.surface,
          cornerRadius: radius.lg,
          cornerCurve: 'continuous',
          ...style,
        }}
      >
        {/* As tall as its content, and shorter when the panel has less room: it then scrolls. */}
        <ScrollView
          layout={{ flex: 0, flexShrink: 1 }}
          contentInsetAdjustmentBehavior="never"
        >
          <ScrollViewContent layout={contentLayout}>
            {children}
          </ScrollViewContent>
        </ScrollView>
      </View>
    </View>
  );
}

/** Heading. It wraps. */
export function DialogTitle(props: DialogTitleProps) {
  return <Title {...props} size="small" />;
}

/** Secondary text, below the title. It wraps. */
export function DialogDescription(props: DialogDescriptionProps) {
  return <Text {...props} variant="secondary" />;
}

/**
 * Row of `Button`s at the end of the dialog, the main one last. A button that does not fit in the
 * row goes to the next line.
 */
export function DialogActions({ layout, ...props }: DialogActionsProps) {
  return (
    <View
      {...props}
      layout={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'flex-end',
        gap: spacing.sm,
        marginTop: spacing.md,
        ...layout,
      }}
    />
  );
}
