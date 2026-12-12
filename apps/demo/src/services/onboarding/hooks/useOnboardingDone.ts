import { useSyncExternalStore } from 'react';
import { onboardingStore } from '../onboarding-store';

/** Whether the onboarding was completed. Re-renders when it is. */
export function useOnboardingDone(): boolean {
  return useSyncExternalStore(
    onboardingStore.subscribe,
    onboardingStore.isDone,
  );
}
