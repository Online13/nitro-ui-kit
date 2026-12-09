import { loadFavorites } from './favorites';
import { isOnboardingDone } from './onboarding';
import { isStorageAvailable } from './store';

export {
  addFavorite,
  isFavorite,
  readFavorites,
  removeFavorite,
  toggleFavorite,
  useFavorite,
  useFavorites,
  useIsFavorite,
} from './favorites';
export { isOnboardingDone, setOnboardingDone } from './onboarding';

export interface StartupState {
  /** The onboarding marker. False when absent or when storage failed. */
  onboardingDone: boolean;
  /** False when the store could not be opened or the favorites could not be read. */
  storageAvailable: boolean;
}

/**
 * What Splash waits for: opens the store, reads the onboarding marker and the favorites.
 * Synchronous (MMKV) and never throws, so it cannot block the app.
 */
export function readStartupState(): StartupState {
  const available = isStorageAvailable();
  const favoritesRead = loadFavorites();
  return {
    onboardingDone: isOnboardingDone(),
    storageAvailable: available && favoritesRead,
  };
}
