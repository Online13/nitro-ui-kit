import type { ViewProps } from 'nitro-ui-renderer';
import { icons } from '../../../assets/icons';
import { useTheme } from '../../../lib/theme/theme';
import { IconButton, type IconButtonSize } from '../../../lib/ui/icon-button';
import { useFavorite } from '../hooks/useFavorites';
import type { Book } from '../../../types/book';

/** Scale of the heart while pressed. */
const HEART_PRESS_SCALE = 0.5;

export interface FavoriteButtonProps {
  /** The snapshot saved when the heart is pressed. Only `workId` and `title` are required. */
  book: Book;
  /** `plain`: the heart alone. `overlay`: the heart on a `surface` circle, over a cover. Default: 'plain'. */
  variant?: 'plain' | 'overlay';
  /** Default: 'medium' for `plain`, 'small' for `overlay`. */
  size?: IconButtonSize;
  /** Merged into the button layout, for example to place it. */
  layout?: ViewProps['layout'];
}

/**
 * The heart `IconButton`, bound to the favorites store: filled when the book is a favorite. A press
 * confirms the change with a toast. Pressed, it scales to `HEART_PRESS_SCALE`, more than the other
 * buttons.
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
      size={size ?? (overlay ? 'small' : 'medium')}
      pressScale={HEART_PRESS_SCALE}
      layout={layout}
    />
  );
}
