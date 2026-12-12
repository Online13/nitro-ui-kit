import { appStorage } from '../storage/app-storage';

/**
 * The onboarding marker: set once "Start exploring" is pressed, saved on the device. One value in
 * memory, written through to storage. `Routes` reads it to choose between Onboarding and the app.
 * The hook is in `hooks/useOnboardingDone.ts`.
 */
export const onboardingStore = { isDone, setDone, subscribe };

const ONBOARDING_KEY = 'onboarding.done';

/** Read from storage on first use. */
let done: boolean | undefined;
const listeners = new Set<() => void>();

/**
 * True once the onboarding was completed. False when the marker is absent or when storage fails.
 * A development build ignores the saved marker: every launch starts on the onboarding, and "Start
 * exploring" still opens the app. Never throws. Also the snapshot of `useSyncExternalStore`.
 */
function isDone(): boolean {
  if (done === undefined)
    done = !__DEV__ && appStorage.readBoolean(ONBOARDING_KEY) === true;
  return done;
}

/**
 * Marks the onboarding as done and saves it. Returns false when storage failed: the app goes on,
 * and shows the onboarding again on the next launch. Never throws.
 */
function setDone(): boolean {
  done = true;
  for (const listener of listeners) listener();
  return appStorage.write(ONBOARDING_KEY, true);
}

/** Calls `listener` on each change. Returns the function that stops it. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
