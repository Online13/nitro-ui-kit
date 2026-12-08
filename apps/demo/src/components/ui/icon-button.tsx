import type { ColorValue } from 'nitro-ui-renderer';
import { opacity, radius, sizes } from '../../theme/theme';
import type { IconSource } from '../../theme/types';
import { Icon } from './icon';
import { Pressable } from './pressable';

export interface IconButtonProps {
  icon: IconSource;
  onPress: () => void;
  /** Icon color. Default: the `Icon` default, theme `text`. */
  color?: ColorValue;
  /** Round background. Default: none. */
  background?: ColorValue;
  /** Opacity `opacity.disabled`, and no press handling. Default: false. */
  disabled?: boolean;
}

/** Tappable icon in a square of `sizes.hitTarget`. */
export function IconButton({
  icon,
  onPress,
  color,
  background,
  disabled = false,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      layout={{
        width: sizes.hitTarget,
        height: sizes.hitTarget,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      style={{
        background,
        cornerRadius:
          background === undefined ? undefined : radius.full(sizes.hitTarget),
        opacity: disabled ? opacity.disabled : 1,
      }}
    >
      <Icon source={icon} color={color} />
    </Pressable>
  );
}
