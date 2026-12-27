import { View, type ViewProps } from 'nitro-ui-renderer';
import { Platform } from 'nitro-ui-core';
import { useNavigation } from 'nitro-ui-navigation';
import { sizes, spacing } from '@kit/theme/theme';
import type { IconSource } from '@kit/theme/types';
import { IconButton, type IconButtonProps } from '@kit/components/icon-button';
import { Title, type TitleProps } from '@kit/components/title';

export interface AppBarProps extends ViewProps {
  /** Top safe-area inset, added as top padding. Default: 0. */
  insetTop?: number;
}

export type AppBarBackButtonProps = Omit<
  IconButtonProps,
  'icon' | 'onPress'
> & {
  /** Default: the back icon (`chevron.backward` SF Symbol on iOS). On Android, no `icon` renders nothing. */
  icon?: IconSource;
  /** Default: `navigation.goBack()`. */
  onPress?: () => void;
};

export type AppBarTitleProps = TitleProps & {
  /** Default: false. */
  centered?: boolean;
};

export type AppBarActionsProps = ViewProps;

let warnedMissingIcon = false;

/** The kit ships no image, so only iOS has a default back icon: an SF Symbol. */
const defaultBackIcon = Platform.select<IconSource | undefined, undefined>({
  ios: { sfSymbol: 'chevron.backward' },
  android: undefined,
});

/**
 * Top bar with title and actions. It does not read safe areas: the screen passes the top inset
 * in `insetTop`, for example `useSafeAreaInsets().top`.
 */
export function AppBar({ insetTop = 0, layout, ...props }: AppBarProps) {
  return (
    <View
      {...props}
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        // The inset is padding inside the bar, so the bar row keeps its full height below it.
        minHeight: sizes.hitTarget + insetTop,
        paddingHorizontal: spacing.md,
        paddingTop: insetTop,
        ...layout,
      }}
    />
  );
}

/** Back `IconButton`. Goes back in the navigation stack by default. */
export function AppBarBackButton({
  icon,
  onPress,
  ...props
}: AppBarBackButtonProps) {
  const source = icon ?? defaultBackIcon;
  if (source === undefined) {
    // Android without `icon`: nothing to show. Warn once in development builds.
    if (__DEV__ && !warnedMissingIcon) {
      warnedMissingIcon = true;
      console.warn(
        'AppBarBackButton needs an `icon` on Android: the kit ships no back image, so it renders nothing.',
      );
    }
    return null;
  }
  // useNavigation() throws outside a navigator, so it is only called when the app passes no onPress.
  if (onPress === undefined) return <GoBackButton {...props} icon={source} />;
  return <IconButton {...props} icon={source} onPress={onPress} />;
}

function GoBackButton(props: Omit<IconButtonProps, 'onPress'>) {
  const navigation = useNavigation();
  return <IconButton {...props} onPress={() => navigation.goBack()} />;
}

/** `Title` that fills the space between the back button and the actions. One line by default. */
export function AppBarTitle({
  centered = false,
  size = 'small',
  layout,
  ...props
}: AppBarTitleProps) {
  return (
    <Title
      numberOfLines={1}
      {...props}
      size={size}
      textAlign={centered ? 'center' : props.textAlign}
      layout={{ flex: 1, ...layout }}
    />
  );
}

/** Row of actions. */
export function AppBarActions({ layout, ...props }: AppBarActionsProps) {
  return (
    <View
      {...props}
      layout={{ flexDirection: 'row', alignItems: 'center', ...layout }}
    />
  );
}
