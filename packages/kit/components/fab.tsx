import {
  createContext,
  use,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from 'react';
import {
  AnimationCurve,
  Application,
  Text as NativeText,
  View,
  type Animator,
  type ColorValue,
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
import type { IconSource } from '@kit/theme/types';
import type { ButtonColor, ButtonTextProps } from '@kit/components/button';
import { Icon } from '@kit/components/icon';
import { Pressable } from '@kit/components/pressable';

export interface FabProps {
  /** The native view of the button, to measure it for example. */
  ref?: Ref<ViewRef>;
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
export const fabSize = sizes.hitTarget + spacing.md; // 56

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
  ref,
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
        ref={ref}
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
          height: fabSize,
          minWidth: fabSize,
          paddingHorizontal: spacing.lg,
          ...layout,
        }}
        style={{
          background: theme[color],
          cornerRadius: radius.full(fabSize),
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

/** The icons a `FabIcon` shows. `id` keeps the view of an icon while it fades. */
interface ShownIcons {
  current: { source: IconSource; id: number };
  /** The icon before the last change of `source`, while it fades out. */
  previous?: { source: IconSource; id: number };
}

/** Same icon: the same SF Symbol name, or the same image. */
function isSameIcon(a: IconSource, b: IconSource) {
  if ('sfSymbol' in a && 'sfSymbol' in b) return a.sfSymbol === b.sfSymbol;
  return a === b;
}

/**
 * Icon of a Fab, `sizes.icon`, in the content color. When `source` changes, the old icon fades out
 * while the new one fades in, in `motion.press` seconds.
 */
export function FabIcon({ source }: FabIconProps) {
  const color = useFab('FabIcon');
  const [icons, setIcons] = useState<ShownIcons>({
    current: { source, id: 0 },
  });
  if (!isSameIcon(icons.current.source, source)) {
    // A new source during a fade: the icon on screen fades out, the one fading out is dropped.
    setIcons({
      current: { source, id: icons.current.id + 1 },
      previous: icons.current,
    });
  }

  const incoming = useRef<ViewRef>(null);
  const outgoing = useRef<ViewRef>(null);
  useLayoutEffect(() => {
    const next = incoming.current;
    const last = outgoing.current;
    if (icons.previous === undefined || next === null || last === null) return;
    next.opacity = 0;
    const fade = (view: ViewRef, to: number): Animator => {
      const animation = view.animate(
        motion.press,
        AnimationCurve.EaseOut,
        () => {
          view.opacity = to;
        },
      );
      animation.startAnimation();
      return animation;
    };
    const fadeIn = fade(next, 1);
    const fadeOut = fade(last, 0);
    const end = setTimeout(() => {
      setIcons((shown) => ({ current: shown.current }));
    }, motion.press * 1000);
    return () => {
      clearTimeout(end);
      fadeIn.stopAnimation(true);
      fadeOut.stopAnimation(true);
    };
  }, [icons]);

  return (
    <View layout={{ width: sizes.icon, height: sizes.icon }}>
      {icons.previous !== undefined && (
        <View
          key={icons.previous.id}
          ref={outgoing}
          layout={{ position: 'absolute', left: 0, top: 0 }}
        >
          <Icon source={icons.previous.source} color={color} />
        </View>
      )}
      <View
        key={icons.current.id}
        ref={incoming}
        layout={{ position: 'absolute', left: 0, top: 0 }}
      >
        <Icon source={icons.current.source} color={color} />
      </View>
    </View>
  );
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
