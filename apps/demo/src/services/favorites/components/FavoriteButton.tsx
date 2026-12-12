import type { ViewProps } from 'nitro-ui-renderer';
import { icons } from '../../../assets/icons';
import { motion, useTheme } from '../../../lib/theme/theme';
import { IconButton, type IconButtonSize } from '../../../lib/ui/icon-button';
import { useFavorite } from '../hooks/useFavorites';
import type { Book } from '../../../types/book';

export interface FavoriteButtonProps {
  /** The snapshot saved when the heart is pressed. Only `workId` and `title` are required. */
  book: Book;
  /** `plain`: the heart alone. `overlay`: the heart on a `surface` circle, over a cover. Default: 'plain'. */
  variant?: 'plain' | 'overlay';
  /** Default: 'normal' for `plain`, 'small' for `overlay`. */
  size?: IconButtonSize;
  /** Merged into the button layout, for example to place it. */
  layout?: ViewProps['layout'];
}

/**
 * The heart `IconButton`, bound to the favorites store: filled when the book is a favorite.
 * Pressed, it does not scale: it only dims to `motion.pressOpacity`.
 */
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
      pressScale={1}
      pressOpacity={motion.pressOpacity}
      layout={layout}
    />
  );
}
