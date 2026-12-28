import { createContext, use, useMemo, type ReactNode } from 'react';
import {
  Text as NativeText,
  type ColorValue,
  type TextProps as NativeTextProps,
  type ViewProps,
} from 'nitro-ui-renderer';
import {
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
import { Spinner } from '@kit/components/spinner';

export type ButtonVariant = 'filled' | 'outline' | 'ghost' | 'link';
export type ButtonColor = 'primary' | 'secondary' | 'destructive' | 'accent';
export type ButtonSize = 'small' | 'medium' | 'large';

export interface ButtonProps {
  /** `ButtonText`, `ButtonIcon` and `ButtonSpinner`, in any order. */
  children: ReactNode;
  onPress: () => void;
  /**
   * Default: 'filled'. 'link' has no background, no border, no horizontal padding and no fixed
   * height, only a minimum height of `sizes.hitTarget`, so its content lines up with other content.
   */
  variant?: ButtonVariant;
  /** Default: 'primary'. */
  color?: ButtonColor;
  /** Default: 'medium'. With 'link', only sets the icon and spinner size. */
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
  medium: {
    height: sizes.hitTarget, // 44
    paddingHorizontal: spacing.lg,
    icon: sizes.icon - spacing.xs, // 20
  },
  large: {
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
  variant = 'filled',
  color = 'primary',
  size = 'medium',
  disabled = false,
  layout,
}: ButtonProps) {
  const theme = useTheme();
  const main = theme[themeColors[color].main];
  const content = variant === 'filled' ? theme[themeColors[color].on] : main;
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
          borderWidth: variant === 'outline' ? sizes.hairline : undefined,
          ...layout,
        }}
        style={{
          background: variant === 'filled' ? main : undefined,
          borderColor: variant === 'outline' ? main : undefined,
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
 * Label of a Button: `bodyStrong` font and size, semibold, in the content color. When `bodyStrong`
 * has a `font`, the file sets the weight. On one line by default.
 * Built on NitroUI `Text`, because the kit `Text` colors are theme names that cannot express
 * every content color (`onSecondary`, `onDestructive`, `secondary`, `destructive`).
 */
export function ButtonText(props: ButtonTextProps) {
  const { content } = useButton('ButtonText');
  const style = typography.bodyStrong;
  return (
    <NativeText
      numberOfLines={1}
      {...props}
      font={style.font}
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
 * Loading indicator of a Button: a `Spinner` as wide as a `ButtonIcon`, in the content color.
 * Showing it does not disable the Button: pass `disabled` to the Button for that.
 */
export function ButtonSpinner(_props: ButtonSpinnerProps) {
  const { content, size } = useButton('ButtonSpinner');
  return <Spinner size={sizeStyles[size].icon} color={content} />;
}
