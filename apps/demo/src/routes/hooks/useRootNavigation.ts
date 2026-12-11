import { useNavigation } from 'nitro-ui-navigation';
import type { RootNavigation } from '../types';

/** The root stack navigation, from any screen, tab screens included. */
export function useRootNavigation(): RootNavigation {
  return useNavigation<RootNavigation>();
}
