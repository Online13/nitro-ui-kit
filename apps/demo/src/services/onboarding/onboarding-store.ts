import { appStorage } from '../storage/app-storage';

/**
 * The onboarding marker: set once "Start exploring" is pressed, saved on the device. One value in
 * memory, written through to storage. `Routes` reads it at launch to choose its first route:
 * Onboarding or the tabs.
 */
export const onboardingStore = { isDone, setDone };

const ONBOARDING_KEY = 'onboarding.done';

/** Read from storage on first use. */
let done: boolean | undefined;

/**
 * True once the onboarding was completed. False when the marker is absent or when storage fails.
 * A development build ignores the saved marker: every launch starts on the onboarding, and "Start
 * exploring" still opens the app. Never throws.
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
  return appStorage.write(ONBOARDING_KEY, true);
}
