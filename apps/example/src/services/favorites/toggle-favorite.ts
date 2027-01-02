import { toast } from '../../lib/ui/toast';
import type { Book } from '../../types/book';
import { favoritesStore } from './favorites-store';

/**
 * Adds or removes the book, and confirms the change with a toast: "Added to favorites" or
 * "Removed from favorites". For the presses of the user: the heart and the context menu of a row.
 * Returns true when the book is now a favorite.
 */
export function toggleFavorite(book: Book): boolean {
  const added = favoritesStore.toggle(book);
  toast.show({
    message: added ? 'Added to favorites' : 'Removed from favorites',
  });
  return added;
}
