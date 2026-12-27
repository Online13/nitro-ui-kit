import { createContext, use, type ReactNode } from 'react';
import {
  Application,
  Text as NativeText,
  type ColorValue,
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
import type { IconSource } from '@kit/theme/types';
import type { ButtonColor, ButtonTextProps } from '@kit/components/button';
import { Icon } from '@kit/components/icon';
import { Pressable } from '@kit/components/pressable';

export interface FabProps {
  /** `FabIcon` and `FabText`, in any order. */
  children: ReactNode;
  onPress: () => void;
  /** As in `Button`. Default: 'primary'. */
  color?: ButtonColor;
  /** Points added under the button, for the bottom safe area or a tab bar. Default: 0. */
  insetBottom?: number;
  /** Dimmed, and takes no press. Default: false. */
  disabled?: boolean;
  /**
   * Merged into the button layout, for example to place it on the left: `left` takes the place of
   * the default `right`, and `top` the place of the default `bottom`.
   */
  layout?: ViewProps['layout'];
}

export interface FabIconProps {
  source: IconSource;
}

/** One line of text, in the color of the content. */
export type FabTextProps = ButtonTextProps;

/** Height of the button, and its smallest width: a circle with an icon alone. */
const size = sizes.hitTarget + spacing.md; // 56

/** Theme color of the content on each `color`. The background is the theme color of that name. */
const contentColors: Record<ButtonColor, keyof ThemeColors> = {
  primary: 'onPrimary',
  secondary: 'onSecondary',
  destructive: 'onDestructive',
  accent: 'onAccent',
};

/** Color of the icon and the text. */
const FabContext = createContext<ColorValue | null>(null);

function useFab(part: string): ColorValue {
  const content = use(FabContext);
  if (content === null) throw new Error(`${part} must be inside a Fab.`);
  return content;
}

/**
 * Button that floats at the bottom right of the view that contains it, for the main action of a
 * screen. Write it after the content, so it is above it. It does not read safe areas: the screen
 * passes the bottom inset in `insetBottom`, for example `useSafeAreaInsets().bottom`.
 */
export function Fab({
  children,
  onPress,
  color = 'primary',
  insetBottom = 0,
  disabled = false,
  layout,
}: FabProps) {
  const theme = useTheme();
  return (
    <FabContext value={theme[contentColors[color]]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        layout={{
          position: 'absolute',
          // An edge given in `layout` replaces the opposite one: with both, the button would stretch.
          right: layout?.left === undefined ? spacing.screen : undefined,
          bottom:
            layout?.top === undefined
              ? spacing.screen + insetBottom
              : undefined,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          height: size,
          minWidth: size,
          paddingHorizontal: spacing.lg,
          ...layout,
        }}
        style={{
          background: theme[color],
          cornerRadius: radius.full(size),
          opacity: disabled ? opacity.disabled : 1,
          // Android before API 31 draws no shadow, and a `boxShadow` throws there.
          boxShadow: Application.supportsShadows ? [theme.shadow] : undefined,
        }}
      >
        {children}
      </Pressable>
    </FabContext>
  );
}

/** Icon of a Fab, `sizes.icon`, in the content color. */
export function FabIcon({ source }: FabIconProps) {
  return <Icon source={source} color={useFab('FabIcon')} />;
}

/** Text of a Fab: `bodyStrong` font and size, semibold as in `Button`, in the content color. */
export function FabText(props: FabTextProps) {
  const content = useFab('FabText');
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
