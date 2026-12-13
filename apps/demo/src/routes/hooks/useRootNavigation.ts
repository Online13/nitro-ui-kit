import { useNavigation } from 'nitro-ui-navigation';
import type { RootNavigation } from '../types';

/** The root stack navigation, from any screen. */
export function useRootNavigation(): RootNavigation {
  return useNavigation<RootNavigation>();
}
