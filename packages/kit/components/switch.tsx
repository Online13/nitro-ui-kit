import { useLayoutEffect, useRef } from 'react';
import {
  AnimationCurve,
  View,
  processColor,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer';
import {
  motion,
  opacity,
  radius,
  sizes,
  spacing,
  useTheme,
} from '@kit/theme/theme';
import { Pressable } from '@kit/components/pressable';

export interface SwitchProps {
  /** `true`: on. */
  value: boolean;
  /** Called with the other value on a press. Not set: the Switch only shows `value` and takes no press. */
  onChange?: (value: boolean) => void;
  /** Dimmed, and takes no press. Default: false. */
  disabled?: boolean;
  /** Merged into the layout of the control. */
  layout?: ViewProps['layout'];
}

const trackWidth = sizes.hitTarget + spacing.sm; // 52
const trackHeight = sizes.hitTarget - spacing.md; // 32
/** Inset of the thumb in the track. */
const thumbInset = spacing.xxs;
const thumbSize = trackHeight - thumbInset * 2; // 28
/** Distance the thumb moves from off to on. */
const thumbTravel = trackWidth - thumbSize - thumbInset * 2; // 20

/**
 * On and off control for one setting, without a label: the row around it gives the label.
 *
 * Controlled: it draws `value`. When `value` changes, the thumb slides (a translation) and the
 * track changes color in `motion.press` seconds. The first render does not animate.
 *
 * Without `onChange`, it is a disabled `Pressable` with no dimmed look, so a `Pressable` around
 * it, such as an `Item` with `onPress`, takes the press.
 */
export function Switch({
  value,
  onChange,
  disabled = false,
  layout,
}: SwitchProps) {
  const theme = useTheme();
  const track = useRef<ViewRef>(null);
  const thumb = useRef<ViewRef>(null);
  /** The value the views show. Undefined until the first layout effect has set them. */
  const shown = useRef<boolean | undefined>(undefined);

  // The track color and the thumb position are set here, not in `style`: a style prop applies at
  // once, and the change could no longer be animated.
  useLayoutEffect(() => {
    const trackView = track.current;
    const thumbView = thumb.current;
    if (trackView === null || thumbView === null) return;
    const apply = () => {
      trackView.setBackgroundColor(
        processColor(value ? theme.primary : theme.border),
      );
      thumbView.setTranslation(value ? thumbTravel : 0, 0, 0);
    };
    const animated = shown.current !== undefined && shown.current !== value;
    shown.current = value;
    if (animated) {
      trackView
        .animate(motion.press, AnimationCurve.EaseOut, apply)
        .startAnimation();
    } else {
      // The first render, or a change of color scheme: no animation.
      apply();
    }
  }, [value, theme]);

  return (
    <Pressable
      onPress={onChange === undefined ? undefined : () => onChange(!value)}
      // Without `onChange`, a disabled Pressable lets the Pressable around it take the press.
      disabled={disabled || onChange === undefined}
      pressScale={1}
      layout={{
        width: trackWidth,
        height: sizes.hitTarget,
        justifyContent: 'center',
        ...layout,
      }}
      style={{ opacity: disabled ? opacity.disabled : 1 }}
    >
      <View
        ref={track}
        layout={{ width: trackWidth, height: trackHeight, padding: thumbInset }}
        style={{ cornerRadius: radius.full(trackHeight) }}
      >
        <View
          ref={thumb}
          layout={{ width: thumbSize, height: thumbSize }}
          style={{
            background: theme.onPrimary,
            cornerRadius: radius.full(thumbSize),
          }}
        />
      </View>
    </Pressable>
  );
}
