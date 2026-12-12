import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import {
  AnimationCurve,
  Text as NativeText,
  View,
  type ColorValue,
  type TextProps as NativeTextProps,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer';
import {
  motion,
  opacity,
  radius,
  sizes,
  spacing,
  typography,
  useTheme,
  type ThemeColors,
} from '@kit/theme/theme';
import type { DistributiveOmit, IconSource } from '@kit/theme/types';
import { Icon } from '@kit/components/icon';
import { Pressable } from '@kit/components/pressable';

export type ButtonVariant = 'fill' | 'contained' | 'ghost' | 'link';
export type ButtonColor = 'primary' | 'secondary' | 'destructive' | 'accent';
export type ButtonSize = 'small' | 'normal' | 'big';

export interface ButtonProps {
  /** `ButtonText`, `ButtonIcon` and `ButtonSpinner`, in any order. */
  children: ReactNode;
  onPress: () => void;
  /**
   * Default: 'fill'. 'link' has no background, no border, no horizontal padding and no fixed
   * height, only a minimum height of `sizes.hitTarget`, so its content lines up with other content.
   */
  variant?: ButtonVariant;
  /** Default: 'primary'. */
  color?: ButtonColor;
  /** Default: 'normal'. With 'link', only sets the icon and spinner size. */
  size?: ButtonSize;
  /** Default: false. */
  disabled?: boolean;
  /** Merged into the button layout. */
  layout?: ViewProps['layout'];
}

/** NitroUI `Text` props without the typography and color, which come from the Button. */
export type ButtonTextProps = DistributiveOmit<
  NativeTextProps,
  'color' | 'fontSize' | 'fontWeight' | 'lineHeight' | 'font'
> & {
  children: string;
};

export interface ButtonIconProps {
  source: IconSource;
}

export interface ButtonSpinnerProps {}

/** Height, horizontal padding and icon size of each size. */
const sizeStyles: Record<
  ButtonSize,
  { height: number; paddingHorizontal: number; icon: number }
> = {
  small: {
    height: sizes.hitTarget - spacing.md, // 32
    paddingHorizontal: spacing.md,
    icon: sizes.icon - spacing.sm, // 16
  },
  normal: {
    height: sizes.hitTarget, // 44
    paddingHorizontal: spacing.lg,
    icon: sizes.icon - spacing.xs, // 20
  },
  big: {
    height: sizes.hitTarget + spacing.sm, // 52
    paddingHorizontal: spacing.xl,
    icon: sizes.icon, // 24
  },
};

/** Theme color of each `color`, and the color of content on it. */
const themeColors: Record<
  ButtonColor,
  { main: keyof ThemeColors; on: keyof ThemeColors }
> = {
  primary: { main: 'primary', on: 'onPrimary' },
  secondary: { main: 'secondary', on: 'onSecondary' },
  destructive: { main: 'destructive', on: 'onDestructive' },
  accent: { main: 'accent', on: 'onAccent' },
};

interface ButtonContextValue {
  /** Color of the text, icons and spinner. */
  content: ColorValue;
  size: ButtonSize;
}

const ButtonContext = createContext<ButtonContextValue | null>(null);

function useButton(part: string): ButtonContextValue {
  const value = use(ButtonContext);
  if (value === null) throw new Error(`${part} must be inside a Button.`);
  return value;
}

/** Action button. Its parts (`ButtonText`, `ButtonIcon`, `ButtonSpinner`) take their color and size from it. */
export function Button({
  children,
  onPress,
  variant = 'fill',
  color = 'primary',
  size = 'normal',
  disabled = false,
  layout,
}: ButtonProps) {
  const theme = useTheme();
  const main = theme[themeColors[color].main];
  const content = variant === 'fill' ? theme[themeColors[color].on] : main;
  const sizeStyle = sizeStyles[size];
  const link = variant === 'link';
  const context = useMemo(() => ({ content, size }), [content, size]);

  return (
    <ButtonContext value={context}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        layout={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          // The link keeps a tappable height, but no padding, so its content lines up with other content.
          height: link ? undefined : sizeStyle.height,
          minHeight: link ? sizes.hitTarget : undefined,
          paddingHorizontal: link ? 0 : sizeStyle.paddingHorizontal,
          borderWidth: variant === 'contained' ? sizes.hairline : undefined,
          ...layout,
        }}
        style={{
          background: variant === 'fill' ? main : undefined,
          borderColor: variant === 'contained' ? main : undefined,
          cornerRadius: link ? undefined : radius.control(sizeStyle.height),
          cornerCurve: 'continuous',
          opacity: disabled ? opacity.disabled : 1,
        }}
      >
        {children}
      </Pressable>
    </ButtonContext>
  );
}

/**
 * Label of a Button: `bodyStrong` size, semibold, in the content color.
 * Built on NitroUI `Text`, because the kit `Text` colors are theme names that cannot express
 * every content color (`onSecondary`, `onDestructive`, `secondary`, `destructive`).
 */
export function ButtonText(props: ButtonTextProps) {
  const { content } = useButton('ButtonText');
  const style = typography.bodyStrong;
  return (
    <NativeText
      {...props}
      fontSize={style.fontSize}
      lineHeight={style.lineHeight}
      fontWeight="semibold"
      color={content}
    />
  );
}

/** Icon of a Button, sized by the Button `size`, in the content color. */
export function ButtonIcon({ source }: ButtonIconProps) {
  const { content, size } = useButton('ButtonIcon');
  return <Icon source={source} size={sizeStyles[size].icon} color={content} />;
}

/**
 * Loading indicator of a Button: three dots that pulse in turn, as wide as a `ButtonIcon`.
 * Showing it does not disable the Button: pass `disabled` to the Button for that.
 */
export function ButtonSpinner(_props: ButtonSpinnerProps) {
  const { content, size } = useButton('ButtonSpinner');
  const iconSize = sizeStyles[size].icon;
  const dot = iconSize / 4;
  const first = useRef<ViewRef>(null);
  const second = useRef<ViewRef>(null);
  const third = useRef<ViewRef>(null);

  useEffect(() => {
    const dots = [first, second, third];
    const step = motion.pulse / dots.length;
    let active = 0;
    const tick = () => {
      dots.forEach((dotRef, index) => {
        const view = dotRef.current;
        if (view === null) return;
        const dotOpacity = index === active ? 1 : motion.pulseOpacity;
        view
          .animate(step, AnimationCurve.EaseInOut, () => {
            view.opacity = dotOpacity;
          })
          .startAnimation();
      });
      active = (active + 1) % dots.length;
    };
    tick();
    const interval = setInterval(tick, step * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: iconSize,
        height: iconSize,
      }}
    >
      {[first, second, third].map((dotRef, index) => (
        <View
          key={index}
          ref={dotRef}
          layout={{ width: dot, height: dot }}
          style={{ background: content, cornerRadius: radius.full(dot) }}
        />
      ))}
    </View>
  );
}
