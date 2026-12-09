import type { ViewProps } from 'nitro-ui-renderer';
import type { BookSnapshot } from '../data/types';
import { icons } from '../icons';
import { useFavorite } from '../storage';
import { useTheme } from '../theme/theme';
import { IconButton, type IconButtonSize } from './ui/icon-button';

export interface FavoriteButtonProps {
  /** The snapshot saved when the heart is pressed. Only `workId` and `title` are required. */
  book: BookSnapshot;
  /** `plain`: the heart alone. `overlay`: the heart on a `surface` circle, over a cover. Default: 'plain'. */
  variant?: 'plain' | 'overlay';
  /** Default: 'normal' for `plain`, 'small' for `overlay`. */
  size?: IconButtonSize;
  /** Merged into the button layout, for example to place it. */
  layout?: ViewProps['layout'];
}

/** The heart `IconButton`, bound to the favorites store: filled when the book is a favorite. */
export function FavoriteButton({
  book,
  variant = 'plain',
  size,
  layout,
}: FavoriteButtonProps) {
  const theme = useTheme();
  const { isFavorite, toggle } = useFavorite(book);
  const overlay = variant === 'overlay';
  return (
    <IconButton
      icon={isFavorite ? icons.heartFilled : icons.heart}
      onPress={toggle}
      color={theme.text}
      background={overlay ? theme.surface : undefined}
      size={size ?? (overlay ? 'small' : 'normal')}
      layout={layout}
    />
  );
}
